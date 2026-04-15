
-- Admin-managed coupons table
CREATE TABLE public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  description text,
  discount_type text NOT NULL DEFAULT 'percentage' CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value numeric NOT NULL,
  min_order_value numeric DEFAULT 0,
  max_uses integer DEFAULT NULL,
  per_user_limit integer DEFAULT 1,
  times_used integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  expires_at timestamptz DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL
);

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

-- Everyone can view active coupons
CREATE POLICY "Active coupons viewable by authenticated" ON public.coupons
FOR SELECT TO authenticated
USING (is_active = true OR has_role(auth.uid(), 'admin'));

-- Admins can manage coupons
CREATE POLICY "Admins can insert coupons" ON public.coupons
FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update coupons" ON public.coupons
FOR UPDATE USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete coupons" ON public.coupons
FOR DELETE USING (has_role(auth.uid(), 'admin'));

-- Coupon usage tracking table
CREATE TABLE public.coupon_usages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  discount_applied numeric NOT NULL,
  order_amount numeric DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(coupon_id, user_id, created_at)
);

ALTER TABLE public.coupon_usages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own usages" ON public.coupon_usages
FOR SELECT USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can insert own usages" ON public.coupon_usages
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Function to validate and apply a coupon
CREATE OR REPLACE FUNCTION public.validate_coupon(p_code text, p_user_id uuid, p_order_amount numeric DEFAULT 0)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  coupon_rec record;
  user_usage_count integer;
  discount numeric;
BEGIN
  -- Find coupon
  SELECT * INTO coupon_rec FROM coupons WHERE UPPER(code) = UPPER(p_code) AND is_active = true;
  
  IF coupon_rec IS NULL THEN
    RETURN json_build_object('valid', false, 'error', 'Invalid or inactive coupon code');
  END IF;

  -- Check expiry
  IF coupon_rec.expires_at IS NOT NULL AND coupon_rec.expires_at < now() THEN
    RETURN json_build_object('valid', false, 'error', 'This coupon has expired');
  END IF;

  -- Check max uses
  IF coupon_rec.max_uses IS NOT NULL AND coupon_rec.times_used >= coupon_rec.max_uses THEN
    RETURN json_build_object('valid', false, 'error', 'This coupon has reached its usage limit');
  END IF;

  -- Check per-user limit
  SELECT COUNT(*) INTO user_usage_count FROM coupon_usages WHERE coupon_id = coupon_rec.id AND user_id = p_user_id;
  IF coupon_rec.per_user_limit IS NOT NULL AND user_usage_count >= coupon_rec.per_user_limit THEN
    RETURN json_build_object('valid', false, 'error', 'You have already used this coupon the maximum number of times');
  END IF;

  -- Check min order value
  IF coupon_rec.min_order_value > 0 AND p_order_amount < coupon_rec.min_order_value THEN
    RETURN json_build_object('valid', false, 'error', 'Minimum order value of ' || coupon_rec.min_order_value || ' required');
  END IF;

  -- Calculate discount
  IF coupon_rec.discount_type = 'percentage' THEN
    discount := ROUND(p_order_amount * coupon_rec.discount_value / 100, 2);
  ELSE
    discount := coupon_rec.discount_value;
  END IF;

  -- Discount cannot exceed order amount
  IF discount > p_order_amount AND p_order_amount > 0 THEN
    discount := p_order_amount;
  END IF;

  RETURN json_build_object(
    'valid', true,
    'coupon_id', coupon_rec.id,
    'code', coupon_rec.code,
    'description', coupon_rec.description,
    'discount_type', coupon_rec.discount_type,
    'discount_value', coupon_rec.discount_value,
    'discount_amount', discount,
    'min_order_value', coupon_rec.min_order_value
  );
END;
$$;

-- Function to redeem a coupon (atomically)
CREATE OR REPLACE FUNCTION public.redeem_coupon(p_code text, p_user_id uuid, p_order_amount numeric DEFAULT 0)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  validation json;
  coupon_id uuid;
  discount numeric;
BEGIN
  -- Validate first
  validation := validate_coupon(p_code, p_user_id, p_order_amount);
  
  IF NOT (validation->>'valid')::boolean THEN
    RETURN validation;
  END IF;

  coupon_id := (validation->>'coupon_id')::uuid;
  discount := (validation->>'discount_amount')::numeric;

  -- Lock the coupon row and increment usage
  UPDATE coupons SET times_used = times_used + 1, updated_at = now() WHERE id = coupon_id;

  -- Record the usage
  INSERT INTO coupon_usages (coupon_id, user_id, discount_applied, order_amount)
  VALUES (coupon_id, p_user_id, discount, p_order_amount);

  RETURN json_build_object(
    'success', true,
    'discount_applied', discount,
    'code', validation->>'code',
    'description', validation->>'description'
  );
END;
$$;
