
-- Add business profile info table
CREATE TABLE public.business_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  is_business boolean NOT NULL DEFAULT false,
  whatsapp_number text,
  phone_number text,
  website_url text,
  business_name text,
  business_category text,
  default_actions text[] DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.business_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Business profiles viewable by everyone" ON public.business_profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert own business profile" ON public.business_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own business profile" ON public.business_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- Add promotion columns to posts
ALTER TABLE public.posts 
  ADD COLUMN is_promotion boolean NOT NULL DEFAULT false,
  ADD COLUMN promotion_actions text[] DEFAULT '{}',
  ADD COLUMN promotion_whatsapp text,
  ADD COLUMN promotion_phone text,
  ADD COLUMN promotion_website text;
