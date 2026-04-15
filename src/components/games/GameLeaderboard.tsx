import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Trophy, Medal, Crown, Users, Calendar } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface LeaderboardEntry {
  user_id: string;
  best_score: number;
  level: number;
  games_won: number;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
}

interface GameLeaderboardProps {
  gameName: string;
  onClose?: () => void;
}

const GameLeaderboard: React.FC<GameLeaderboardProps> = ({ gameName, onClose }) => {
  const { user } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [tab, setTab] = useState('global');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      let query = supabase
        .from('game_progress')
        .select('user_id, best_score, level, games_won')
        .eq('game_name', gameName)
        .order('best_score', { ascending: false })
        .limit(50);

      if (tab === 'weekly') {
        query = query.gte('updated_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());
      }

      const { data: progressData } = await query;
      if (!progressData?.length) { setEntries([]); setLoading(false); return; }

      let userIds = progressData.map(p => p.user_id);

      if (tab === 'friends' && user) {
        const { data: follows } = await supabase
          .from('follows')
          .select('follower_id, following_id')
          .or(`follower_id.eq.${user.id},following_id.eq.${user.id}`);
        const friendIds = new Set(follows?.map(f => f.follower_id === user.id ? f.following_id : f.follower_id) || []);
        friendIds.add(user.id);
        userIds = userIds.filter(id => friendIds.has(id));
      }

      if (userIds.length === 0) { setEntries([]); setLoading(false); return; }

      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, username, display_name, avatar_url')
        .in('user_id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);
      const merged = progressData
        .filter(p => profileMap.has(p.user_id) && (tab !== 'friends' || userIds.includes(p.user_id)))
        .map(p => ({ ...p, ...profileMap.get(p.user_id)! }))
        .sort((a, b) => b.best_score - a.best_score);

      setEntries(merged);
      setLoading(false);
    };
    fetchLeaderboard();
  }, [gameName, tab, user]);

  const rankIcon = (i: number) => {
    if (i === 0) return <Crown className="w-5 h-5 text-yellow-500" />;
    if (i === 1) return <Medal className="w-5 h-5 text-gray-400" />;
    if (i === 2) return <Medal className="w-5 h-5 text-amber-700" />;
    return <span className="text-xs font-bold text-muted-foreground w-5 text-center">{i + 1}</span>;
  };

  return (
    <Card className="shadow-card">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="font-display flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" /> Leaderboard
          </CardTitle>
          {onClose && <Button size="sm" variant="ghost" onClick={onClose}>✕</Button>}
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full mb-3">
            <TabsTrigger value="global" className="flex-1 text-xs gap-1"><Trophy className="w-3 h-3" /> Global</TabsTrigger>
            <TabsTrigger value="friends" className="flex-1 text-xs gap-1"><Users className="w-3 h-3" /> Friends</TabsTrigger>
            <TabsTrigger value="weekly" className="flex-1 text-xs gap-1"><Calendar className="w-3 h-3" /> Weekly</TabsTrigger>
          </TabsList>

          {['global', 'friends', 'weekly'].map(t => (
            <TabsContent key={t} value={t} className="space-y-1.5">
              {loading ? (
                <div className="text-center py-6 text-muted-foreground text-sm">Loading...</div>
              ) : entries.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground text-sm">
                  {t === 'friends' ? 'No friends have played yet' : 'No scores yet. Be the first!'}
                </div>
              ) : entries.map((entry, i) => (
                <div key={entry.user_id} className={`flex items-center gap-3 p-2.5 rounded-lg ${
                  entry.user_id === user?.id ? 'bg-primary/10 border border-primary/30' : 'bg-secondary/50'
                }`}>
                  {rankIcon(i)}
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={entry.avatar_url || ''} />
                    <AvatarFallback className="text-xs">{(entry.display_name || entry.username)?.[0]?.toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{entry.display_name || entry.username}</p>
                    <p className="text-[10px] text-muted-foreground">Lv.{entry.level} • {entry.games_won} wins</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary">{entry.best_score.toLocaleString()}</p>
                    <p className="text-[10px] text-muted-foreground">pts</p>
                  </div>
                </div>
              ))}
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default GameLeaderboard;
