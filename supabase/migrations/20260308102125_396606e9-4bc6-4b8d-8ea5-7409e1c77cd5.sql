
-- Game rooms for multiplayer
CREATE TABLE public.game_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_name text NOT NULL,
  room_code text NOT NULL DEFAULT upper(substr(md5(random()::text), 1, 6)),
  host_id uuid NOT NULL,
  guest_id uuid,
  status text NOT NULL DEFAULT 'waiting',
  game_state jsonb DEFAULT '{}',
  current_turn uuid,
  winner_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(room_code)
);

ALTER TABLE public.game_rooms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Game rooms viewable by participants" ON public.game_rooms
  FOR SELECT TO authenticated
  USING (host_id = auth.uid() OR guest_id = auth.uid() OR status = 'waiting');

CREATE POLICY "Users can create rooms" ON public.game_rooms
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = host_id);

CREATE POLICY "Participants can update rooms" ON public.game_rooms
  FOR UPDATE TO authenticated
  USING (host_id = auth.uid() OR guest_id = auth.uid());

CREATE POLICY "Host can delete rooms" ON public.game_rooms
  FOR DELETE TO authenticated
  USING (host_id = auth.uid());

-- Game invites
CREATE TABLE public.game_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES public.game_rooms(id) ON DELETE CASCADE NOT NULL,
  sender_id uuid NOT NULL,
  receiver_id uuid NOT NULL,
  game_name text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.game_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own invites" ON public.game_invites
  FOR SELECT TO authenticated
  USING (sender_id = auth.uid() OR receiver_id = auth.uid());

CREATE POLICY "Users can send invites" ON public.game_invites
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update invites they received" ON public.game_invites
  FOR UPDATE TO authenticated
  USING (receiver_id = auth.uid());

CREATE POLICY "Users can delete own invites" ON public.game_invites
  FOR DELETE TO authenticated
  USING (sender_id = auth.uid() OR receiver_id = auth.uid());

-- Enable realtime for game rooms
ALTER PUBLICATION supabase_realtime ADD TABLE public.game_rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE public.game_invites;
