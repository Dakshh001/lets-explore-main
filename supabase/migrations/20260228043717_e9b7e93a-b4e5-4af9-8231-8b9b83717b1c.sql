
-- Coin balances table
CREATE TABLE public.coin_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  balance integer NOT NULL DEFAULT 0,
  total_earned integer NOT NULL DEFAULT 0,
  total_spent integer NOT NULL DEFAULT 0,
  last_daily_login timestamp with time zone,
  login_streak integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.coin_balances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own balance" ON public.coin_balances FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own balance" ON public.coin_balances FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own balance" ON public.coin_balances FOR UPDATE USING (auth.uid() = user_id);

-- Coin transactions table
CREATE TABLE public.coin_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('earn', 'spend')),
  source text NOT NULL,
  amount integer NOT NULL,
  description text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.coin_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own transactions" ON public.coin_transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own transactions" ON public.coin_transactions FOR INSERT WITH CHECK (auth.uid() = user_id);

-- View tracking table (session-based, one per user per content)
CREATE TABLE public.content_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  content_type text NOT NULL CHECK (content_type IN ('post', 'reel', 'news')),
  content_id uuid NOT NULL,
  session_id text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, content_type, content_id)
);

ALTER TABLE public.content_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view content_views" ON public.content_views FOR SELECT USING (true);
CREATE POLICY "Anyone can insert views" ON public.content_views FOR INSERT WITH CHECK (true);

-- Post boosts table
CREATE TABLE public.post_boosts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL,
  user_id uuid NOT NULL,
  expires_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.post_boosts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Boosts viewable by everyone" ON public.post_boosts FOR SELECT USING (true);
CREATE POLICY "Users can create boosts" ON public.post_boosts FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Premium badges table
CREATE TABLE public.premium_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  badge_type text NOT NULL DEFAULT 'glow',
  purchased_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.premium_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Badges viewable by everyone" ON public.premium_badges FOR SELECT USING (true);
CREATE POLICY "Users can purchase badges" ON public.premium_badges FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Add followers/following
CREATE TABLE public.follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL,
  following_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(follower_id, following_id)
);

ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Follows viewable by everyone" ON public.follows FOR SELECT USING (true);
CREATE POLICY "Users can follow" ON public.follows FOR INSERT WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Users can unfollow" ON public.follows FOR DELETE USING (auth.uid() = follower_id);

-- Saved posts
CREATE TABLE public.saved_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  post_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, post_id)
);

ALTER TABLE public.saved_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own saved" ON public.saved_posts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can save posts" ON public.saved_posts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unsave posts" ON public.saved_posts FOR DELETE USING (auth.uid() = user_id);

-- Update handle_new_user to also create coin balance
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, username, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || LEFT(NEW.id::text, 8)), COALESCE(NEW.raw_user_meta_data->>'display_name', 'New User'));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  INSERT INTO public.coin_balances (user_id, balance) VALUES (NEW.id, 100);
  INSERT INTO public.coin_transactions (user_id, type, source, amount, description) VALUES (NEW.id, 'earn', 'signup', 100, 'Welcome bonus');
  RETURN NEW;
END;
$$;

-- Function to spend coins (server-side validation)
CREATE OR REPLACE FUNCTION public.spend_coins(p_user_id uuid, p_amount integer, p_source text, p_description text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  current_balance integer;
BEGIN
  SELECT balance INTO current_balance FROM coin_balances WHERE user_id = p_user_id FOR UPDATE;
  IF current_balance IS NULL OR current_balance < p_amount THEN
    RETURN false;
  END IF;
  UPDATE coin_balances SET balance = balance - p_amount, total_spent = total_spent + p_amount, updated_at = now() WHERE user_id = p_user_id;
  INSERT INTO coin_transactions (user_id, type, source, amount, description) VALUES (p_user_id, 'spend', p_source, p_amount, p_description);
  RETURN true;
END;
$$;

-- Function to earn coins
CREATE OR REPLACE FUNCTION public.earn_coins(p_user_id uuid, p_amount integer, p_source text, p_description text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO coin_balances (user_id, balance, total_earned)
  VALUES (p_user_id, p_amount, p_amount)
  ON CONFLICT (user_id) DO UPDATE SET balance = coin_balances.balance + p_amount, total_earned = coin_balances.total_earned + p_amount, updated_at = now();
  INSERT INTO coin_transactions (user_id, type, source, amount, description) VALUES (p_user_id, 'earn', p_source, p_amount, p_description);
END;
$$;

-- Function for daily login
CREATE OR REPLACE FUNCTION public.claim_daily_login(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  bal record;
  reward integer;
  streak integer;
BEGIN
  SELECT * INTO bal FROM coin_balances WHERE user_id = p_user_id FOR UPDATE;
  IF bal IS NULL THEN
    INSERT INTO coin_balances (user_id, balance, total_earned, last_daily_login, login_streak)
    VALUES (p_user_id, 10, 10, now(), 1);
    INSERT INTO coin_transactions (user_id, type, source, amount, description) VALUES (p_user_id, 'earn', 'login', 10, 'Daily login - Day 1');
    RETURN json_build_object('reward', 10, 'streak', 1);
  END IF;
  
  IF bal.last_daily_login IS NOT NULL AND bal.last_daily_login > now() - interval '24 hours' THEN
    RETURN json_build_object('reward', 0, 'streak', bal.login_streak, 'message', 'Already claimed today');
  END IF;
  
  IF bal.last_daily_login IS NOT NULL AND bal.last_daily_login > now() - interval '48 hours' THEN
    streak := bal.login_streak + 1;
  ELSE
    streak := 1;
  END IF;
  
  reward := LEAST(10 + (streak - 1) * 2, 50);
  
  UPDATE coin_balances SET balance = balance + reward, total_earned = total_earned + reward, last_daily_login = now(), login_streak = streak, updated_at = now() WHERE user_id = p_user_id;
  INSERT INTO coin_transactions (user_id, type, source, amount, description) VALUES (p_user_id, 'earn', 'login', reward, 'Daily login - Day ' || streak);
  RETURN json_build_object('reward', reward, 'streak', streak);
END;
$$;

-- Trigger for updated_at on coin_balances
CREATE TRIGGER update_coin_balances_updated_at
BEFORE UPDATE ON public.coin_balances
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
