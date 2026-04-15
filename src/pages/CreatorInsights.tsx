import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Eye, Heart, MessageSquare, TrendingUp, TrendingDown, Minus, BarChart3, Film, Grid3X3 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import type { Post } from '@/lib/api';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

interface PostInsight {
  id: string;
  caption: string | null;
  post_type: string;
  view_count: number;
  like_count: number;
  comment_count: number;
  created_at: string;
  engagementRate: number;
  performance: 'good' | 'average' | 'needs_improvement';
}

const CreatorInsights = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState<PostInsight[]>([]);
  const [totalViews, setTotalViews] = useState(0);
  const [totalLikes, setTotalLikes] = useState(0);
  const [totalComments, setTotalComments] = useState(0);

  useEffect(() => {
    if (!user) return;
    loadInsights();
  }, [user]);

  const loadInsights = async () => {
    if (!user) return;
    setLoading(true);
    const { data: rawPosts } = await supabase
      .from('posts')
      .select('id, caption, post_type, view_count, like_count, comment_count, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (!rawPosts?.length) { setLoading(false); return; }

    const views = rawPosts.reduce((s, p) => s + p.view_count, 0);
    const likes = rawPosts.reduce((s, p) => s + p.like_count, 0);
    const comments = rawPosts.reduce((s, p) => s + p.comment_count, 0);
    setTotalViews(views);
    setTotalLikes(likes);
    setTotalComments(comments);

    const avgEngagement = rawPosts.length > 0
      ? rawPosts.reduce((s, p) => s + (p.view_count > 0 ? ((p.like_count + p.comment_count) / p.view_count) * 100 : 0), 0) / rawPosts.length
      : 0;

    const withInsights: PostInsight[] = rawPosts.map(p => {
      const er = p.view_count > 0 ? ((p.like_count + p.comment_count) / p.view_count) * 100 : 0;
      let performance: PostInsight['performance'] = 'average';
      if (er > avgEngagement * 1.3) performance = 'good';
      else if (er < avgEngagement * 0.7) performance = 'needs_improvement';
      return { ...p, engagementRate: Math.round(er * 10) / 10, performance };
    });

    setPosts(withInsights);
    setLoading(false);
  };

  const overallEngagement = useMemo(() => {
    if (totalViews === 0) return 0;
    return Math.round(((totalLikes + totalComments) / totalViews) * 1000) / 10;
  }, [totalViews, totalLikes, totalComments]);

  // Chart data — last 14 posts chronologically
  const chartData = useMemo(() => {
    return [...posts].reverse().slice(-14).map((p, i) => ({
      name: `#${i + 1}`,
      views: p.view_count,
      likes: p.like_count,
      engagement: p.engagementRate,
    }));
  }, [posts]);

  // Growth comparison
  const growthData = useMemo(() => {
    if (posts.length < 4) return null;
    const recent = posts.slice(0, Math.ceil(posts.length / 2));
    const older = posts.slice(Math.ceil(posts.length / 2));
    const recentAvgViews = recent.reduce((s, p) => s + p.view_count, 0) / recent.length;
    const olderAvgViews = older.reduce((s, p) => s + p.view_count, 0) / older.length;
    const recentAvgEng = recent.reduce((s, p) => s + p.engagementRate, 0) / recent.length;
    const olderAvgEng = older.reduce((s, p) => s + p.engagementRate, 0) / older.length;
    return {
      viewsGrowth: olderAvgViews > 0 ? Math.round(((recentAvgViews - olderAvgViews) / olderAvgViews) * 100) : 0,
      engGrowth: olderAvgEng > 0 ? Math.round(((recentAvgEng - olderAvgEng) / olderAvgEng) * 100) : 0,
    };
  }, [posts]);

  const perfColors = {
    good: 'text-green-500',
    average: 'text-primary',
    needs_improvement: 'text-destructive',
  };
  const perfLabels = {
    good: 'Good Performance',
    average: 'Average',
    needs_improvement: 'Needs Improvement',
  };
  const PerfIcon = { good: TrendingUp, average: Minus, needs_improvement: TrendingDown };

  if (loading) {
    return (
      <AppLayout>
        <div className="max-w-2xl mx-auto space-y-4">
          <Skeleton className="h-8 w-48" />
          <div className="grid grid-cols-2 gap-3">
            {[1,2,3,4].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="w-8 h-8" onClick={() => navigate('/profile')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-display font-bold text-foreground">Creator Insights</h1>
        </div>

        {posts.length === 0 ? (
          <Card className="border-border">
            <CardContent className="p-8 text-center">
              <BarChart3 className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
              <p className="text-muted-foreground">Create some posts or reels to see your insights here.</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Overview Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Total Views', value: totalViews, icon: Eye },
                { label: 'Total Likes', value: totalLikes, icon: Heart },
                { label: 'Comments', value: totalComments, icon: MessageSquare },
                { label: 'Engagement', value: `${overallEngagement}%`, icon: TrendingUp },
              ].map(({ label, value, icon: Icon }) => (
                <Card key={label} className="border-border">
                  <CardContent className="p-3 text-center">
                    <Icon className="w-4 h-4 mx-auto mb-1.5 text-primary" />
                    <p className="text-lg font-bold text-foreground">{typeof value === 'number' ? value.toLocaleString() : value}</p>
                    <p className="text-[10px] text-muted-foreground">{label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Growth Indicators */}
            {growthData && (
              <Card className="border-border">
                <CardContent className="p-4">
                  <h3 className="text-sm font-bold text-foreground mb-3">Growth Comparison</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <div className={`text-lg font-bold ${growthData.viewsGrowth >= 0 ? 'text-green-500' : 'text-destructive'}`}>
                        {growthData.viewsGrowth >= 0 ? '+' : ''}{growthData.viewsGrowth}%
                      </div>
                      <p className="text-[10px] text-muted-foreground">Views vs previous</p>
                    </div>
                    <div className="text-center">
                      <div className={`text-lg font-bold ${growthData.engGrowth >= 0 ? 'text-green-500' : 'text-destructive'}`}>
                        {growthData.engGrowth >= 0 ? '+' : ''}{growthData.engGrowth}%
                      </div>
                      <p className="text-[10px] text-muted-foreground">Engagement vs previous</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Views Chart */}
            {chartData.length > 1 && (
              <Card className="border-border">
                <CardContent className="p-4">
                  <h3 className="text-sm font-bold text-foreground mb-3">Views Trend</h3>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                        <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                        <Line type="monotone" dataKey="views" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Engagement Chart */}
            {chartData.length > 1 && (
              <Card className="border-border">
                <CardContent className="p-4">
                  <h3 className="text-sm font-bold text-foreground mb-3">Engagement Rate (%)</h3>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                        <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                        <Bar dataKey="engagement" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Individual Post Performance */}
            <div>
              <h3 className="text-sm font-bold text-foreground mb-3">Content Performance</h3>
              <div className="space-y-2">
                {posts.slice(0, 20).map(p => {
                  const PIcon = PerfIcon[p.performance];
                  const TypeIcon = p.post_type === 'reel' ? Film : p.post_type === 'video' ? Eye : Grid3X3;
                  return (
                    <Card key={p.id} className="border-border">
                      <CardContent className="p-3 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                          <TypeIcon className="w-4 h-4 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">{p.caption || 'Untitled'}</p>
                          <div className="flex items-center gap-3 text-[10px] text-muted-foreground mt-0.5">
                            <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" /> {p.view_count}</span>
                            <span className="flex items-center gap-0.5"><Heart className="w-3 h-3" /> {p.like_count}</span>
                            <span>{p.engagementRate}% eng.</span>
                          </div>
                        </div>
                        <div className={`flex items-center gap-1 text-[10px] font-semibold ${perfColors[p.performance]} shrink-0`}>
                          <PIcon className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{perfLabels[p.performance]}</span>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
};

export default CreatorInsights;
