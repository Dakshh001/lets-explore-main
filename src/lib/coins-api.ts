import { supabase } from '@/integrations/supabase/client';

export interface CoinBalance {
  balance: number;
  total_earned: number;
  total_spent: number;
  login_streak: number;
  last_daily_login: string | null;
}

export interface CoinTransaction {
  id: string;
  type: string;
  source: string;
  amount: number;
  description: string | null;
  created_at: string;
}

export const fetchCoinBalance = async (userId: string): Promise<CoinBalance | null> => {
  const { data } = await supabase
    .from('coin_balances')
    .select('balance, total_earned, total_spent, login_streak, last_daily_login')
    .eq('user_id', userId)
    .maybeSingle();
  return data;
};

export const fetchCoinTransactions = async (userId: string, limit = 20): Promise<CoinTransaction[]> => {
  const { data } = await supabase
    .from('coin_transactions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  return (data as CoinTransaction[]) || [];
};

export const claimDailyLogin = async (userId: string) => {
  const { data, error } = await supabase.rpc('claim_daily_login', { p_user_id: userId });
  if (error) throw error;
  return data as { reward: number; streak: number; message?: string };
};

export const spendCoins = async (userId: string, amount: number, source: string, description: string) => {
  const { data, error } = await supabase.rpc('spend_coins', {
    p_user_id: userId,
    p_amount: amount,
    p_source: source,
    p_description: description,
  });
  if (error) throw error;
  return data as boolean;
};

export const earnCoins = async (userId: string, amount: number, source: string, description: string) => {
  const { error } = await supabase.rpc('earn_coins', {
    p_user_id: userId,
    p_amount: amount,
    p_source: source,
    p_description: description,
  });
  if (error) throw error;
};

// Coin costs - increased to make harder
export const COIN_COSTS = {
  boost_reel: 150,
  premium_badge: 500,
  featured_post: 250,
  premium_game: 100,
};

export const boostPost = async (userId: string, postId: string) => {
  const success = await spendCoins(userId, COIN_COSTS.boost_reel, 'boost', `Boosted post ${postId}`);
  if (!success) throw new Error('Insufficient coins');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  await supabase.from('post_boosts').insert({ post_id: postId, user_id: userId, expires_at: expiresAt });
  return true;
};

export const purchaseBadge = async (userId: string) => {
  const { data: existing } = await supabase.from('premium_badges').select('id').eq('user_id', userId).maybeSingle();
  if (existing) throw new Error('Already have a badge');
  const success = await spendCoins(userId, COIN_COSTS.premium_badge, 'badge', 'Premium profile badge');
  if (!success) throw new Error('Insufficient coins');
  await supabase.from('premium_badges').insert({ user_id: userId });
  return true;
};
