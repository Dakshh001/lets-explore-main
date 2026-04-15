import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { boostPost, purchaseBadge, spendCoins, COIN_COSTS } from '@/lib/coins-api';
import { fetchPosts, type Post } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Coins, Zap, Award, Pin, Sparkles, TrendingUp, Gift, Info, ShoppingBag, Ticket, Clock, Check, ChevronRight, Plane, Tag, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { validateCoupon, redeemCoupon, type Coupon } from '@/lib/coupon-api';

const earnRates = [
  { label: 'Create a Post', amount: '+2', icon: Zap },
  { label: 'Upload a Reel', amount: '+3', icon: Zap },
  { label: 'Upload a Video', amount: '+5', icon: Zap },
  { label: 'Daily Login', amount: '+3–15', icon: Gift, note: 'Streak bonus' },
  { label: 'Like Received', amount: '+0.5', icon: TrendingUp },
  { label: 'Per 5K Views', amount: '+5', icon: TrendingUp },
  { label: 'Per 25K Views', amount: '+15', icon: Sparkles },
  { label: 'Win a Game', amount: '+1–5', icon: Zap },
  { label: 'Level Up (Games)', amount: '+Level×2', icon: Award },
];

const shopItems = [
  { id: 'boost_reel', label: 'Boost Post / Reel', desc: 'Promote for 24h', cost: 150, icon: Zap, needsPost: true },
  { id: 'featured_post', label: 'Pin Post', desc: 'Pin to top of profile', cost: 250, icon: Pin, needsPost: true },
  { id: 'premium_badge', label: 'Verified Badge', desc: 'Premium profile badge', cost: 500, icon: Award },
  { id: 'premium_theme', label: 'Premium Theme', desc: 'Exclusive profile styling', cost: 400, icon: Sparkles },
  { id: 'super_like', label: 'Super React Pack', desc: '100 premium reactions', cost: 300, icon: Sparkles },
  { id: 'highlight_reel', label: 'Highlight Reel', desc: 'Feature reel for 48h', cost: 750, icon: TrendingUp, needsPost: true },
];

