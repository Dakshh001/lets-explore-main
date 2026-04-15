
-- Update handle_new_user to give less signup bonus
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, username, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || LEFT(NEW.id::text, 8)), COALESCE(NEW.raw_user_meta_data->>'display_name', 'New User'));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  -- Reduced signup bonus from 100 to 25
  INSERT INTO public.coin_balances (user_id, balance) VALUES (NEW.id, 25);
  INSERT INTO public.coin_transactions (user_id, type, source, amount, description) VALUES (NEW.id, 'earn', 'signup', 25, 'Welcome bonus');
  RETURN NEW;
END;
$function$;

-- Update claim_daily_login to give fewer coins with harder streak requirements
CREATE OR REPLACE FUNCTION public.claim_daily_login(p_user_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  bal record;
  reward integer;
  streak integer;
BEGIN
  SELECT * INTO bal FROM coin_balances WHERE user_id = p_user_id FOR UPDATE;
  IF bal IS NULL THEN
    -- First time login - give 3 coins instead of 10
    INSERT INTO coin_balances (user_id, balance, total_earned, last_daily_login, login_streak)
    VALUES (p_user_id, 3, 3, now(), 1);
    INSERT INTO coin_transactions (user_id, type, source, amount, description) VALUES (p_user_id, 'earn', 'login', 3, 'Daily login - Day 1');
    RETURN json_build_object('reward', 3, 'streak', 1);
  END IF;
  
  IF bal.last_daily_login IS NOT NULL AND bal.last_daily_login > now() - interval '24 hours' THEN
    RETURN json_build_object('reward', 0, 'streak', bal.login_streak, 'message', 'Already claimed today');
  END IF;
  
  -- Streak resets if more than 48 hours
  IF bal.last_daily_login IS NOT NULL AND bal.last_daily_login > now() - interval '48 hours' THEN
    streak := bal.login_streak + 1;
  ELSE
    streak := 1;
  END IF;
  
  -- Reduced rewards: base 3, +1 per streak day, max 15
  -- Old: 10 + (streak-1)*2, max 50
  -- New: 3 + floor(streak/3), max 15 (need 7 day streak for 5 coins, 30 days for max)
  reward := LEAST(3 + FLOOR(streak / 3), 15);
  
  UPDATE coin_balances SET balance = balance + reward, total_earned = total_earned + reward, last_daily_login = now(), login_streak = streak, updated_at = now() WHERE user_id = p_user_id;
  INSERT INTO coin_transactions (user_id, type, source, amount, description) VALUES (p_user_id, 'earn', 'login', reward, 'Daily login - Day ' || streak);
  RETURN json_build_object('reward', reward, 'streak', streak);
END;
$function$;

-- Update game progress to give much fewer coins
CREATE OR REPLACE FUNCTION public.update_game_progress(p_user_id uuid, p_game_name text, p_score integer, p_won boolean DEFAULT false)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  progress record;
  xp_earned INTEGER;
  coins_earned INTEGER;
  new_level INTEGER;
  level_up BOOLEAN := false;
BEGIN
  -- Calculate XP (unchanged - still gives good XP)
  xp_earned := GREATEST(p_score / 10, 5);
  
  -- MUCH reduced coin earnings:
  -- Old: win = score/20 (min 5), lose = score/50 (min 1)
  -- New: win = score/100 (min 1), lose = score/200 (min 0), only if high score
  IF p_won THEN
    coins_earned := GREATEST(FLOOR(p_score / 100), 1);
  ELSE
    coins_earned := FLOOR(p_score / 200);
  END IF;
  
  -- Cap coins per game to max 5
  coins_earned := LEAST(coins_earned, 5);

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
    -- Bonus coins for leveling up: level * 2 (so level 5 = 10 coins)
    coins_earned := coins_earned + (new_level * 2);
    UPDATE game_progress SET level = new_level WHERE id = progress.id;
  END IF;

  -- Only award coins if actually earned some
  IF coins_earned > 0 THEN
    PERFORM earn_coins(p_user_id, coins_earned, 'game', 'Game reward: ' || p_game_name);
  END IF;

  RETURN json_build_object(
    'xp_earned', xp_earned,
    'coins_earned', coins_earned,
    'new_level', new_level,
    'level_up', level_up,
    'total_xp', progress.xp + xp_earned,
    'best_score', GREATEST(progress.best_score, p_score)
  );
END;
$function$;
