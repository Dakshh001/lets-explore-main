import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { supabase } from '@/integrations/supabase/client';
import { Trophy, TrendingUp } from 'lucide-react';
import CoinRankBadge from './CoinRankBadge';
import { Skeleton } from '@/components/ui/skeleton';

interface TopCreator {
  user_id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  total_likes: number;
  post_count: number;
  coin_balance: number;
}

const TopCreators: React.FC = () => {
  const navigate = useNavigate();
  const [creators, setCreators] = useState<TopCreator[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      // Get top creators by post engagement
      const { data: posts } = await supabase
        .from('posts')
        .select('user_id, like_count, view_count')
        .order('created_at', { ascending: false })
        .limit(500);

      if (!posts?.length) { setLoading(false); return; }

      // Aggregate by user
      const userMap = new Map<string, { likes: number; posts: number }>();
      posts.forEach(p => {
        const existing = userMap.get(p.user_id) || { likes: 0, posts: 0 };
        existing.likes += p.like_count || 0;
        existing.posts += 1;
        userMap.set(p.user_id, existing);
      });

      // Sort by likes, take top 5
      const topUserIds = [...userMap.entries()]
        .sort((a, b) => b[1].likes - a[1].likes)
        .slice(0, 5)
        .map(([id]) => id);

      if (!topUserIds.length) { setLoading(false); return; }

      const [{ data: profiles }, { data: balances }] = await Promise.all([
        supabase.from('profiles').select('user_id, username, display_name, avatar_url').in('user_id', topUserIds),
        supabase.from('coin_balances').select('user_id, balance').in('user_id', topUserIds),
      ]);

      const profileMap = new Map(profiles?.map(p => [p.user_id, p]) ?? []);
      const balanceMap = new Map(balances?.map(b => [b.user_id, b.balance]) ?? []);

      const result: TopCreator[] = topUserIds.map(uid => {
        const p = profileMap.get(uid);
        const stats = userMap.get(uid)!;
        return {
          user_id: uid,
          username: p?.username || 'Unknown',
          display_name: p?.display_name || null,
          avatar_url: p?.avatar_url || null,
          total_likes: stats.likes,
          post_count: stats.posts,
          coin_balance: balanceMap.get(uid) ?? 0,
        };
      });

      setCreators(result);
      setLoading(false);
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="bg-card rounded-xl border border-border p-4 space-y-3">
        <div className="flex items-center gap-2 mb-2">
          <Skeleton className="w-5 h-5 rounded" />
          <Skeleton className="h-5 w-32" />
        </div>
        {[1,2,3].map(i => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="w-10 h-10 rounded-full" />
            <div className="flex-1 space-y-1">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!creators.length) return null;

  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <div className="flex items-center gap-2 mb-4">
        <Trophy className="w-5 h-5 text-yellow-500" />
        <h3 className="font-display font-bold text-foreground text-sm">Top Creators</h3>
        <TrendingUp className="w-4 h-4 text-primary ml-auto" />
      </div>
      <div className="space-y-3">
        {creators.map((c, i) => (
          <button
            key={c.user_id}
            onClick={() => navigate(`/user/${c.user_id}`)}
            className="flex items-center gap-3 w-full hover:bg-secondary/50 rounded-lg p-1.5 -mx-1.5 transition-colors"
          >
            <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}</span>
            <Avatar className="w-9 h-9 border-2 border-primary/20">
              {c.avatar_url ? (
                <img src={c.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
              ) : (
                <AvatarFallback className="bg-secondary text-foreground text-xs font-bold">
                  {c.username[0]?.toUpperCase()}
                </AvatarFallback>
              )}
            </Avatar>
            <div className="flex-1 text-left">
              <p className="text-sm font-semibold text-foreground leading-tight">{c.display_name || c.username}</p>
              <p className="text-[11px] text-muted-foreground">{c.total_likes} likes · {c.post_count} posts</p>
            </div>
            <CoinRankBadge balance={c.coin_balance} totalLikes={c.total_likes} size="sm" />
          </button>
        ))}
      </div>
    </div>
  );
};

export default TopCreators;
