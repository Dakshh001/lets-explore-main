import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Share2, Trash2, MoreHorizontal, Bookmark, Eye, Play, UserPlus, UserCheck, Volume2, VolumeX, EyeOff, Ban, Flag } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { toggleLike, checkLiked, fetchComments, addComment, deletePost, type Post, type Comment } from '@/lib/api';
import { savePost, checkSaved, followUser, unfollowUser, checkFollowing, hidePost, hideUser } from '@/lib/social-api';
import { trackView } from '@/lib/view-tracking';
import { useToast } from '@/hooks/use-toast';
import PromotionActions from './PromotionActions';
import { formatDistanceToNow } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

/** Inline video preview: auto-plays on hover/touch, click opens full viewer */
const ReelVideoPreview: React.FC<{
  src: string;
  thumbnail: string | null;
  caption: string | null;
  isReel: boolean;
  onClick: () => void;
}> = ({ src, thumbnail, caption, isReel, onClick }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);

  const startPlay = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
      setPlaying(true);
    }
  }, []);

  const stopPlay = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
      setPlaying(false);
    }
  }, []);

  return (
    <div
      className="relative w-full bg-secondary cursor-pointer group overflow-hidden"
      style={{ maxHeight: '280px' }}
      onMouseEnter={startPlay}
      onMouseLeave={stopPlay}
      onTouchStart={startPlay}
    >
      {/* Video element — always rendered for hover play */}
      <video
        ref={videoRef}
        src={src}
        className={`w-full h-auto object-cover transition-opacity duration-300 ${playing ? 'opacity-100' : 'opacity-0 absolute inset-0'}`}
        style={{ maxHeight: '280px' }}
        muted={muted}
        playsInline
        loop
        preload="metadata"
        onClick={onClick}
      />
      {/* Thumbnail / poster — shown when not playing */}
      {!playing && (
        <div className="w-full" onClick={onClick}>
          {thumbnail ? (
            <img src={thumbnail} alt={caption || ''} className="w-full h-auto object-cover" style={{ maxHeight: '280px' }} loading="lazy" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          ) : (
            <video src={src} className="w-full h-auto object-cover" style={{ maxHeight: '280px' }} muted playsInline preload="metadata" />
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
            <div className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center">
              <Play className="w-5 h-5 text-white ml-0.5" />
            </div>
          </div>
        </div>
      )}
      {/* Mute toggle when playing */}
      {playing && (
        <button
          onClick={(e) => { e.stopPropagation(); setMuted(m => !m); }}
          className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-black/60 flex items-center justify-center text-white z-10"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      )}
      {/* Badge */}
      {!isReel && (
        <div className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[10px] font-semibold">Video</div>
      )}
    </div>
  );
};

interface PostCardProps {
  post: Post;
  onDelete?: () => void;
  onOpenReel?: (post: Post) => void;
}

const PostCard: React.FC<PostCardProps> = ({ post, onDelete, onOpenReel }) => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [following, setFollowing] = useState(false);
  const [likeCount, setLikeCount] = useState(post.like_count);
  const [viewCount, setViewCount] = useState(post.view_count);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const isOwnPost = user?.id === post.user_id;

  useEffect(() => {
    if (user) {
      checkLiked(post.id, user.id).then(setLiked);
      checkSaved(user.id, post.id).then(setSaved);
      if (!isOwnPost) {
        checkFollowing(user.id, post.user_id).then(setFollowing);
      }
    }
  }, [post.id, post.user_id, user, isOwnPost]);

  useEffect(() => {
    if (!cardRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          trackView('post', post.id, user?.id);
          setViewCount(v => v + 1);
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, [post.id, user?.id]);

  const handleLike = async () => {
    if (!user) return toast({ title: 'Please sign in', variant: 'destructive' });
    const result = await toggleLike(post.id, user.id, post.user_id);
    setLiked(result);
    setLikeCount(prev => result ? prev + 1 : prev - 1);
  };

  const handleSave = async () => {
    if (!user) return toast({ title: 'Please sign in', variant: 'destructive' });
    const result = await savePost(user.id, post.id);
    setSaved(result);
    toast({ title: result ? 'Saved' : 'Unsaved' });
  };

  const handleFollow = async () => {
    if (!user) return toast({ title: 'Please sign in', variant: 'destructive' });
    try {
      if (following) {
        await unfollowUser(user.id, post.user_id);
        setFollowing(false);
        toast({ title: 'Unfollowed' });
      } else {
        await followUser(user.id, post.user_id);
        setFollowing(true);
        toast({ title: 'Following!' });
      }
    } catch {
      toast({ title: 'Error', variant: 'destructive' });
    }
  };

  const handleToggleComments = async () => {
    if (!showComments) {
      setLoadingComments(true);
      const data = await fetchComments(post.id);
      setComments(data);
      setLoadingComments(false);
    }
    setShowComments(!showComments);
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !commentText.trim()) return;
    await addComment(post.id, user.id, commentText.trim());
    setCommentText('');
    const data = await fetchComments(post.id);
    setComments(data);
  };

  const handleDelete = async () => {
    await deletePost(post.id);
    toast({ title: 'Post deleted' });
    onDelete?.();
  };

  const handleNotInterested = async () => {
    if (!user) return toast({ title: 'Please sign in', variant: 'destructive' });
    await hidePost(user.id, post.id);
    toast({ title: 'Got it! We\'ll show less like this.' });
    onDelete?.(); // triggers feed refresh
  };

  const handleHideUser = async () => {
    if (!user) return toast({ title: 'Please sign in', variant: 'destructive' });
    await hideUser(user.id, post.user_id);
    toast({ title: `You won't see posts from this account anymore.` });
    onDelete?.(); // triggers feed refresh
  };

  const handleReport = async () => {
    if (!user) return toast({ title: 'Please sign in', variant: 'destructive' });
    const { error } = await (await import('@/integrations/supabase/client')).supabase
      .from('reports')
      .insert({ reporter_id: user.id, post_id: post.id, reason: 'Reported via post menu' });
    if (error) {
      toast({ title: 'Already reported or error', variant: 'destructive' });
    } else {
      toast({ title: 'Report submitted. Thank you.' });
    }
  };

  const canDelete = user?.id === post.user_id || isAdmin;
  const isReel = post.post_type === 'reel';
  const isVideo = post.post_type === 'video';

  return (
    <div ref={cardRef} className="bg-card rounded-xl border border-border/60 overflow-hidden shadow-card animate-fade-in hover:shadow-elevated transition-shadow duration-300">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5">
        <div className="flex items-center gap-2.5">
          <button onClick={() => navigate(`/user/${post.user_id}`)}>
            <Avatar className="w-8 h-8 ring-2 ring-primary/20">
              {post.profile?.avatar_url ? (
                <img src={post.profile.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
              ) : (
                <AvatarFallback className="bg-secondary text-foreground text-[10px] font-bold">
                  {post.profile?.username?.[0]?.toUpperCase() || 'U'}
                </AvatarFallback>
              )}
            </Avatar>
          </button>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <button onClick={() => navigate(`/user/${post.user_id}`)} className="text-sm font-bold text-foreground hover:underline">
                {post.profile?.username || 'Unknown'}
              </button>
              {!isOwnPost && user && (
                <button
                  onClick={handleFollow}
                  className={`flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full transition-colors ${
                    following
                      ? 'bg-secondary text-muted-foreground'
                      : 'bg-primary/10 text-primary hover:bg-primary/20'
                  }`}
                >
                  {following ? (
                    <><UserCheck className="w-3 h-3" /> Following</>
                  ) : (
                    <><UserPlus className="w-3 h-3" /> Follow</>
                  )}
                </button>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {(post as any).is_promotion && (
            <span className="text-[9px] px-1.5 py-0.5 rounded-full font-semibold bg-primary/10 text-primary uppercase tracking-wide">
              Sponsored
            </span>
          )}
          <span className="text-[9px] px-1.5 py-0.5 rounded-full font-semibold bg-secondary text-muted-foreground uppercase tracking-wide">
            {post.post_type}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {!isOwnPost && user && (
                <>
                  <DropdownMenuItem onClick={handleNotInterested}>
                    <EyeOff className="w-4 h-4 mr-2" /> Not Interested
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleHideUser}>
                    <Ban className="w-4 h-4 mr-2" /> Don't show from this account
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleReport} className="text-destructive">
                    <Flag className="w-4 h-4 mr-2" /> Report
                  </DropdownMenuItem>
                </>
              )}
              {canDelete && (
                <DropdownMenuItem onClick={handleDelete} className="text-destructive">
                  <Trash2 className="w-4 h-4 mr-2" /> Delete
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Media — compact with hover-to-play for reels/videos */}
      {post.media_url && (isReel || isVideo) ? (
        <ReelVideoPreview
          src={post.media_url}
          thumbnail={post.thumbnail_url}
          caption={post.caption}
          isReel={isReel}
          onClick={() => isReel ? navigate(`/reels?id=${post.id}`) : navigate(`/video/${post.id}`)}
        />
      ) : post.media_url ? (
        <div className="relative bg-secondary overflow-hidden" style={{ maxHeight: '280px' }}>
          <img
            src={post.media_url}
            alt={post.caption || 'Post'}
            className="w-full h-auto object-cover"
            style={{ maxHeight: '280px' }}
            loading="lazy"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        </div>
      ) : null}

      {/* Actions */}
      <div className="flex items-center justify-between px-3 pt-2.5 pb-1">
        <div className="flex items-center gap-3.5">
          <button onClick={handleLike} className="group">
            <Heart className={`w-5 h-5 transition-all ${liked ? 'fill-red-500 text-red-500 scale-110' : 'text-foreground group-hover:text-red-500'}`} />
          </button>
          <button onClick={handleToggleComments} className="group">
            <MessageCircle className="w-5 h-5 text-foreground group-hover:text-primary transition-colors" />
          </button>
          <button onClick={() => {
            if (navigator.share) {
              navigator.share({ title: post.caption || 'Check this out', url: `${window.location.origin}/` });
            } else {
              navigator.clipboard.writeText(`${window.location.origin}/`);
              toast({ title: 'Link copied!' });
            }
          }} className="group">
            <Share2 className="w-5 h-5 text-foreground group-hover:text-primary transition-colors" />
          </button>
        </div>
        <button onClick={handleSave} className="group">
          <Bookmark className={`w-5 h-5 transition-all ${saved ? 'fill-foreground text-foreground' : 'text-foreground group-hover:text-primary'}`} />
        </button>
      </div>

      {/* Likes & Views */}
      <div className="px-3 py-0.5">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-bold text-foreground">{likeCount} likes</span>
          {(isReel || viewCount > 0) && (
            <span className="text-muted-foreground flex items-center gap-1">
              <Eye className="w-3 h-3" /> {viewCount}
            </span>
          )}
        </div>
      </div>

      {/* Caption */}
      {post.caption && (
        <div className="px-3 pb-0.5">
          <p className="text-xs">
            <span className="font-bold text-foreground mr-1">{post.profile?.username}</span>
            <span className="text-foreground/90">{post.caption}</span>
          </p>
        </div>
      )}

      {/* Content */}
      {post.content && (
        <div className="px-3 pb-1.5">
          <p className="text-xs text-muted-foreground whitespace-pre-wrap line-clamp-3">{post.content}</p>
        </div>
      )}

      {/* Tags */}
      {post.tags && post.tags.length > 0 && (
        <div className="px-3 pb-1.5 flex flex-wrap gap-1">
          {post.tags.map(tag => (
            <span key={tag} className="text-xs text-primary font-medium cursor-pointer hover:underline">#{tag}</span>
          ))}
        </div>
      )}

      {/* Promotion Action Buttons */}
      {(post as any).is_promotion && (post as any).promotion_actions?.length > 0 && (
        <PromotionActions
          actions={(post as any).promotion_actions}
          whatsapp={(post as any).promotion_whatsapp}
          phone={(post as any).promotion_phone}
          website={(post as any).promotion_website}
          userId={post.user_id}
        />
      )}

      {/* Comment count */}
      {post.comment_count > 0 && !showComments && (
        <button onClick={handleToggleComments} className="px-3 pb-2 text-xs text-muted-foreground hover:text-foreground transition-colors">
          View all {post.comment_count} comments
        </button>
      )}

      {/* Comments */}
      {showComments && (
        <div className="border-t border-border px-3 py-2.5 space-y-2.5">
          {loadingComments ? (
            <div className="space-y-2">
              {[1,2].map(i => <div key={i} className="h-6 bg-muted rounded animate-pulse" />)}
            </div>
          ) : (
            comments.map(c => (
              <div key={c.id} className="flex gap-2">
                <Avatar className="w-6 h-6 mt-0.5">
                  <AvatarFallback className="bg-secondary text-foreground text-[9px] font-bold">
                    {c.profile?.username?.[0]?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="text-xs">
                    <span className="font-bold text-foreground mr-1">{c.profile?.username || 'User'}</span>
                    <span className="text-foreground/80">{c.content}</span>
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                  </p>
                </div>
              </div>
            ))
          )}
          {user && (
            <form onSubmit={handleAddComment} className="flex gap-2 pt-1">
              <Input
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                className="text-xs border-0 bg-transparent px-0 focus-visible:ring-0 placeholder:text-muted-foreground h-8"
              />
              <Button type="submit" variant="ghost" size="sm" disabled={!commentText.trim()} className="text-primary font-bold hover:text-primary/80 text-xs h-8">
                Post
              </Button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

export default PostCard;
