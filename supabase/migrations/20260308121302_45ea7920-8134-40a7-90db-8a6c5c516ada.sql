
-- Insert the Global Chat channel if it doesn't exist
INSERT INTO public.channels (name, description, category, icon_emoji, created_by, member_count, is_active)
SELECT 'Global Chat', 'A universal chat room open to everyone. No need to join — just start chatting!', 'general', '🌍', '00000000-0000-0000-0000-000000000000', 0, true
WHERE NOT EXISTS (SELECT 1 FROM public.channels WHERE name = 'Global Chat');

-- Update RLS on channel_messages to allow global chat access
-- Drop and recreate SELECT policy to include global chat
DROP POLICY IF EXISTS "Channel messages viewable by members" ON public.channel_messages;
CREATE POLICY "Channel messages viewable by members" ON public.channel_messages
FOR SELECT TO authenticated
USING (
  EXISTS (SELECT 1 FROM channel_members cm WHERE cm.channel_id = channel_messages.channel_id AND cm.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM channels c WHERE c.id = channel_messages.channel_id AND c.name = 'Global Chat')
);

-- Drop and recreate INSERT policy to allow global chat posting
DROP POLICY IF EXISTS "Members can send messages" ON public.channel_messages;
CREATE POLICY "Members can send messages" ON public.channel_messages
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = sender_id AND (
    EXISTS (SELECT 1 FROM channel_members cm WHERE cm.channel_id = channel_messages.channel_id AND cm.user_id = auth.uid() AND cm.is_muted = false)
    OR EXISTS (SELECT 1 FROM channels c WHERE c.id = channel_messages.channel_id AND c.name = 'Global Chat')
  )
);
