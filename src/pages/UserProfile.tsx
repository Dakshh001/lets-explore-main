import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, Eye, MessageSquare, Grid3X3, Film, MessageCircle } from 'lucide-react';
import { getOrCreateConversation } from '@/lib/chat-api';
import FollowList from '@/components/FollowList';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { fetchPosts, type Post } from '@/lib/api';
import { getUserStats, followUser, unfollowUser, checkFollowing } from '@/lib/social-api';
import { Skeleton } from '@/components/ui/skeleton';
import ReelViewer from '@/components/ReelViewer';

interface UserProfileData {
  user_id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
}

const UserProfile = () => {
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState<UserProfileData | null>(null);
  const [stats, setStats] = useState({ posts: 0, followers: 0, following: 0, totalLikes: 0, totalViews: 0, totalComments: 0 });
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [reelPosts, setReelPosts] = useState<Post[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reelViewerOpen, setReelViewerOpen] = useState(false);
  const [reelStartIndex, setReelStartIndex] = useState(0);
  const [followListType, setFollowListType] = useState<'followers' | 'following' | null>(null);

  useEffect(() => {
    if (!userId) return;
    // Redirect to own profile
    if (user?.id === userId) { navigate('/profile', { replace: true }); return; }

    const load = async () => {
      setLoading(true);
      const [{ data: prof }, statsData, allPosts] = await Promise.all([
        supabase.from('profiles').select('*').eq('user_id', userId).single(),
        getUserStats(userId),
        fetchPosts(undefined, 100),
      ]);
      setProfileData(prof as UserProfileData);
      setStats(statsData);
      const uPosts = allPosts.filter(p => p.user_id === userId);
      setUserPosts(uPosts.filter(p => p.post_type !== 'reel'));
      setReelPosts(uPosts.filter(p => p.post_type === 'reel'));

      if (user) {
        const following = await checkFollowing(user.id, userId);
        setIsFollowing(following);
      }
      setLoading(false);
    };
    load();
  }, [userId, user]);

  const handleFollow = async () => {
    if (!user || !userId) return;
    if (isFollowing) {
      await unfollowUser(user.id, userId);
      setIsFollowing(false);
      setStats(s => ({ ...s, followers: s.followers - 1 }));
    } else {
      await followUser(user.id, userId);
      setIsFollowing(true);
      setStats(s => ({ ...s, followers: s.followers + 1 }));
    }
  };

  const openReel = (index: number) => {
    setReelStartIndex(index);
    setReelViewerOpen(true);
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

  if (!profileData) {
    return (
      <AppLayout>
        <div className="text-center py-20 text-muted-foreground">User not found</div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Profile Header */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <Avatar className="w-24 h-24 border-4 border-primary/30">
            <AvatarFallback className="bg-secondary text-foreground text-3xl font-bold">
              {profileData.username?.[0]?.toUpperCase() || 'U'}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-3 mb-3">
              <h1 className="text-xl font-display font-bold">{profileData.display_name || profileData.username}</h1>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant={isFollowing ? 'outline' : 'default'}
                  onClick={handleFollow}
                  className={!isFollowing ? 'gradient-primary text-primary-foreground' : ''}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    if (!user || !userId) return;
                    const convId = await getOrCreateConversation(user.id, userId);
                    navigate(`/chat/${convId}`);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Message
                </Button>
              </div>
            </div>

            <div className="flex justify-center sm:justify-start gap-6 mb-3">
              <div className="text-center">
                <p className="font-bold text-foreground">{stats.posts}</p>
                <p className="text-xs text-muted-foreground">Posts</p>
              </div>
              <button className="text-center hover:opacity-70 transition-opacity" onClick={() => setFollowListType('followers')}>
                <p className="font-bold text-foreground">{stats.followers}</p>
                <p className="text-xs text-muted-foreground">Followers</p>
              </button>
              <button className="text-center hover:opacity-70 transition-opacity" onClick={() => setFollowListType('following')}>
                <p className="font-bold text-foreground">{stats.following}</p>
                <p className="text-xs text-muted-foreground">Following</p>
              </button>
            </div>

            <p className="text-sm text-muted-foreground">@{profileData.username}</p>
            {profileData.bio && <p className="text-sm mt-1">{profileData.bio}</p>}
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="posts" className="w-full">
          <TabsList className="w-full grid grid-cols-2 bg-secondary">
            <TabsTrigger value="posts" className="gap-1 text-xs"><Grid3X3 className="w-4 h-4" /> Posts</TabsTrigger>
            <TabsTrigger value="reels" className="gap-1 text-xs"><Film className="w-4 h-4" /> Reels</TabsTrigger>
          </TabsList>

          <TabsContent value="posts" className="mt-4">
            {userPosts.length === 0 ? (
              <p className="text-center text-muted-foreground py-10">No posts yet</p>
            ) : (
              <div className="grid grid-cols-3 gap-1">
                {userPosts.map(p => (
                  <div key={p.id} className="aspect-square bg-secondary rounded overflow-hidden relative group cursor-pointer">
                    {p.media_url ? (
                      <img src={p.media_url} alt="" className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-2">
                        <p className="text-xs text-muted-foreground text-center line-clamp-4">{p.caption || p.content}</p>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 text-white text-sm">
                      <span className="flex items-center gap-1"><Heart className="w-4 h-4" />{p.like_count}</span>
                      <span className="flex items-center gap-1"><MessageSquare className="w-4 h-4" />{p.comment_count}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="reels" className="mt-4">
            {reelPosts.length === 0 ? (
              <p className="text-center text-muted-foreground py-10">No reels yet</p>
            ) : (
              <div className="grid grid-cols-3 gap-1">
                {reelPosts.map((p, i) => (
                  <button key={p.id} onClick={() => openReel(i)} className="aspect-[9/16] bg-secondary rounded overflow-hidden relative group cursor-pointer">
                    {p.thumbnail_url || p.media_url ? (
                      <img src={p.thumbnail_url || p.media_url!} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Film className="w-6 h-6 text-muted-foreground" />
                      </div>
                    )}
                    <div className="absolute bottom-1 left-1 flex items-center gap-1 text-white text-[10px] drop-shadow">
                      <Eye className="w-3 h-3" /> {p.view_count}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Reel Viewer Modal */}
      {reelViewerOpen && (
        <ReelViewer reels={reelPosts} startIndex={reelStartIndex} onClose={() => setReelViewerOpen(false)} />
      )}

      {followListType && userId && (
        <FollowList
          userId={userId}
          type={followListType}
          open={!!followListType}
          onClose={() => setFollowListType(null)}
        />
      )}
    </AppLayout>
  );
};

export default UserProfile;
