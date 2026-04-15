import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { fetchPosts, toggleLike, checkLiked, fetchComments, addComment, type Post, type Comment } from '@/lib/api';
import { trackView } from '@/lib/view-tracking';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/AppLayout';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Heart, MessageCircle, Share2, Eye, ChevronDown, ChevronUp, Play, ArrowLeft } from 'lucide-react';
import { followUser, unfollowUser, checkFollowing } from '@/lib/social-api';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

const VideoPlayer = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);

  const [video, setVideo] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [following, setFollowing] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [recommended, setRecommended] = useState<Post[]>([]);
  const [videoError, setVideoError] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      setVideoError(false);
      const allVideos = await fetchPosts('video', 50);
      const found = allVideos.find(v => v.id === id);
      if (found) {
        setVideo(found);
        setLikeCount(found.like_count);
        setRecommended(allVideos.filter(v => v.id !== id).slice(0, 8));
        if (user) {
          checkLiked(id, user.id).then(setLiked);
          checkFollowing(user.id, found.user_id).then(setFollowing);
        }
        trackView('post', id, user?.id);
        const cmts = await fetchComments(id);
        setComments(cmts);
      }
      setLoading(false);
    };
    load();
  }, [id, user]);

  const handleLike = async () => {
    if (!user || !id) return;
    const result = await toggleLike(id, user.id);
    setLiked(result);
    setLikeCount(prev => result ? prev + 1 : prev - 1);
  };

  const handleFollow = async () => {
    if (!user || !video) return;
    if (following) {
      await unfollowUser(user.id, video.user_id);
      setFollowing(false);
    } else {
      await followUser(user.id, video.user_id);
      setFollowing(true);
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !id || !commentText.trim()) return;
    await addComment(id, user.id, commentText.trim());
    setCommentText('');
    const cmts = await fetchComments(id);
    setComments(cmts);
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="max-w-6xl mx-auto">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-4 gap-2">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <Skeleton className="aspect-video w-full rounded-xl" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!video) {
    return (
      <AppLayout>
        <div className="text-center py-20">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-4 gap-2">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
          <p className="text-muted-foreground text-lg">Video not found</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto">
        {/* Back button */}
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-4 gap-2 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main video */}
          <div className="lg:col-span-2 space-y-4">
            <div className="aspect-video bg-black rounded-xl overflow-hidden">
              {!videoError ? (
                <video
                  ref={videoRef}
                  src={video.media_url || ''}
                  className="w-full h-full object-contain"
                  controls
                  autoPlay
                  playsInline
                  crossOrigin="anonymous"
                  poster={video.thumbnail_url || undefined}
                  onError={() => setVideoError(true)}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-white">
                  <Play className="w-12 h-12 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Video cannot be played directly</p>
                  {video.media_url && (
                    <a
                      href={video.media_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium"
                    >
                      Open Video in New Tab
                    </a>
                  )}
                </div>
              )}
            </div>

            <h1 className="text-lg font-display font-bold text-foreground leading-snug">
              {video.caption || video.content || 'Untitled Video'}
            </h1>

            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <button onClick={() => navigate(`/user/${video.user_id}`)}>
                  <Avatar className="w-10 h-10 ring-2 ring-primary/20">
                    {video.profile?.avatar_url ? (
                      <img src={video.profile.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
                    ) : (
                      <AvatarFallback className="bg-secondary text-foreground text-sm font-bold">
                        {video.profile?.username?.[0]?.toUpperCase() || 'U'}
                      </AvatarFallback>
                    )}
                  </Avatar>
                </button>
                <div>
                  <button onClick={() => navigate(`/user/${video.user_id}`)} className="text-sm font-bold text-foreground hover:underline">
                    {video.profile?.username || 'Unknown'}
                  </button>
                </div>
                {user?.id !== video.user_id && (
                  <Button size="sm" variant={following ? 'secondary' : 'default'} onClick={handleFollow}
                    className={!following ? 'gradient-primary text-primary-foreground' : ''}>
                    {following ? 'Following' : 'Subscribe'}
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={handleLike} className="gap-1.5">
                  <Heart className={`w-4 h-4 ${liked ? 'fill-accent text-accent' : ''}`} />
                  {likeCount}
                </Button>
                <Button variant="secondary" size="sm" className="gap-1.5">
                  <Share2 className="w-4 h-4" /> Share
                </Button>
              </div>
            </div>

            {/* Description */}
            <div className="bg-secondary rounded-xl p-4">
              <div className="flex items-center gap-3 text-sm text-muted-foreground mb-2">
                <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {video.view_count} views</span>
                <span>{formatDistanceToNow(new Date(video.created_at), { addSuffix: true })}</span>
              </div>
              {video.content && (
                <div className={`text-sm text-foreground ${!descExpanded ? 'line-clamp-2' : ''}`}>{video.content}</div>
              )}
              {video.content && video.content.length > 100 && (
                <button onClick={() => setDescExpanded(!descExpanded)} className="text-sm text-primary font-medium mt-1 flex items-center gap-1">
                  {descExpanded ? <><ChevronUp className="w-4 h-4" /> Less</> : <><ChevronDown className="w-4 h-4" /> More</>}
                </button>
              )}
            </div>

            {/* Comments */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-foreground">{comments.length} Comments</h3>
              {user && (
                <form onSubmit={handleComment} className="flex gap-3">
                  <Avatar className="w-8 h-8 shrink-0">
                    <AvatarFallback className="bg-secondary text-foreground text-xs font-bold">U</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 flex gap-2">
                    <Input value={commentText} onChange={e => setCommentText(e.target.value)} placeholder="Add a comment..." className="bg-secondary border-border" />
                    <Button type="submit" size="sm" disabled={!commentText.trim()} className="gradient-primary text-primary-foreground">Post</Button>
                  </div>
                </form>
              )}
              <div className="space-y-3">
                {comments.map(c => (
                  <div key={c.id} className="flex gap-3">
                    <Avatar className="w-8 h-8 shrink-0">
                      <AvatarFallback className="bg-secondary text-foreground text-[10px] font-bold">
                        {c.profile?.username?.[0]?.toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm">
                        <span className="font-bold text-foreground mr-1.5">{c.profile?.username || 'User'}</span>
                        <span className="text-foreground/80">{c.content}</span>
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recommended sidebar */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-foreground">Recommended</h3>
            {recommended.map(v => (
              <Link key={v.id} to={`/video/${v.id}`} className="flex gap-3 group">
                <div className="relative w-40 aspect-video rounded-lg overflow-hidden bg-secondary shrink-0">
                  {v.thumbnail_url || v.media_url ? (
                    <img src={v.thumbnail_url || v.media_url!} alt="" className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><Play className="w-6 h-6 text-muted-foreground" /></div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                    {v.caption || 'Untitled'}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1">{v.profile?.username}</p>
                  <p className="text-xs text-muted-foreground">{v.view_count} views</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default VideoPlayer;