const couponCategories = [
  {
    region: '🇮🇳 India',
    items: [
      { id: 'zomato_100', brand: 'Zomato', name: '₹100 Off on ₹400+', coins: 2500, discount: '₹100', color: 'from-red-500 to-red-700', emoji: '🍕', terms: 'Valid on orders ₹400+. 1 per user. Expires 30 days after redemption.', currency: 'INR' },
      { id: 'swiggy_150', brand: 'Swiggy', name: '₹150 Off on ₹500+', coins: 4000, discount: '₹150', color: 'from-orange-500 to-orange-700', emoji: '🍔', terms: 'Min order ₹500. Not valid on Instamart. Expires 30 days.', currency: 'INR' },
      { id: 'flipkart_200', brand: 'Flipkart', name: '₹200 Off on ₹1000+', coins: 5000, discount: '₹200', color: 'from-blue-500 to-blue-700', emoji: '🛒', terms: 'Valid on electronics & fashion. Min ₹1000. Expires 15 days.', currency: 'INR' },
      { id: 'amazon_in_300', brand: 'Amazon India', name: '₹300 Off on ₹1500+', coins: 7500, discount: '₹300', color: 'from-yellow-600 to-yellow-800', emoji: '📦', terms: 'All categories. Min ₹1500. Not on gift cards. Expires 30 days.', currency: 'INR' },
      { id: 'myntra_250', brand: 'Myntra', name: '₹250 Off on ₹1200+', coins: 6000, discount: '₹250', color: 'from-pink-500 to-pink-700', emoji: '👗', terms: 'Fashion & accessories. Min ₹1200. Expires 20 days.', currency: 'INR' },
      { id: 'uber_in_100', brand: 'Uber India', name: '₹100 Off on 3 Rides', coins: 3000, discount: '₹100', color: 'from-gray-700 to-gray-900', emoji: '🚗', terms: '₹33 off per ride, 3 rides. City rides only. Expires 7 days.', currency: 'INR' },
      { id: 'bookmyshow_150', brand: 'BookMyShow', name: '₹150 Off on Movies', coins: 4000, discount: '₹150', color: 'from-red-600 to-red-800', emoji: '🎬', terms: 'Max 2 tickets. Not on premieres. Expires 15 days.', currency: 'INR' },
      { id: 'makemytrip_500', brand: 'MakeMyTrip', name: '₹500 Off on Flights', coins: 12500, discount: '₹500', color: 'from-sky-500 to-sky-700', emoji: '✈️', terms: 'Domestic flights ₹3000+. Expires 30 days.', currency: 'INR' },
      { id: 'ajio_200', brand: 'AJIO', name: '₹200 Off on ₹999+', coins: 5000, discount: '₹200', color: 'from-purple-500 to-purple-700', emoji: '🧥', terms: 'All brands. Min ₹999. Expires 20 days.', currency: 'INR' },
      { id: 'bigbasket_100', brand: 'BigBasket', name: '₹100 Off on ₹600+', coins: 2500, discount: '₹100', color: 'from-green-500 to-green-700', emoji: '🥬', terms: 'Groceries only. Min ₹600. Expires 10 days.', currency: 'INR' },
    ]
  },
  {
    region: '🇺🇸 USA',
    items: [
      { id: 'amazon_us_10', brand: 'Amazon US', name: '$10 Off on $50+', coins: 5000, discount: '$10', color: 'from-yellow-600 to-yellow-800', emoji: '📦', terms: 'All categories. Min $50. Not on digital. Expires 30 days.', currency: 'USD' },
      { id: 'doordash_5', brand: 'DoorDash', name: '$5 Off on $20+', coins: 2500, discount: '$5', color: 'from-red-500 to-red-700', emoji: '🍕', terms: 'Food delivery. Min $20. Expires 14 days.', currency: 'USD' },
      { id: 'uber_us_10', brand: 'Uber US', name: '$10 Off 2 Rides', coins: 5000, discount: '$10', color: 'from-gray-700 to-gray-900', emoji: '🚗', terms: '$5 off per ride, 2 rides. Expires 7 days.', currency: 'USD' },
      { id: 'target_15', brand: 'Target', name: '$15 Off on $75+', coins: 7500, discount: '$15', color: 'from-red-600 to-red-800', emoji: '🎯', terms: 'In-store & online. Min $75. Expires 30 days.', currency: 'USD' },
      { id: 'starbucks_5', brand: 'Starbucks', name: '$5 Gift Credit', coins: 2500, discount: '$5', color: 'from-green-600 to-green-800', emoji: '☕', terms: 'Any beverage. Added to app wallet. Expires 60 days.', currency: 'USD' },
      { id: 'netflix_us', brand: 'Netflix', name: '1 Month Free', coins: 15000, discount: 'Free', color: 'from-red-700 to-red-900', emoji: '🎬', terms: 'Standard plan. New or returning subscribers. Code valid 30 days.', currency: 'USD' },
    ]
  },
  {
    region: '🇬🇧 UK',
    items: [
      { id: 'amazon_uk_10', brand: 'Amazon UK', name: '£10 Off on £50+', coins: 6000, discount: '£10', color: 'from-yellow-600 to-yellow-800', emoji: '📦', terms: 'All categories. Min £50. Expires 30 days.', currency: 'GBP' },
      { id: 'deliveroo_5', brand: 'Deliveroo', name: '£5 Off on £20+', coins: 3000, discount: '£5', color: 'from-teal-500 to-teal-700', emoji: '🍔', terms: 'Food delivery. Min £20. Expires 14 days.', currency: 'GBP' },
      { id: 'asos_15', brand: 'ASOS', name: '£15 Off on £60+', coins: 7500, discount: '£15', color: 'from-gray-800 to-black', emoji: '👕', terms: 'Fashion. Min £60. Not on sale items. Expires 20 days.', currency: 'GBP' },
    ]
  },
  {
    region: '🌍 Global',
    items: [
      { id: 'spotify_global', brand: 'Spotify', name: '1 Month Premium', coins: 10000, discount: 'Free', color: 'from-green-500 to-green-700', emoji: '🎵', terms: 'Individual plan. New or returning. Code valid 30 days.', currency: 'GLOBAL' },
      { id: 'discord_nitro', brand: 'Discord', name: '1 Month Nitro Basic', coins: 8000, discount: 'Free', color: 'from-indigo-500 to-indigo-700', emoji: '🎮', terms: 'Nitro Basic plan. 1 per account. Expires 30 days.', currency: 'GLOBAL' },
      { id: 'canva_pro', brand: 'Canva', name: '1 Month Pro', coins: 7500, discount: 'Free', color: 'from-violet-500 to-violet-700', emoji: '🎨', terms: 'Canva Pro individual. New users only. Expires 30 days.', currency: 'GLOBAL' },
      { id: 'chatgpt_plus', brand: 'ChatGPT', name: '$5 Off Plus', coins: 5000, discount: '$5', color: 'from-emerald-600 to-emerald-800', emoji: '🤖', terms: '$5 credit towards Plus subscription. Expires 30 days.', currency: 'USD' },
    ]
  },
];

