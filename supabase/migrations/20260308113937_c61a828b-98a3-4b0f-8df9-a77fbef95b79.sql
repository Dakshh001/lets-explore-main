
-- Game progress table for level tracking
CREATE TABLE public.game_progress (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  game_name TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 1,
  xp INTEGER NOT NULL DEFAULT 0,
  games_played INTEGER NOT NULL DEFAULT 0,
  games_won INTEGER NOT NULL DEFAULT 0,
  best_score INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, game_name)
);

ALTER TABLE public.game_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all progress" ON public.game_progress FOR SELECT USING (true);
CREATE POLICY "Users can insert own progress" ON public.game_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own progress" ON public.game_progress FOR UPDATE USING (auth.uid() = user_id);

-- Game chat messages for multiplayer
CREATE TABLE public.game_chat_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.game_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view game chat" ON public.game_chat_messages FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.game_rooms r 
    WHERE r.id = game_chat_messages.room_id 
    AND (r.host_id = auth.uid() OR r.guest_id = auth.uid())
  ));

CREATE POLICY "Participants can send game chat" ON public.game_chat_messages FOR INSERT
  WITH CHECK (auth.uid() = sender_id AND EXISTS (
    SELECT 1 FROM public.game_rooms r 
    WHERE r.id = game_chat_messages.room_id 
    AND (r.host_id = auth.uid() OR r.guest_id = auth.uid())
  ));

-- Enable realtime for game chat
ALTER PUBLICATION supabase_realtime ADD TABLE public.game_chat_messages;

-- Function to update game progress and award coins
CREATE OR REPLACE FUNCTION public.update_game_progress(
  p_user_id UUID,
  p_game_name TEXT,
  p_score INTEGER,
  p_won BOOLEAN DEFAULT false
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  progress record;
  xp_earned INTEGER;
  coins_earned INTEGER;
  new_level INTEGER;
  level_up BOOLEAN := false;
BEGIN
  -- Calculate XP and coins
  xp_earned := GREATEST(p_score / 10, 5);
  coins_earned := CASE 
    WHEN p_won THEN GREATEST(p_score / 20, 5)
    ELSE GREATEST(p_score / 50, 1)
  END;

  -- Upsert game progress
  INSERT INTO game_progress (user_id, game_name, level, xp, games_played, games_won, best_score)
  VALUES (p_user_id, p_game_name, 1, xp_earned, 1, CASE WHEN p_won THEN 1 ELSE 0 END, p_score)
  ON CONFLICT (user_id, game_name) DO UPDATE SET
    xp = game_progress.xp + xp_earned,
    games_played = game_progress.games_played + 1,
    games_won = game_progress.games_won + CASE WHEN p_won THEN 1 ELSE 0 END,
    best_score = GREATEST(game_progress.best_score, p_score),
    updated_at = now()
  RETURNING * INTO progress;

  -- Calculate level (every 100 XP = 1 level)
  new_level := GREATEST(1, progress.xp / 100 + 1);
  IF new_level > progress.level THEN
    level_up := true;
    UPDATE game_progress SET level = new_level WHERE id = progress.id;
  END IF;

  -- Award coins
  PERFORM earn_coins(p_user_id, coins_earned, 'game', 'Game reward: ' || p_game_name);

  RETURN json_build_object(
    'xp_earned', xp_earned,
    'coins_earned', coins_earned,
    'new_level', new_level,
    'level_up', level_up,
    'total_xp', progress.xp + xp_earned,
    'best_score', GREATEST(progress.best_score, p_score)
  );
END;
$$;
