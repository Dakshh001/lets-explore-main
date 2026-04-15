
-- Table for "Not Interested" posts
CREATE TABLE public.hidden_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  post_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, post_id)
);

ALTER TABLE public.hidden_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own hidden posts" ON public.hidden_posts FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can hide posts" ON public.hidden_posts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unhide posts" ON public.hidden_posts FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Table for "Don't show posts from this account"
CREATE TABLE public.hidden_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  hidden_user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, hidden_user_id)
);

ALTER TABLE public.hidden_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own hidden users" ON public.hidden_users FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can hide users" ON public.hidden_users FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unhide users" ON public.hidden_users FOR DELETE TO authenticated USING (auth.uid() = user_id);
