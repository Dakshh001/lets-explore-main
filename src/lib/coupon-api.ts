import { supabase } from '@/integrations/supabase/client';

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_value: number;
  max_uses: number | null;
  per_user_limit: number;
  times_used: number;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
  created_by: string;
}

export interface CouponUsage {
  id: string;
  coupon_id: string;
  user_id: string;
  discount_applied: number;
  order_amount: number;
  created_at: string;
}

export const fetchCoupons = async (): Promise<Coupon[]> => {
  const { data, error } = await supabase
    .from('coupons' as any)
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as unknown as Coupon[]) || [];
};

export const createCoupon = async (coupon: {
  code: string;
  description?: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_value?: number;
  max_uses?: number | null;
  per_user_limit?: number;
  expires_at?: string | null;
  created_by: string;
}) => {
  const { data, error } = await supabase
    .from('coupons' as any)
    .insert(coupon)
    .select()
    .single();
  if (error) throw error;
  return data as unknown as Coupon;
};

export const updateCoupon = async (id: string, updates: Partial<Coupon>) => {
  const { error } = await supabase
    .from('coupons' as any)
    .update(updates)
    .eq('id', id);
  if (error) throw error;
};

export const deleteCoupon = async (id: string) => {
  const { error } = await supabase
    .from('coupons' as any)
    .delete()
    .eq('id', id);
  if (error) throw error;
};

export const fetchCouponUsages = async (couponId: string): Promise<CouponUsage[]> => {
  const { data, error } = await supabase
    .from('coupon_usages' as any)
    .select('*')
    .eq('coupon_id', couponId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as unknown as CouponUsage[]) || [];
};

export const validateCoupon = async (code: string, userId: string, orderAmount = 0) => {
  const { data, error } = await supabase.rpc('validate_coupon', {
    p_code: code,
    p_user_id: userId,
    p_order_amount: orderAmount,
  });
  if (error) throw error;
  return data as { valid: boolean; error?: string; coupon_id?: string; discount_amount?: number; discount_type?: string; discount_value?: number; code?: string; description?: string; min_order_value?: number };
};

export const redeemCoupon = async (code: string, userId: string, orderAmount = 0) => {
  const { data, error } = await supabase.rpc('redeem_coupon', {
    p_code: code,
    p_user_id: userId,
    p_order_amount: orderAmount,
  });
  if (error) throw error;
  return data as { success?: boolean; valid?: boolean; error?: string; discount_applied?: number; code?: string; description?: string };
};