// Flatten for compatibility
const coupons = couponCategories.flatMap(c => c.items);

interface Redemption {
  id: string;
  coupon_name: string;
  brand: string;
  coins_spent: number;
  discount_value: string;
  coupon_code: string;
  created_at: string;
}

const CoinShop: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { user, coinBalance, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [postSelectorFor, setPostSelectorFor] = useState<string | null>(null);
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [loadingRedemptions, setLoadingRedemptions] = useState(false);
  const [adminCoupons, setAdminCoupons] = useState<Coupon[]>([]);
  const [couponCode, setCouponCode] = useState('');
  const [validating, setValidating] = useState(false);
  const [couponResult, setCouponResult] = useState<{ valid: boolean; error?: string; discount_amount?: number; description?: string; code?: string } | null>(null);

  // Load user posts when post selector opens
  useEffect(() => {
    if (postSelectorFor && user) {
      setLoadingPosts(true);
      fetchPosts(undefined, 100).then(posts => {
        setUserPosts(posts.filter(p => p.user_id === user.id));
        setLoadingPosts(false);
      });
    }
  }, [postSelectorFor, user]);

  // Load redemption history & admin coupons
  useEffect(() => {
    if (open && user) {
      setLoadingRedemptions(true);
      supabase
        .from('coupon_redemptions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)
        .then(({ data }) => {
          setRedemptions((data as Redemption[]) || []);
          setLoadingRedemptions(false);
        });
      // Load admin-created coupons
      supabase
        .from('coupons' as any)
        .select('*')
        .eq('is_active', true)
        .then(({ data }) => {
          setAdminCoupons((data as unknown as Coupon[]) || []);
        });
    }
  }, [open, user]);

  const handlePurchase = async (itemId: string, cost: number, label: string, postId?: string) => {
    if (!user) return;
    setPurchasing(itemId);
    try {
      if (itemId === 'premium_badge') {
        await purchaseBadge(user.id);
      } else if ((itemId === 'boost_reel' || itemId === 'highlight_reel') && postId) {
        await boostPost(user.id, postId);
      } else {
        const success = await spendCoins(user.id, cost, itemId, label);
        if (!success) throw new Error('Insufficient coins');
      }
      toast({ title: `${label} purchased!`, description: `${cost} coins spent` });
      refreshProfile();
      setPostSelectorFor(null);
    } catch (err: any) {
      toast({ title: 'Purchase failed', description: err.message, variant: 'destructive' });
    } finally {
      setPurchasing(null);
    }
  };

  const handleRedeemCoupon = async (coupon: typeof coupons[0]) => {
    if (!user) return;
    setPurchasing(coupon.id);
    try {
      const success = await spendCoins(user.id, coupon.coins, 'coupon', `${coupon.brand} - ${coupon.name}`);
      if (!success) throw new Error('Insufficient coins');
      
      const code = 'FH-' + Math.random().toString(36).substring(2, 10).toUpperCase();
      await supabase.from('coupon_redemptions').insert({
        user_id: user.id,
        coupon_name: coupon.name,
        brand: coupon.brand,
        coins_spent: coupon.coins,
        discount_value: coupon.discount,
        coupon_code: code,
      });
      
      toast({ title: `🎉 Coupon Redeemed!`, description: `Code: ${code}` });
      refreshProfile();
      // Refresh redemptions
      const { data } = await supabase
        .from('coupon_redemptions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);
      setRedemptions((data as Redemption[]) || []);
    } catch (err: any) {
      toast({ title: 'Redemption failed', description: err.message, variant: 'destructive' });
    } finally {
      setPurchasing(null);
    }
  };

  const balance = coinBalance?.balance ?? 0;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto p-0">
        <DialogHeader className="p-4 pb-0">
          <DialogTitle className="flex items-center gap-2 font-display">
            <Coins className="w-5 h-5 text-yellow-500" /> Coin Shop
          </DialogTitle>
        </DialogHeader>

        {/* Balance */}
        <div className="mx-4 flex items-center justify-center gap-3 py-3 rounded-xl bg-gradient-to-r from-yellow-500/10 to-amber-500/10 border border-yellow-500/20">
          <Coins className="w-7 h-7 text-yellow-500" />
          <div className="text-center">
            <p className="text-2xl font-bold text-foreground">{balance}</p>
            <p className="text-[11px] text-muted-foreground">Available Coins</p>
          </div>
        </div>

        <Tabs defaultValue="shop" className="px-4 pb-4">
          <TabsList className="w-full grid grid-cols-4 bg-secondary mb-3">
            <TabsTrigger value="shop" className="text-[11px] gap-1"><ShoppingBag className="w-3.5 h-3.5" />Shop</TabsTrigger>
            <TabsTrigger value="coupons" className="text-[11px] gap-1"><Ticket className="w-3.5 h-3.5" />Coupons</TabsTrigger>
            <TabsTrigger value="history" className="text-[11px] gap-1"><Clock className="w-3.5 h-3.5" />History</TabsTrigger>
            <TabsTrigger value="earn" className="text-[11px] gap-1"><Info className="w-3.5 h-3.5" />Earn</TabsTrigger>
          </TabsList>

          {/* ---- SHOP TAB ---- */}
          <TabsContent value="shop" className="space-y-2 mt-0">
            {/* Post selector overlay */}
            {postSelectorFor ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground">Select a Post to Boost</h3>
                  <Button variant="ghost" size="sm" onClick={() => setPostSelectorFor(null)} className="text-xs">Cancel</Button>
                </div>
                {loadingPosts ? (
                  <div className="py-8 text-center text-muted-foreground text-sm">Loading posts...</div>
                ) : userPosts.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground text-sm">No posts to boost. Create one first!</div>
                ) : (
                  <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
                    {userPosts.map(p => {
                      const item = shopItems.find(s => s.id === postSelectorFor)!;
                      return (
                        <button
                          key={p.id}
                          onClick={() => handlePurchase(postSelectorFor, item.cost, item.label, p.id)}
                          disabled={purchasing === postSelectorFor}
                          className="w-full flex items-center gap-3 p-2.5 rounded-lg bg-card border border-border hover:border-primary/50 transition-colors text-left"
                        >
                          <div className="w-12 h-12 rounded-lg bg-secondary overflow-hidden shrink-0">
                            {p.media_url ? (
                              <img src={p.thumbnail_url || p.media_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] text-muted-foreground p-1">{p.caption?.substring(0, 20) || 'Text'}</div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-foreground truncate">{p.caption || p.content || 'Untitled'}</p>
                            <p className="text-[10px] text-muted-foreground">{p.post_type} · {p.like_count} likes · {p.view_count} views</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <>
                {shopItems.map(item => {
                  const Icon = item.icon;
                  const canAfford = balance >= item.cost;
                  return (
                    <div key={item.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-card border border-border">
                      <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground">{item.label}</p>
                        <p className="text-[10px] text-muted-foreground">{item.desc}</p>
                      </div>
                      <Button
                        size="sm"
                        disabled={!canAfford || purchasing === item.id}
                        onClick={() => {
                          if (item.needsPost) {
                            setPostSelectorFor(item.id);
                          } else {
                            handlePurchase(item.id, item.cost, item.label);
                          }
                        }}
                        className={`text-xs h-8 ${canAfford ? 'gradient-primary text-primary-foreground' : ''}`}
                      >
                        <Coins className="w-3 h-3 mr-1" /> {item.cost}
                      </Button>
                    </div>
                  );
                })}
              </>
            )}
          </TabsContent>

          {/* ---- COUPONS TAB ---- */}
          <TabsContent value="coupons" className="space-y-3 mt-0">
            {/* Coupon code entry */}
            <div className="p-3 rounded-xl bg-secondary/50 border border-border space-y-2">
              <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-primary" /> Have a coupon code?
              </p>
              <div className="flex gap-2">
                <Input
                  value={couponCode}
                  onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCouponResult(null); }}
                  placeholder="Enter code..."
                  className="h-9 text-sm font-mono flex-1"
                  maxLength={20}
                />
                <Button
                  size="sm"
                  className="h-9 text-xs"
                  disabled={!couponCode.trim() || validating}
                  onClick={async () => {
                    if (!user) return;
                    setValidating(true);
                    try {
                      const result = await validateCoupon(couponCode.trim(), user.id);
                      setCouponResult(result);
                    } catch {
                      setCouponResult({ valid: false, error: 'Validation failed' });
                    }
                    setValidating(false);
                  }}
                >
                  {validating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Apply'}
                </Button>
              </div>
              {couponResult && (
                <div className={`flex items-start gap-2 p-2 rounded-lg text-xs ${couponResult.valid ? 'bg-green-500/10 text-green-700 dark:text-green-400' : 'bg-destructive/10 text-destructive'}`}>
                  {couponResult.valid ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                  <div>
                    {couponResult.valid ? (
                      <>
                        <p className="font-medium">Discount: ₹{couponResult.discount_amount} off</p>
                        {couponResult.description && <p className="text-[10px] opacity-80">{couponResult.description}</p>}
                        <Button
                          size="sm"
                          className="mt-1.5 h-7 text-[10px]"
                          onClick={async () => {
                            if (!user) return;
                            setValidating(true);
                            try {
                              const result = await redeemCoupon(couponCode.trim(), user.id);
                              if (result.success) {
                                toast({ title: '🎉 Coupon Redeemed!', description: `₹${result.discount_applied} discount applied` });
                                setCouponCode('');
                                setCouponResult(null);
                              } else {
                                toast({ title: 'Failed', description: result.error, variant: 'destructive' });
                              }
                            } catch (err: any) {
                              toast({ title: 'Error', description: err.message, variant: 'destructive' });
                            }
                            setValidating(false);
                          }}
                        >
                          Redeem Now
                        </Button>
                      </>
                    ) : (
                      <p>{couponResult.error}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Admin-created coupons */}
            {adminCoupons.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-foreground">Available Coupons</p>
                {adminCoupons.map(ac => {
                  const expired = ac.expires_at && new Date(ac.expires_at) < new Date();
                  if (expired) return null;
                  return (
                    <div key={ac.id} className="p-2.5 rounded-xl bg-card border border-border flex items-center justify-between">
                      <div>
                        <p className="font-mono text-xs font-bold text-primary">{ac.code}</p>
                        <p className="text-[10px] text-muted-foreground">{ac.description || `${ac.discount_type === 'percentage' ? ac.discount_value + '% off' : '₹' + ac.discount_value + ' off'}`}</p>
                        {ac.min_order_value > 0 && <p className="text-[9px] text-muted-foreground">Min order: ₹{ac.min_order_value}</p>}
                      </div>
                      <Button
                        size="sm"
                        className="text-[10px] h-7"
                        onClick={() => { setCouponCode(ac.code); setCouponResult(null); }}
                      >
                        Use
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Coin-purchase coupons by region */}
            {couponCategories.map(category => (
              <div key={category.region} className="space-y-2">
                <p className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                  {category.region}
                </p>
                {category.items.map(coupon => {
                  const canAfford = balance >= coupon.coins;
                  return (
                    <div key={coupon.id} className={`relative rounded-xl overflow-hidden border border-border`}>
                      <div className={`bg-gradient-to-r ${coupon.color} px-3 py-2 flex items-center justify-between`}>
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{coupon.emoji}</span>
                          <div>
                            <p className="text-white text-xs font-bold">{coupon.brand}</p>
                            <p className="text-white/80 text-[10px]">{coupon.name}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-white text-lg font-bold">{coupon.discount}</p>
                          <p className="text-white/70 text-[9px]">OFF</p>
                        </div>
                      </div>
                      <div className="bg-card px-3 py-1.5">
                        <p className="text-[9px] text-muted-foreground mb-1.5">{coupon.terms}</p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1 text-yellow-500">
                            <Coins className="w-3.5 h-3.5" />
                            <span className="text-xs font-bold">{coupon.coins.toLocaleString()} coins</span>
                          </div>
                          <Button
                            size="sm"
                            disabled={!canAfford || purchasing === coupon.id}
                            onClick={() => handleRedeemCoupon(coupon)}
                            className={`text-xs h-7 ${canAfford ? 'gradient-primary text-primary-foreground' : ''}`}
                          >
                            {purchasing === coupon.id ? 'Redeeming...' : 'Redeem'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </TabsContent>

          {/* ---- HISTORY TAB ---- */}
          <TabsContent value="history" className="space-y-2 mt-0">
            <p className="text-[11px] text-muted-foreground">Your redeemed coupons & purchase history</p>
            {loadingRedemptions ? (
              <div className="py-8 text-center text-muted-foreground text-sm">Loading...</div>
            ) : redemptions.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground text-sm">No redemptions yet. Redeem coupons to see them here!</div>
            ) : (
              <div className="space-y-2">
                {redemptions.map(r => (
                  <div key={r.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-card border border-border">
                    <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center shrink-0">
                      <Ticket className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground">{r.brand} — {r.discount_value} Off</p>
                      <p className="text-[10px] text-muted-foreground">{r.coupon_name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {new Date(r.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-mono font-bold text-primary bg-primary/10 px-2 py-1 rounded">{r.coupon_code}</p>
                      <p className="text-[9px] text-muted-foreground mt-0.5">{r.coins_spent} coins</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* ---- EARN TAB ---- */}
          <TabsContent value="earn" className="space-y-2 mt-0">
            <div className="grid grid-cols-2 gap-2">
              {earnRates.map(r => {
                const Icon = r.icon;
                return (
                  <div key={r.label} className="flex items-center gap-2 p-2 rounded-lg bg-secondary">
                    <Icon className="w-3.5 h-3.5 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-foreground font-medium truncate">{r.label}</p>
                      <p className="text-[11px] text-primary font-bold">{r.amount}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default CoinShop;
