
-- Add watch_progress column to content_views for long video tracking
ALTER TABLE public.content_views ADD COLUMN IF NOT EXISTS watch_progress real DEFAULT 0;
