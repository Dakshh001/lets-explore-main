
-- Drop overly permissive policies and replace with admin-only
DROP POLICY IF EXISTS "Service role can insert news" ON public.news_articles;
DROP POLICY IF EXISTS "Service role can update news" ON public.news_articles;

-- Only admins can insert/update news (edge function uses service role which bypasses RLS)
CREATE POLICY "Admins can insert news"
  ON public.news_articles FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update news"
  ON public.news_articles FOR UPDATE
  USING (has_role(auth.uid(), 'admin'::app_role));
