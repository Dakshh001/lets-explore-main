import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Coins, Heart, Eye, MessageSquare, Gamepad2, TrendingUp, Grid3X3, Film, Bookmark, Settings, Clock, PlayCircle, ShoppingCart, ChevronRight, BarChart3, X, HelpCircle, Plus } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { getUserStats } from '@/lib/social-api';
import { fetchCoinTransactions, type CoinTransaction } from '@/lib/coins-api';
import type { Post } from '@/lib/api';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import ReelViewer from '@/components/ReelViewer';
import ReelThumbnail from '@/components/ReelThumbnail';
import ProfileSettings from '@/components/ProfileSettings';
import CoinRankBadge from '@/components/CoinRankBadge';
import HistoryTab from '@/components/HistoryTab';
import CoinShop from '@/components/CoinShop';
import ContentThumbnail from '@/components/ContentThumbnail';
import FollowList from '@/components/FollowList';
import StoryCreator from '@/components/StoryCreator';
import { fetchActiveStories, type StoryGroup } from '@/lib/stories-api';

const Profile = () => {
  const navigate = useNavigate();
  const { user, profile, coinBalance, refreshProfile } = useAuth();
  const [stats, setStats] = useState({ posts: 0, followers: 0, following: 0, totalLikes: 0, totalViews: 0, totalComments: 0 });
  const [transactions, setTransactions] = useState<CoinTransaction[]>([]);
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [reelPosts, setReelPosts] = useState<Post[]>([]);
  const [videoPosts, setVideoPosts] = useState<Post[]>([]);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const [likedPosts, setLikedPosts] = useState<Post[]>([]);
  const [watchHistory, setWatchHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reelViewerOpen, setReelViewerOpen] = useState(false);
  const [reelStartIndex, setReelStartIndex] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [coinShopOpen, setCoinShopOpen] = useState(false);
  const [viewingPost, setViewingPost] = useState<Post | null>(null);
  const [allPostsData, setAllPostsData] = useState<Post[]>([]);
  const [fetchedPostsMap, setFetchedPostsMap] = useState<Map<string, Post>>(new Map());
  const [followListType, setFollowListType] = useState<'followers' | 'following' | null>(null);
  const [storyCreatorOpen, setStoryCreatorOpen] = useState(false);
  const [myStoryGroup, setMyStoryGroup] = useState<StoryGroup | null>(null);

  const fetchPostsByIds = async (ids: string[]): Promise<Post[]> => {
    if (!ids.length) return [];
    const { data: posts } = await supabase.from('posts').select('*').in('id', ids);
    if (!posts?.length) return [];
    const userIds = [...new Set(posts.map(p => p.user_id))];
    const { data: profiles } = await supabase.from('profiles').select('user_id, username, display_name, avatar_url').in('user_id', userIds);
    const profileMap = new Map(profiles?.map(p => [p.user_id, p]) ?? []);
    return posts.map(p => ({ ...p, profile: profileMap.get(p.user_id) }));
  };

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    const [statsData, txns, { data: myPostsRaw }] = await Promise.all([
      getUserStats(user.id),
      fetchCoinTransactions(user.id),
      supabase.from('posts').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
    ]);
    setStats(statsData);
    setTransactions(txns);
    const myPosts: Post[] = myPostsRaw || [];
    setAllPostsData(myPosts);
    setUserPosts(myPosts.filter(p => p.post_type !== 'reel' && p.post_type !== 'video'));
    setReelPosts(myPosts.filter(p => p.post_type === 'reel'));
    setVideoPosts(myPosts.filter(p => p.post_type === 'video'));

    const [savedRes, likedRes, viewsRes] = await Promise.all([
      supabase.from('saved_posts').select('post_id').eq('user_id', user.id),
      supabase.from('likes').select('post_id').eq('user_id', user.id).order('created_at', { ascending: false }).limit(100),
      supabase.from('content_views').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(100),
    ]);

    const savedPostIds = (savedRes.data || []).map(s => s.post_id);
    const likedPostIds = (likedRes.data || []).map(l => l.post_id);
    const historyContentIds = (viewsRes.data || []).map(v => v.content_id);
    const allNeededIds = [...new Set([...savedPostIds, ...likedPostIds, ...historyContentIds])];
    const fetchedPosts = await fetchPostsByIds(allNeededIds);
    const postMap = new Map(fetchedPosts.map(p => [p.id, p]));
    setFetchedPostsMap(postMap);

    setSavedPosts(savedPostIds.map(id => postMap.get(id)).filter(Boolean) as Post[]);
    setLikedPosts(likedPostIds.map(id => postMap.get(id)).filter(Boolean) as Post[]);
    const validViews = (viewsRes.data || []).filter(v => postMap.has(v.content_id));
    setWatchHistory(validViews);

    // Load my active stories
    const storyGroups = await fetchActiveStories(user.id);
    const myGroup = storyGroups.find(g => g.user_id === user.id);
    setMyStoryGroup(myGroup || null);

    setLoading(false);
  };

  const loadStories = async () => {
    if (!user) return;
    const storyGroups = await fetchActiveStories(user.id);
    const myGroup = storyGroups.find(g => g.user_id === user.id);
    setMyStoryGroup(myGroup || null);
  };

  useEffect(() => { loadData(); }, [user]);

  const openPostViewer = (post: Post) => {
    if (post.post_type === 'reel') {
      const idx = reelPosts.findIndex(r => r.id === post.id);
      setReelStartIndex(idx >= 0 ? idx : 0);
      setReelViewerOpen(true);
    } else {
      setViewingPost(post);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="flex items-center gap-6">
            <Skeleton className="w-24 h-24 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-4 w-60" />
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Profile Header */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="relative">
            <button
              onClick={() => {
                if (myStoryGroup && myStoryGroup.stories.length > 0) {
                  // View own story - navigate to stories viewer
                  navigate('/');
                } 
              }}
              className="block"
            >
              <Avatar className={`w-24 h-24 ${myStoryGroup && myStoryGroup.stories.length > 0 ? 'ring-[3px] ring-primary ring-offset-2 ring-offset-background' : 'border-4 border-primary/30'}`}>
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover rounded-full" />
                ) : (
                  <AvatarFallback className="bg-secondary text-foreground text-3xl font-bold">
                    {profile?.username?.[0]?.toUpperCase() || 'U'}
                  </AvatarFallback>
                )}
              </Avatar>
            </button>
            {/* Add Story + button */}
            <button
              onClick={() => setStoryCreatorOpen(true)}
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg border-2 border-background hover:scale-110 transition-transform"
            >
              <Plus className="w-4 h-4" />
            </button>
            {myStoryGroup && myStoryGroup.stories.length > 0 && (
              <span className="absolute -top-1 -left-1 min-w-[20px] h-5 px-1 rounded-full bg-primary text-[10px] font-bold text-primary-foreground flex items-center justify-center">
                {myStoryGroup.stories.length}
              </span>
            )}
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-3 mb-3">
              <h1 className="text-xl font-display font-bold">{profile?.display_name || profile?.username}</h1>
              <Button variant="outline" size="sm" className="flex items-center gap-1.5 text-xs" onClick={() => navigate('/levels')}>
                <CoinRankBadge balance={coinBalance?.balance ?? 0} totalLikes={stats.totalLikes} />
                <span>View Levels</span>
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
              </Button>
              <div className="ml-auto flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={() => navigate('/insights')} className="text-muted-foreground hover:text-foreground" title="Creator Insights">
                  <BarChart3 className="w-5 h-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => navigate('/feedback')} className="text-muted-foreground hover:text-foreground" title="Help & Feedback">
                  <HelpCircle className="w-5 h-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setCoinShopOpen(true)} className="text-muted-foreground hover:text-foreground">
                  <ShoppingCart className="w-5 h-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setSettingsOpen(true)} className="text-muted-foreground hover:text-foreground">
                  <Settings className="w-5 h-5" />
                </Button>
              </div>
            </div>

            <div className="flex justify-center sm:justify-start gap-6 mb-3">
              {[
                { label: 'Posts', value: stats.posts, onClick: undefined },
                { label: 'Followers', value: stats.followers, onClick: () => setFollowListType('followers') },
                { label: 'Following', value: stats.following, onClick: () => setFollowListType('following') },
              ].map(s => (
                <button key={s.label} className="text-center hover:opacity-70 transition-opacity" onClick={s.onClick}>
                  <p className="font-bold text-foreground">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </button>
              ))}
            </div>

            <p className="text-sm text-muted-foreground">@{profile?.username}</p>
            {profile?.bio && <p className="text-sm mt-1">{profile.bio}</p>}
            <p className="text-xs text-muted-foreground mt-1">
              Joined {profile?.created_at ? formatDistanceToNow(new Date(profile.created_at), { addSuffix: true }) : 'recently'}
            </p>
          </div>
        </div>

        {/* Coin card */}
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                  <Coins className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Explore Coins</p>
                  <p className="text-2xl font-bold text-foreground">{coinBalance?.balance ?? 0}</p>
                </div>
              </div>
              <div className="flex gap-4 text-center">
                <div>
                  <p className="text-sm font-bold text-foreground">{coinBalance?.total_earned ?? 0}</p>
                  <p className="text-[11px] text-muted-foreground">Earned</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">{coinBalance?.total_spent ?? 0}</p>
                  <p className="text-[11px] text-muted-foreground">Spent</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">{coinBalance?.login_streak ?? 0}</p>
                  <p className="text-[11px] text-muted-foreground">Streak</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="posts" className="w-full">
          <TabsList className="w-full overflow-x-auto scrollbar-hide flex bg-secondary">
            <TabsTrigger value="posts" className="gap-1 text-xs flex-1"><Grid3X3 className="w-3.5 h-3.5" /> Posts</TabsTrigger>
            <TabsTrigger value="reels" className="gap-1 text-xs flex-1"><Film className="w-3.5 h-3.5" /> Reels</TabsTrigger>
            <TabsTrigger value="videos" className="gap-1 text-xs flex-1"><PlayCircle className="w-3.5 h-3.5" /> Videos</TabsTrigger>
            <TabsTrigger value="saved" className="gap-1 text-xs flex-1"><Bookmark className="w-3.5 h-3.5" /> Saved</TabsTrigger>
            <TabsTrigger value="liked" className="gap-1 text-xs flex-1"><Heart className="w-3.5 h-3.5" /> Liked</TabsTrigger>
            <TabsTrigger value="history" className="gap-1 text-xs flex-1"><Clock className="w-3.5 h-3.5" /> History</TabsTrigger>
            <TabsTrigger value="stats" className="gap-1 text-xs flex-1"><TrendingUp className="w-3.5 h-3.5" /> Stats</TabsTrigger>
          </TabsList>

          {/* Posts Tab */}
          <TabsContent value="posts" className="mt-4">
            {userPosts.length === 0 ? (
              <p className="text-center text-muted-foreground py-10">No posts yet</p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {userPosts.map(p => (
                  <ContentThumbnail key={p.id} post={p} type="post" onClick={() => openPostViewer(p)} />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Reels Tab */}
          <TabsContent value="reels" className="mt-4">
            {reelPosts.length === 0 ? (
              <p className="text-center text-muted-foreground py-10">No reels yet</p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {reelPosts.map((p, i) => (
                  <ReelThumbnail
                    key={p.id}
                    thumbnailUrl={p.thumbnail_url}
                    mediaUrl={p.media_url}
                    viewCount={p.view_count}
                    likeCount={p.like_count}
                    compact
                    onClick={() => { setReelStartIndex(i); setReelViewerOpen(true); }}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Videos Tab */}
          <TabsContent value="videos" className="mt-4">
            {videoPosts.length === 0 ? (
              <p className="text-center text-muted-foreground py-10">No videos yet</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {videoPosts.map(p => (
                  <button key={p.id} onClick={() => openPostViewer(p)} className="group block space-y-2 text-left">
                    <div className="relative aspect-video bg-secondary rounded-xl overflow-hidden">
                      {p.thumbnail_url || p.media_url ? (
                        <img src={p.thumbnail_url || p.media_url!} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center"><PlayCircle className="w-8 h-8 text-muted-foreground" /></div>
                      )}
                      <div className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-background/80 text-foreground text-[10px] font-semibold">Video</div>
                    </div>
                    <p className="text-xs font-medium text-foreground line-clamp-2 group-hover:text-primary transition-colors">{p.caption || 'Untitled'}</p>
                    <p className="text-[11px] text-muted-foreground">{p.view_count} views</p>
                  </button>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Saved Tab */}
          <TabsContent value="saved" className="mt-4">
            {savedPosts.length === 0 ? (
              <p className="text-center text-muted-foreground py-10">No saved posts</p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {savedPosts.map(p => (
                  p.post_type === 'reel' ? (
                    <ReelThumbnail
                      key={p.id}
                      thumbnailUrl={p.thumbnail_url}
                      mediaUrl={p.media_url}
                      viewCount={p.view_count}
                      likeCount={p.like_count}
                      compact
                      onClick={() => openPostViewer(p)}
                    />
                  ) : (
                    <ContentThumbnail key={p.id} post={p} type={p.post_type as any} onClick={() => openPostViewer(p)} showBookmark />
                  )
                ))}
              </div>
            )}
          </TabsContent>

          {/* Liked Tab */}
          <TabsContent value="liked" className="mt-4">
            {likedPosts.length === 0 ? (
              <p className="text-center text-muted-foreground py-10">No liked posts yet</p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {likedPosts.map(p => (
                  p.post_type === 'reel' ? (
                    <ReelThumbnail
                      key={p.id}
                      thumbnailUrl={p.thumbnail_url}
                      mediaUrl={p.media_url}
                      viewCount={p.view_count}
                      likeCount={p.like_count}
                      compact
                      onClick={() => openPostViewer(p)}
                    />
                  ) : (
                    <ContentThumbnail key={p.id} post={p} type={p.post_type as any} onClick={() => openPostViewer(p)} showHeart />
                  )
                ))}
              </div>
            )}
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="mt-4">
            <HistoryTab
              history={watchHistory}
              allPosts={allPostsData}
              fetchedPosts={fetchedPostsMap}
              onClear={async (type) => {
                if (!user) return;
                let query = supabase.from('content_views').delete().eq('user_id', user.id);
                if (type) query = query.eq('content_type', type);
                await query;
                await loadData();
              }}
            />
          </TabsContent>

          {/* Stats Tab */}
          <TabsContent value="stats" className="mt-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { icon: Eye, label: 'Total Views', value: stats.totalViews },
                { icon: Heart, label: 'Total Likes', value: stats.totalLikes },
                { icon: MessageSquare, label: 'Total Comments', value: stats.totalComments },
                { icon: Coins, label: 'Coins Earned', value: coinBalance?.total_earned ?? 0 },
                { icon: Gamepad2, label: 'Login Streak', value: coinBalance?.login_streak ?? 0 },
                { icon: TrendingUp, label: 'Engagement', value: stats.posts > 0 ? Math.round(((stats.totalLikes + stats.totalComments) / stats.posts) * 10) / 10 : 0 },
              ].map(({ icon: Icon, label, value }) => (
                <Card key={label} className="bg-card border-border">
                  <CardContent className="p-4 text-center">
                    <Icon className="w-5 h-5 mx-auto mb-2 text-primary" />
                    <p className="text-xl font-bold text-foreground">{value}</p>
                    <p className="text-[11px] text-muted-foreground">{label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Reel Viewer Modal — fixed fullscreen overlay */}
      {reelViewerOpen && (
        <div className="fixed inset-0 z-[100] bg-background">
          <ReelViewer reels={reelPosts} startIndex={reelStartIndex} onClose={() => setReelViewerOpen(false)} />
        </div>
      )}

      {/* Post Viewer Modal */}
      {viewingPost && (
        <div className="fixed inset-0 z-[100] bg-background/95 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setViewingPost(null)}>
          <div className="relative bg-card rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto border border-border shadow-xl" onClick={e => e.stopPropagation()}>
            <button onClick={() => setViewingPost(null)} className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-secondary flex items-center justify-center hover:bg-accent transition-colors">
              <X className="w-4 h-4 text-foreground" />
            </button>
            {viewingPost.media_url && (
              viewingPost.post_type === 'video' ? (
                <video src={viewingPost.media_url} controls autoPlay playsInline className="w-full rounded-t-2xl aspect-video object-contain bg-secondary" />
              ) : (
                <img src={viewingPost.media_url} alt="" className="w-full rounded-t-2xl object-cover max-h-[400px]" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
              )
            )}
            <div className="p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Avatar className="w-8 h-8">
                  {viewingPost.profile?.avatar_url ? (
                    <img src={viewingPost.profile.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
                  ) : (
                    <AvatarFallback className="bg-secondary text-foreground text-xs font-bold">
                      {viewingPost.profile?.username?.[0]?.toUpperCase() || 'U'}
                    </AvatarFallback>
                  )}
                </Avatar>
                <span className="text-sm font-bold text-foreground">{viewingPost.profile?.username || profile?.username}</span>
              </div>
              {viewingPost.caption && <p className="text-sm text-foreground">{viewingPost.caption}</p>}
              {viewingPost.content && <p className="text-sm text-muted-foreground">{viewingPost.content}</p>}
              <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2 border-t border-border">
                <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5" /> {viewingPost.like_count}</span>
                <span className="flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> {viewingPost.comment_count}</span>
                <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {viewingPost.view_count}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      <ProfileSettings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onProfileUpdated={() => { refreshProfile(); loadData(); }}
      />

      {/* Coin Shop */}
      <CoinShop open={coinShopOpen} onClose={() => setCoinShopOpen(false)} />

      {/* Follow List Modal */}
      {followListType && user && (
        <FollowList
          userId={user.id}
          type={followListType}
          open={!!followListType}
          onClose={() => setFollowListType(null)}
        />
      )}

      {/* Story Creator */}
      <StoryCreator
        open={storyCreatorOpen}
        onClose={() => setStoryCreatorOpen(false)}
        onCreated={() => { setStoryCreatorOpen(false); loadStories(); }}
      />
    </AppLayout>
  );
};

export default Profile;
