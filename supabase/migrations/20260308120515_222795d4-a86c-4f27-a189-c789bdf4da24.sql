
-- Public channels table
CREATE TABLE public.channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'general',
  icon_emoji text DEFAULT '💬',
  cover_url text,
  created_by uuid NOT NULL,
  member_count integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Channels viewable by everyone" ON public.channels
FOR SELECT USING (is_active = true OR has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated users can create channels" ON public.channels
FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Channel creator or admin can update" ON public.channels
FOR UPDATE USING (created_by = auth.uid() OR has_role(auth.uid(), 'admin'));

CREATE POLICY "Admin can delete channels" ON public.channels
FOR DELETE USING (has_role(auth.uid(), 'admin'));

-- Channel members
CREATE TABLE public.channel_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'moderator', 'member')),
  is_muted boolean NOT NULL DEFAULT false,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(channel_id, user_id)
);

ALTER TABLE public.channel_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members viewable by authenticated" ON public.channel_members
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can join channels" ON public.channel_members
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave channels" ON public.channel_members
FOR DELETE USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins/mods can update members" ON public.channel_members
FOR UPDATE USING (
  has_role(auth.uid(), 'admin') OR
  EXISTS (SELECT 1 FROM channel_members cm WHERE cm.channel_id = channel_members.channel_id AND cm.user_id = auth.uid() AND cm.role IN ('admin', 'moderator'))
);

-- Channel messages
CREATE TABLE public.channel_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  content text,
  message_type text NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'video', 'sticker', 'link', 'shared_post', 'shared_reel')),
  media_url text,
  shared_content_id uuid,
  is_pinned boolean NOT NULL DEFAULT false,
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.channel_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Channel messages viewable by members" ON public.channel_messages
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM channel_members cm WHERE cm.channel_id = channel_messages.channel_id AND cm.user_id = auth.uid())
);

CREATE POLICY "Members can send messages" ON public.channel_messages
FOR INSERT TO authenticated WITH CHECK (
  auth.uid() = sender_id AND
  EXISTS (SELECT 1 FROM channel_members cm WHERE cm.channel_id = channel_messages.channel_id AND cm.user_id = auth.uid() AND cm.is_muted = false)
);

CREATE POLICY "Message author or mod can update" ON public.channel_messages
FOR UPDATE USING (
  sender_id = auth.uid() OR
  has_role(auth.uid(), 'admin') OR
  EXISTS (SELECT 1 FROM channel_members cm WHERE cm.channel_id = channel_messages.channel_id AND cm.user_id = auth.uid() AND cm.role IN ('admin', 'moderator'))
);

CREATE POLICY "Message author or mod can delete" ON public.channel_messages
FOR DELETE USING (
  sender_id = auth.uid() OR
  has_role(auth.uid(), 'admin') OR
  EXISTS (SELECT 1 FROM channel_members cm WHERE cm.channel_id = channel_messages.channel_id AND cm.user_id = auth.uid() AND cm.role IN ('admin', 'moderator'))
);

-- Function to update member count
CREATE OR REPLACE FUNCTION public.update_channel_member_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE channels SET member_count = member_count + 1 WHERE id = NEW.channel_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE channels SET member_count = member_count - 1 WHERE id = OLD.channel_id;
    RETURN OLD;
  END IF;
END;
$$;

CREATE TRIGGER on_channel_member_change
AFTER INSERT OR DELETE ON public.channel_members
FOR EACH ROW EXECUTE FUNCTION public.update_channel_member_count();

-- Enable realtime for channel messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.channel_messages;
