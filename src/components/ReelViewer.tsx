import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Share2, Bookmark, Volume2, VolumeX, Play, ArrowLeft, Music, UserPlus, UserCheck } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import { toggleLike, checkLiked, type Post } from '@/lib/api';
import { savePost, checkSaved, followUser, unfollowUser, checkFollowing } from '@/lib/social-api';
import { trackView } from '@/lib/view-tracking';
import { useToast } from '@/hooks/use-toast';

interface ReelViewerProps {
  reels: Post[];
  startIndex: number;
  onClose?: () => void;
}

const ReelViewer: React.FC<ReelViewerProps> = ({ reels, startIndex, onClose }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(startIndex);

  useEffect(() => {
    if (scrollRef.current && startIndex > 0) {
      const target = scrollRef.current.children[startIndex] as HTMLElement;
      target?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  useEffect(() => {
    if (!scrollRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-index'));
            if (!isNaN(idx)) setActiveIndex(idx);
          }
        });
      },
      { root: scrollRef.current, threshold: 0.6 }
    );
    Array.from(scrollRef.current.children).forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [reels]);

  return (
    <div className="relative w-full h-full bg-background">
      {onClose && (
        <button onClick={onClose} className="absolute top-4 left-4 z-50 w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
      )}

      <div
        ref={scrollRef}
        className="w-full h-full overflow-y-scroll snap-y snap-mandatory scrollbar-hide"
      >
        {reels.map((reel, i) => (
          <div
            key={reel.id}
            data-index={i}
            className="w-full snap-start snap-always flex items-center justify-center"
            style={{ height: '100%' }}
          >
            <SingleReel reel={reel} isActive={activeIndex === i} />
          </div>
        ))}
      </div>
    </div>
  );
};

const SingleReel: React.FC<{ reel: Post; isActive: boolean }> = ({ reel, isActive }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [following, setFollowing] = useState(false);
  const [likeCount, setLikeCount] = useState(reel.like_count);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const isOwnPost = user?.id === reel.user_id;

  useEffect(() => {
    if (user) {
      checkLiked(reel.id, user.id).then(setLiked);
      checkSaved(user.id, reel.id).then(setSaved);
      if (!isOwnPost) {
        checkFollowing(user.id, reel.user_id).then(setFollowing);
      }
    }
  }, [reel.id, reel.user_id, user, isOwnPost]);

  useEffect(() => {
    if (!videoRef.current) return;
    if (isActive) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
      setPaused(false);
      trackView('reel', reel.id, user?.id);
    } else {
      videoRef.current.pause();
    }
  }, [isActive]);

  const handleLike = async () => {
    if (!user) return;
    const result = await toggleLike(reel.id, user.id);
    setLiked(result);
    setLikeCount(prev => result ? prev + 1 : prev - 1);
  };

  const handleSave = async () => {
    if (!user) return;
    const result = await savePost(user.id, reel.id);
    setSaved(result);
    toast({ title: result ? 'Saved' : 'Unsaved' });
  };

  const handleFollow = async () => {
    if (!user) return;
    try {
      if (following) {
        await unfollowUser(user.id, reel.user_id);
        setFollowing(false);
      } else {
        await followUser(user.id, reel.user_id);
        setFollowing(true);
      }
    } catch {}
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) { videoRef.current.play(); setPaused(false); }
    else { videoRef.current.pause(); setPaused(true); }
  };

  const handleShare = useCallback(() => {
    if (navigator.share) {
      navigator.share({ title: reel.caption || 'Check this reel!', url: window.location.href }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast({ title: 'Link copied!' });
    }
  }, [reel.caption, toast]);

  return (
    <div className="relative w-full h-full flex items-center justify-center px-3 py-2">
      {/* Reel card with 9:16 aspect ratio, centered */}
      <div
        className="relative rounded-2xl overflow-hidden bg-black shadow-2xl"
        style={{
          aspectRatio: '9/16',
          maxHeight: '100%',
          maxWidth: '100%',
          width: 'auto',
          height: '100%',
        }}
      >
        <video
          ref={videoRef}
          src={reel.media_url || ''}
          className="w-full h-full object-cover"
          loop
          muted={muted}
          playsInline
          poster={reel.thumbnail_url || undefined}
          onClick={togglePlay}
        />

        {/* Pause overlay */}
        {paused && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
              <Play className="w-8 h-8 text-white ml-1" />
            </div>
          </div>
        )}

        {/* Right-side action buttons */}
        <div className="absolute right-2 bottom-24 flex flex-col items-center gap-4 z-30">
          <button onClick={handleLike} className="flex flex-col items-center gap-0.5">
            <div className="w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center active:scale-90 transition-transform">
              <Heart className={`w-5 h-5 ${liked ? 'fill-red-500 text-red-500' : 'text-white'}`} />
            </div>
            <span className="text-white text-[10px] font-semibold drop-shadow">{likeCount}</span>
          </button>

          <button className="flex flex-col items-center gap-0.5">
            <div className="w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
              <MessageCircle className="w-5 h-5 text-white" />
            </div>
            <span className="text-white text-[10px] font-semibold drop-shadow">{reel.comment_count}</span>
          </button>

          <button onClick={handleShare}>
            <div className="w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center active:scale-90 transition-transform">
              <Share2 className="w-5 h-5 text-white" />
            </div>
          </button>

          <button onClick={handleSave}>
            <div className="w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center active:scale-90 transition-transform">
              <Bookmark className={`w-5 h-5 ${saved ? 'fill-white text-white' : 'text-white'}`} />
            </div>
          </button>

          <button onClick={() => setMuted(!muted)}>
            <div className="w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
              {muted ? <VolumeX className="w-4 h-4 text-white" /> : <Volume2 className="w-4 h-4 text-white" />}
            </div>
          </button>
        </div>

        {/* Bottom gradient */}
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none" />

        {/* Bottom info */}
        <div className="absolute bottom-4 left-3 right-14 z-30">
          <div className="flex items-center gap-2 mb-1.5">
            <button onClick={() => navigate(`/user/${reel.user_id}`)}>
              <Avatar className="w-8 h-8 ring-2 ring-white/50">
                {reel.profile?.avatar_url ? (
                  <img src={reel.profile.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
                ) : (
                  <AvatarFallback className="bg-muted text-foreground text-[10px] font-bold">
                    {reel.profile?.username?.[0]?.toUpperCase() || 'U'}
                  </AvatarFallback>
                )}
              </Avatar>
            </button>
            <button onClick={() => navigate(`/user/${reel.user_id}`)} className="text-white text-xs font-bold drop-shadow hover:underline">
              {reel.profile?.username || 'User'}
            </button>
            {!isOwnPost && user && (
              <button
                onClick={handleFollow}
                className={`flex items-center gap-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  following ? 'bg-white/20 text-white/70' : 'bg-white/20 text-white'
                }`}
              >
                {following ? <><UserCheck className="w-3 h-3" /> Following</> : <><UserPlus className="w-3 h-3" /> Follow</>}
              </button>
            )}
          </div>

          {reel.caption && (
            <p className="text-white/90 text-xs leading-snug line-clamp-2 drop-shadow mb-1">{reel.caption}</p>
          )}

          {reel.tags?.length ? (
            <div className="flex flex-wrap gap-1 mb-1">
              {reel.tags.map(tag => (
                <span key={tag} className="text-primary text-[10px] font-semibold drop-shadow">#{tag}</span>
              ))}
            </div>
          ) : null}

          <div className="flex items-center gap-1">
            <Music className="w-3 h-3 text-white/60" />
            <span className="text-white/60 text-[10px] truncate">Original audio</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReelViewer;
