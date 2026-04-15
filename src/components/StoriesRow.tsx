import React, { useEffect, useState, useRef } from 'react';
import { Plus, X, Eye, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { fetchActiveStories, markStoryViewed, getStoryViewers, deleteStory, type StoryGroup, type Story } from '@/lib/stories-api';
import { useToast } from '@/hooks/use-toast';
import StoryCreator from '@/components/StoryCreator';

const StoriesRow: React.FC = () => {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [groups, setGroups] = useState<StoryGroup[]>([]);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [activeGroupIdx, setActiveGroupIdx] = useState(0);
  const [activeStoryIdx, setActiveStoryIdx] = useState(0);
  const [creatorOpen, setCreatorOpen] = useState(false);

  const loadStories = async () => {
    const data = await fetchActiveStories(user?.id);
    setGroups(data);
  };

  useEffect(() => { loadStories(); }, [user]);

  const openStory = (groupIdx: number) => {
    setActiveGroupIdx(groupIdx);
    setActiveStoryIdx(0);
    setViewerOpen(true);
  };

  const hasMyStory = groups.some(g => g.user_id === user?.id);

  return (
    <>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide py-2 px-1 -mx-1">
        {/* Your Story */}
        <div className="flex flex-col items-center gap-1 min-w-[72px]">
          <button
            onClick={() => {
              if (hasMyStory) {
                const idx = groups.findIndex(g => g.user_id === user?.id);
                if (idx >= 0) openStory(idx);
              } else {
                setCreatorOpen(true);
              }
            }}
            className="relative"
          >
            <div className={`w-[66px] h-[66px] rounded-full ${hasMyStory ? 'bg-gradient-to-br from-primary via-accent to-primary p-[2.5px]' : 'bg-border p-[2.5px]'}`}>
              <div className="w-full h-full rounded-full bg-card p-[2px]">
                <Avatar className="w-full h-full">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
                  ) : (
                    <AvatarFallback className="bg-secondary text-foreground text-sm font-semibold">
                      {profile?.username?.[0]?.toUpperCase() || 'U'}
                    </AvatarFallback>
                  )}
                </Avatar>
              </div>
            </div>
            {!hasMyStory && (
              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-primary flex items-center justify-center border-2 border-card">
                <Plus className="w-3 h-3 text-primary-foreground" />
              </div>
            )}
          </button>
          <span className="text-[10px] text-muted-foreground truncate w-[66px] text-center">Your Story</span>
        </div>

        {/* Other stories */}
        {groups.filter(g => g.user_id !== user?.id).map((group) => {
          const realIdx = groups.indexOf(group);
          return (
            <button key={group.user_id} onClick={() => openStory(realIdx)} className="flex flex-col items-center gap-1 min-w-[72px]">
              <div className={`w-[66px] h-[66px] rounded-full p-[2.5px] ${group.hasUnviewed ? 'bg-gradient-to-br from-primary via-accent to-primary' : 'bg-border'}`}>
                <div className="w-full h-full rounded-full bg-card p-[2px]">
                  <Avatar className="w-full h-full">
                    {group.avatar_url ? (
                      <img src={group.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
                    ) : (
                      <AvatarFallback className="bg-secondary text-foreground text-sm font-semibold">
                        {group.username[0].toUpperCase()}
                      </AvatarFallback>
                    )}
                  </Avatar>
                </div>
              </div>
              <span className="text-[10px] text-foreground truncate w-[66px] text-center">{group.username}</span>
            </button>
          );
        })}
      </div>

      {/* Story Creator */}
      <StoryCreator open={creatorOpen} onClose={() => setCreatorOpen(false)} onCreated={loadStories} />

      {/* Story Viewer */}
      {viewerOpen && groups.length > 0 && (
        <StoryViewer
          groups={groups}
          activeGroupIdx={activeGroupIdx}
          activeStoryIdx={activeStoryIdx}
          setActiveGroupIdx={setActiveGroupIdx}
          setActiveStoryIdx={setActiveStoryIdx}
          onClose={() => { setViewerOpen(false); loadStories(); }}
          currentUserId={user?.id}
        />
      )}
    </>
  );
};

interface StoryViewerProps {
  groups: StoryGroup[];
  activeGroupIdx: number;
  activeStoryIdx: number;
  setActiveGroupIdx: (i: number) => void;
  setActiveStoryIdx: (i: number) => void;
  onClose: () => void;
  currentUserId?: string;
}

