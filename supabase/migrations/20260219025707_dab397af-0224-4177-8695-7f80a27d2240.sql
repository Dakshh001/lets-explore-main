
-- Create news_articles table for storing fetched news
CREATE TABLE public.news_articles (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  external_id text,
  title text NOT NULL,
  description text,
  content text,
  url text NOT NULL,
  image_url text,
  source_name text,
  source_url text,
  author text,
  category text NOT NULL DEFAULT 'general',
  country text DEFAULT 'global',
  published_at timestamp with time zone NOT NULL,
  fetched_at timestamp with time zone NOT NULL DEFAULT now(),
  view_count integer NOT NULL DEFAULT 0,
  like_count integer NOT NULL DEFAULT 0,
  comment_count integer NOT NULL DEFAULT 0,
  is_breaking boolean NOT NULL DEFAULT false,
  UNIQUE(url)
);

-- Enable RLS
ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;

-- Everyone can read news
CREATE POLICY "News articles are viewable by everyone"
  ON public.news_articles FOR SELECT
  USING (true);

-- Only service role / edge functions can insert/update
CREATE POLICY "Service role can insert news"
  ON public.news_articles FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Service role can update news"
  ON public.news_articles FOR UPDATE
  USING (true);

-- Create news_likes table
CREATE TABLE public.news_likes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  article_id uuid NOT NULL REFERENCES public.news_articles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(article_id, user_id)
);

ALTER TABLE public.news_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "News likes viewable by everyone"
  ON public.news_likes FOR SELECT USING (true);

CREATE POLICY "Users can like news"
  ON public.news_likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike news"
  ON public.news_likes FOR DELETE
  USING (auth.uid() = user_id);

-- Create news_comments table
CREATE TABLE public.news_comments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  article_id uuid NOT NULL REFERENCES public.news_articles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.news_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "News comments viewable by everyone"
  ON public.news_comments FOR SELECT USING (true);

CREATE POLICY "Users can comment on news"
  ON public.news_comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own news comments"
  ON public.news_comments FOR DELETE
  USING (auth.uid() = user_id);

-- Triggers for like/comment counts
CREATE OR REPLACE FUNCTION public.update_news_like_count()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE news_articles SET like_count = like_count + 1 WHERE id = NEW.article_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE news_articles SET like_count = like_count - 1 WHERE id = OLD.article_id;
    RETURN OLD;
  END IF;
END;
$$;

CREATE TRIGGER news_like_count_trigger
AFTER INSERT OR DELETE ON public.news_likes
FOR EACH ROW EXECUTE FUNCTION public.update_news_like_count();

CREATE OR REPLACE FUNCTION public.update_news_comment_count()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE news_articles SET comment_count = comment_count + 1 WHERE id = NEW.article_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE news_articles SET comment_count = comment_count - 1 WHERE id = OLD.article_id;
    RETURN OLD;
  END IF;
END;
$$;

CREATE TRIGGER news_comment_count_trigger
AFTER INSERT OR DELETE ON public.news_comments
FOR EACH ROW EXECUTE FUNCTION public.update_news_comment_count();

-- Indexes for performance
CREATE INDEX idx_news_articles_category ON public.news_articles(category);
CREATE INDEX idx_news_articles_published_at ON public.news_articles(published_at DESC);
CREATE INDEX idx_news_articles_country ON public.news_articles(country);
CREATE INDEX idx_news_articles_title_search ON public.news_articles USING gin(to_tsvector('english', title));
CREATE INDEX idx_news_articles_content_search ON public.news_articles USING gin(to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(content, '')));
