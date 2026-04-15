import React, { useState, useMemo } from 'react';
import { Film, Eye, Newspaper, Search, Trash2, Play, Image, X, Heart, MessageSquare } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import ReelViewer from '@/components/ReelViewer';
import ReelThumbnail from '@/components/ReelThumbnail';
import { type Post } from '@/lib/api';

interface HistoryItem {
  id: string;
  content_type: string;
  content_id: string;
  created_at: string;
  watch_progress?: number;
}

interface HistoryTabProps {
  history: HistoryItem[];
  onClear: (type?: string) => Promise<void>;
  allPosts?: Post[];
  fetchedPosts?: Map<string, Post>;
}

const typeIcons: Record<string, { icon: typeof Eye; label: string }> = {
  post: { icon: Image, label: 'Post' },
  reel: { icon: Film, label: 'Reel' },
  video: { icon: Play, label: 'Video' },
  news: { icon: Newspaper, label: 'News' },
};

const HistoryTab: React.FC<HistoryTabProps> = ({ history, onClear, allPosts = [], fetchedPosts }) => {
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [search, setSearch] = useState('');
  const [viewerReel, setViewerReel] = useState<Post | null>(null);
  const [viewerPost, setViewerPost] = useState<Post | null>(null);
  const [viewerVideo, setViewerVideo] = useState<Post | null>(null);
  const [clearing, setClearing] = useState(false);

  const postMap = useMemo(() => {
    const map = new Map<string, Post>();
    allPosts.forEach(p => map.set(p.id, p));
    if (fetchedPosts) fetchedPosts.forEach((v, k) => map.set(k, v));
    return map;
  }, [allPosts, fetchedPosts]);

  const filtered = useMemo(() => {
    let items = history.filter(h => postMap.has(h.content_id));
    if (typeFilter !== 'all') items = items.filter(h => h.content_type === typeFilter);
    if (search) items = items.filter(h => {
      const post = postMap.get(h.content_id);
      return h.content_type.includes(search.toLowerCase()) ||
        post?.caption?.toLowerCase().includes(search.toLowerCase()) ||
        post?.tags?.some(t => t.toLowerCase().includes(search.toLowerCase()));
    });
    items = [...items].sort((a, b) => {
      const da = new Date(a.created_at).getTime();
      const db = new Date(b.created_at).getTime();
      return sortOrder === 'newest' ? db - da : da - db;
    });
    return items;
  }, [history, typeFilter, sortOrder, search, postMap]);

  const handleClick = (item: HistoryItem) => {
    const post = postMap.get(item.content_id);
    if (!post) return;
    switch (item.content_type) {
      case 'reel': setViewerReel(post); break;
      case 'video': setViewerVideo(post); break;
      default: setViewerPost(post); break;
    }
  };

  const handleClear = async () => {
    setClearing(true);
    await onClear(typeFilter === 'all' ? undefined : typeFilter);
    setClearing(false);
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input placeholder="Search history..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-sm bg-secondary border-border" />
        </div>
        <Select value={sortOrder} onValueChange={(v) => setSortOrder(v as 'newest' | 'oldest')}>
          <SelectTrigger className="w-[120px] h-9 text-xs bg-secondary border-border"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest</SelectItem>
            <SelectItem value="oldest">Oldest</SelectItem>
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[100px] h-9 text-xs bg-secondary border-border"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="post">Posts</SelectItem>
            <SelectItem value="reel">Reels</SelectItem>
            <SelectItem value="video">Videos</SelectItem>
            <SelectItem value="news">News</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length > 0 && (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClear}
            disabled={clearing}
            className="text-destructive hover:text-destructive gap-1.5 text-xs"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {clearing ? 'Clearing...' : `Clear ${typeFilter === 'all' ? 'all' : typeFilter}`}
          </Button>
        </div>
      )}

      {/* Grid */}
      {filtered.length === 0 ? (
        <p className="text-center text-muted-foreground py-10">No history</p>
      ) : (
        <div className="grid grid-cols-3 gap-1.5">
          {filtered.map(item => {
            const cfg = typeIcons[item.content_type] || typeIcons.post;
            const Icon = cfg.icon;
            const post = postMap.get(item.content_id);
            const isReel = item.content_type === 'reel';
            const isVideo = item.content_type === 'video';

            if (isReel && post) {
              return (
                <ReelThumbnail
                  key={item.id}
                  thumbnailUrl={post.thumbnail_url}
                  mediaUrl={post.media_url}
                  viewCount={post.view_count}
                  likeCount={post.like_count}
                  compact
                  onClick={() => handleClick(item)}
                />
              );
            }

            const thumb = post?.thumbnail_url || post?.media_url;

            return (
              <button key={item.id} onClick={() => handleClick(item)} className="aspect-square bg-secondary rounded-xl overflow-hidden relative group cursor-pointer">
                {thumb ? (
                  <img
                    src={thumb}
                    alt=""
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-secondary">
                    <Icon className="w-6 h-6 text-muted-foreground" />
                    {post?.caption && <p className="text-[9px] text-muted-foreground text-center px-2 line-clamp-2">{post.caption}</p>}
                  </div>
                )}

                {/* Type badge */}
                <div className="absolute top-1 right-1 w-5 h-5 rounded-md bg-background/60 backdrop-blur-sm flex items-center justify-center">
                  <Icon className="w-3 h-3 text-foreground" />
                </div>

                {/* Watch progress */}
                {isVideo && (item.watch_progress ?? 0) > 0 && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-muted-foreground/20">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min((item.watch_progress ?? 0) * 100, 100)}%` }} />
                  </div>
                )}

                {/* Hover stats */}
                <div className="absolute inset-0 bg-background/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-foreground text-xs font-semibold">
                  {post && (
                    <>
                      <span className="flex items-center gap-0.5"><Heart className="w-3 h-3" /> {post.like_count}</span>
                      <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" /> {post.view_count}</span>
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Reel Viewer */}
      {viewerReel && (
        <div className="fixed inset-0 z-[100] bg-background">
          <ReelViewer reels={[viewerReel]} startIndex={0} onClose={() => setViewerReel(null)} />
        </div>
      )}

      {/* Post/News Viewer */}
      {viewerPost && (
        <div className="fixed inset-0 z-[100] bg-background/95 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setViewerPost(null)}>
          <div className="relative bg-card rounded-2xl max-w-lg w-full max-h-[80vh] overflow-y-auto border border-border" onClick={e => e.stopPropagation()}>
            <button onClick={() => setViewerPost(null)} className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
              <X className="w-4 h-4 text-foreground" />
            </button>
            {viewerPost.media_url && (
              <img src={viewerPost.media_url} alt="" className="w-full rounded-t-2xl object-cover max-h-[400px]" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            )}
            <div className="p-4 space-y-2">
              <div className="flex items-center gap-2">
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="bg-secondary text-foreground text-xs font-bold">
                    {viewerPost.profile?.username?.[0]?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm font-bold text-foreground">{viewerPost.profile?.username}</span>
              </div>
              {viewerPost.caption && <p className="text-sm text-foreground">{viewerPost.caption}</p>}
              {viewerPost.content && <p className="text-sm text-muted-foreground">{viewerPost.content}</p>}
            </div>
          </div>
        </div>
      )}

      {/* Video Viewer */}
      {viewerVideo && (
        <div className="fixed inset-0 z-[100] bg-background/95 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setViewerVideo(null)}>
          <div className="relative bg-card rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-border" onClick={e => e.stopPropagation()}>
            <button onClick={() => setViewerVideo(null)} className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
              <X className="w-4 h-4 text-foreground" />
            </button>
            {viewerVideo.media_url && (
              <video src={viewerVideo.media_url} controls autoPlay playsInline className="w-full rounded-t-2xl aspect-video object-contain bg-secondary" />
            )}
            <div className="p-4 space-y-2">
              <h3 className="text-base font-bold text-foreground">{viewerVideo.caption || 'Untitled Video'}</h3>
              <p className="text-xs text-muted-foreground">{viewerVideo.view_count} views</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryTab;