const StoryViewer: React.FC<StoryViewerProps> = ({
  groups, activeGroupIdx, activeStoryIdx, setActiveGroupIdx, setActiveStoryIdx, onClose, currentUserId
}) => {
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [progress, setProgress] = useState(0);
  const [viewers, setViewers] = useState<any[]>([]);
  const [showViewers, setShowViewers] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const group = groups[activeGroupIdx];
  const story = group?.stories[activeStoryIdx];

  useEffect(() => {
    if (!story || !currentUserId) return;
    markStoryViewed(story.id, currentUserId);
  }, [story?.id, currentUserId]);

  useEffect(() => {
    if (!story) return;
    setProgress(0);
    setShowViewers(false);

    if (story.media_type === 'video' && videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
      return;
    }

    const duration = 5000;
    const interval = 50;
    let elapsed = 0;
    timerRef.current = setInterval(() => {
      elapsed += interval;
      setProgress((elapsed / duration) * 100);
      if (elapsed >= duration) goNext();
    }, interval);

    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [activeGroupIdx, activeStoryIdx]);

  const goNext = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (activeStoryIdx < group.stories.length - 1) {
      setActiveStoryIdx(activeStoryIdx + 1);
    } else if (activeGroupIdx < groups.length - 1) {
      setActiveGroupIdx(activeGroupIdx + 1);
      setActiveStoryIdx(0);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (activeStoryIdx > 0) {
      setActiveStoryIdx(activeStoryIdx - 1);
    } else if (activeGroupIdx > 0) {
      setActiveGroupIdx(activeGroupIdx - 1);
      setActiveStoryIdx(groups[activeGroupIdx - 1].stories.length - 1);
    }
  };

  const handleTap = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x < rect.width / 3) goPrev();
    else goNext();
  };

  const handleVideoTimeUpdate = () => {
    if (!videoRef.current) return;
    const pct = (videoRef.current.currentTime / videoRef.current.duration) * 100;
    setProgress(pct);
  };

  const handleDeleteStory = async () => {
    if (!story) return;
    try {
      await deleteStory(story.id);
      toast({ title: 'Story deleted' });
      onClose();
    } catch { toast({ title: 'Error deleting story', variant: 'destructive' }); }
  };

  const loadViewers = async () => {
    if (!story) return;
    const data = await getStoryViewers(story.id);
    setViewers(data);
    setShowViewers(true);
  };

  if (!story) return null;
  const isOwner = currentUserId === group.user_id;

  return (
    <div className="fixed inset-0 z-[80] bg-black flex items-center justify-center">
      <div className="relative w-full h-full max-w-[420px] mx-auto" onClick={handleTap}>
        {/* Progress bars */}
        <div className="absolute top-3 left-3 right-3 z-50 flex gap-1">
          {group.stories.map((_, i) => (
            <div key={i} className="h-[3px] flex-1 rounded-full bg-white/30 overflow-hidden">
              <div className="h-full bg-white rounded-full transition-all duration-100" style={{ width: i < activeStoryIdx ? '100%' : i === activeStoryIdx ? `${progress}%` : '0%' }} />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute top-8 left-3 right-3 z-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Avatar className="w-8 h-8 ring-2 ring-white/40">
              {group.avatar_url ? (
                <img src={group.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
              ) : (
                <AvatarFallback className="bg-secondary text-foreground text-xs font-bold">{group.username[0].toUpperCase()}</AvatarFallback>
              )}
            </Avatar>
            <span className="text-white text-sm font-semibold drop-shadow">{group.username}</span>
            <span className="text-white/50 text-xs">{new Date(story.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          <div className="flex items-center gap-2">
            {isOwner && (
              <button onClick={(e) => { e.stopPropagation(); handleDeleteStory(); }} className="w-8 h-8 rounded-full bg-black/40 flex items-center justify-center">
                <Trash2 className="w-4 h-4 text-white" />
              </button>
            )}
            <button onClick={(e) => { e.stopPropagation(); onClose(); }} className="w-8 h-8 rounded-full bg-black/40 flex items-center justify-center">
              <X className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>

        {/* Media */}
        {story.media_type === 'video' ? (
          <video ref={videoRef} src={story.media_url} className="w-full h-full object-contain" playsInline muted autoPlay onTimeUpdate={handleVideoTimeUpdate} onEnded={goNext} />
        ) : (
          <img src={story.media_url} alt="" className="w-full h-full object-contain" />
        )}

        {story.caption && (
          <div className="absolute bottom-20 left-4 right-4 z-50">
            <p className="text-white text-sm drop-shadow-lg bg-black/30 rounded-lg px-3 py-2">{story.caption}</p>
          </div>
        )}

        {isOwner && (
          <button onClick={(e) => { e.stopPropagation(); loadViewers(); }} className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 px-4 py-2 rounded-full bg-black/40 backdrop-blur-sm">
            <Eye className="w-4 h-4 text-white" />
            <span className="text-white text-sm font-medium">Viewers</span>
          </button>
        )}

        {showViewers && (
          <div className="absolute bottom-0 left-0 right-0 z-[60] bg-card rounded-t-2xl max-h-[50vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-foreground font-semibold">Viewers ({viewers.length})</h3>
                <button onClick={() => setShowViewers(false)}><X className="w-5 h-5 text-muted-foreground" /></button>
              </div>
              {viewers.length === 0 ? (
                <p className="text-muted-foreground text-sm py-4 text-center">No viewers yet</p>
              ) : (
                <div className="space-y-3">
                  {viewers.map((v, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Avatar className="w-8 h-8">
                        {v.profile?.avatar_url ? (
                          <img src={v.profile.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
                        ) : (
                          <AvatarFallback className="bg-secondary text-foreground text-xs">{v.profile?.username?.[0]?.toUpperCase() || 'U'}</AvatarFallback>
                        )}
                      </Avatar>
                      <span className="text-foreground text-sm font-medium">{v.profile?.username || 'User'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="absolute top-0 left-0 right-0 h-28 bg-gradient-to-b from-black/60 to-transparent pointer-events-none" />
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
      </div>
    </div>
  );
};

export default StoriesRow;
