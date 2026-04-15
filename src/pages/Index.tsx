import React, { useEffect, useState, useCallback, useRef } from 'react';
import { fetchPosts, type Post } from '@/lib/api';
import { fetchRankedFeed } from '@/lib/feed-algorithm';
import { useAuth } from '@/contexts/AuthContext';
import PostCard from '@/components/PostCard';
import AppLayout from '@/components/AppLayout';
import StoriesRow from '@/components/StoriesRow';
import ReelViewer from '@/components/ReelViewer';
import { Loader2, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const Feed = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
const [filter, setFilter] = useState<string>('all');
  const [reelViewerOpen, setReelViewerOpen] = useState(false);
  const [reelPosts, setReelPosts] = useState<Post[]>([]);
  const [reelStartIndex, setReelStartIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const [pullY, setPullY] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const startYRef = useRef(0);
  const pullingRef = useRef(false);

  const loadPosts = useCallback(async () => {
    try {
      setLoading(true);
      if (user) {
        const data = await fetchRankedFeed(user.id, filter === 'all' ? undefined : filter);
        setPosts(data);
      } else {
        const data = await fetchPosts(filter === 'all' ? undefined : filter);
        setPosts(data);
      }
    } catch (err) {
      console.error('Failed to load posts:', err);
    } finally {
      setLoading(false);
    }
  }, [filter, user]);

  const handleRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      if (user) {
        const data = await fetchRankedFeed(user.id, filter === 'all' ? undefined : filter)
        setPosts(data);
      } else {
        const data = await fetchPosts(filter === 'all' ? undefined : filter)
        setPosts(data);
      }
    } catch (err) {
      console.error('Failed to refresh:', err);
    } finally {
      setRefreshing(false);
    }
  }, [filter, user]);

  useEffect(() => { loadPosts(); }, [loadPosts]);

  useEffect(() => {
    const channel = supabase
      .channel('feed-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, () => {
        loadPosts();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [loadPosts]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const el = containerRef.current;
    if (!el) return;
    const scrollEl = el.closest('[class*="overflow"]') || el;
    const scrollTop = (scrollEl as HTMLElement).scrollTop ?? 0;
    if (scrollTop <= 5) {
      startYRef.current = e.touches[0].clientY;
      pullingRef.current = true;
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!pullingRef.current) return;
    const diff = e.touches[0].clientY - startYRef.current;
    if (diff > 0) {
      setPullY(Math.min(diff * 0.5, 80));
      setIsPulling(true);
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (pullY > 60) handleRefresh();
    setPullY(0);
    setIsPulling(false);
    pullingRef.current = false;
  }, [pullY, handleRefresh]);

  const handleOpenReel = useCallback((post: Post) => {
    const allReels = posts.filter(p => p.post_type === 'reel');
    const idx = allReels.findIndex(r => r.id === post.id);
    setReelPosts(allReels);
    setReelStartIndex(idx >= 0 ? idx : 0);
    setReelViewerOpen(true);
  }, [posts]);

  const filters = [
  { label: 'All', value: 'all' },
  { label: 'Reels', value: 'reel' },
  { label: 'Videos', value: 'video' },
  { label: 'Memes', value: 'meme' },
];

  return (
    <AppLayout>
      <div
        ref={containerRef}
        className="max-w-2xl mx-auto space-y-4"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Pull to refresh */}
        <div
          className="flex justify-center overflow-hidden transition-all duration-200"
          style={{ height: isPulling || refreshing ? `${Math.max(pullY, refreshing ? 48 : 0)}px` : '0px' }}
        >
          <div className="flex items-center justify-center py-2">
            <Loader2
              className={`w-6 h-6 text-primary transition-transform ${refreshing ? 'animate-spin' : ''}`}
              style={{ transform: !refreshing ? `rotate(${pullY * 3}deg)` : undefined }}
            />
          </div>
        </div>

        <StoriesRow />

        {/* 🔥 UPDATED FILTER TABS */}
        <div className="flex items-center gap-2">
          {filters.map(f => (
            <button
              key={f.label}
              onClick={() => setFilter(f.value)}
              className={`flex-1 py-1.5 text-xs font-semibold text-center rounded-full transition-all duration-300 ease-out ${
                filter === f.value
                  ? 'bg-white/10 backdrop-blur-md border border-white/20 text-white scale-105 shadow-lg'
                  : 'text-muted-foreground hover:text-white hover:bg-white/5'
              }`}
            >
              {f.label}
            </button>
          ))}

          {/* Refresh button */}
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="w-8 h-8 shrink-0 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-all duration-200 hover:bg-secondary/80 active:scale-90"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Posts */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground text-lg">No posts yet. Be the first to share!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map(post => (
              <PostCard key={post.id} post={post} onDelete={loadPosts} onOpenReel={handleOpenReel} />
            ))}
          </div>
        )}
      </div>

      {/* Reel Viewer */}
      {reelViewerOpen && reelPosts.length > 0 && (
        <ReelViewer
          reels={reelPosts}
          startIndex={reelStartIndex}
          onClose={() => setReelViewerOpen(false)}
        />
      )}
    </AppLayout>
  );
};

export default Feed;