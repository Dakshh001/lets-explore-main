import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { fetchRankedReels } from '@/lib/feed-algorithm';
import { fetchPosts, type Post } from '@/lib/api';
import AppLayout from '@/components/AppLayout';
import ReelViewer from '@/components/ReelViewer';
import { Loader2, Film, RefreshCw } from 'lucide-react';

const Reels = () => {
  const { user } = useAuth();
  const [reels, setReels] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [startIdx, setStartIdx] = useState(0);
  const [searchParams] = useSearchParams();
  const [pullY, setPullY] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const startYRef = useRef(0);
  const pullingRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const keyRef = useRef(0);

  const loadReels = useCallback(async () => {
    try {
      let data: Post[];
      if (user) {
        data = await fetchRankedReels(user.id, 100);
      } else {
        data = await fetchPosts('reel', 100);
      }
      // Filter out system placeholder posts
      const userReels = data.filter(r => r.user_id !== '00000000-0000-0000-0000-000000000000');
      setReels(userReels);
      setStartIdx(0);
      keyRef.current += 1;

      const reelId = searchParams.get('id');
      if (reelId) {
        const idx = userReels.findIndex(r => r.id === reelId);
        if (idx >= 0) setStartIdx(idx);
      }
    } catch (err) {
      console.error('Failed to load reels:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [searchParams, user]);

  useEffect(() => { loadReels(); }, [loadReels]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadReels();
  }, [loadReels]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const scrollEl = containerRef.current?.querySelector('[data-reel-scroll]');
    const scrollTop = scrollEl ? (scrollEl as HTMLElement).scrollTop : 0;
    if (scrollTop <= 5) {
      startYRef.current = e.touches[0].clientY;
      pullingRef.current = true;
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!pullingRef.current) return;
    const diff = e.touches[0].clientY - startYRef.current;
    if (diff > 0) {
      setPullY(Math.min(diff * 0.4, 80));
      setIsPulling(true);
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (pullY > 50) handleRefresh();
    setPullY(0);
    setIsPulling(false);
    pullingRef.current = false;
  }, [pullY, handleRefresh]);

  if (loading) {
    return (
      <AppLayout hideHeader>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (reels.length === 0) {
    return (
      <AppLayout hideHeader>
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Film className="w-12 h-12 text-muted-foreground" />
          <p className="text-muted-foreground text-lg">No reels yet. Upload one!</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout hideHeader>
      <div
        ref={containerRef}
        className="-mx-4 -mt-4 relative"
        style={{ height: 'calc(100dvh - 60px)' }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="absolute top-0 left-0 right-0 z-50 flex justify-center pointer-events-none transition-all duration-200"
          style={{ height: isPulling || refreshing ? `${Math.max(pullY, refreshing ? 40 : 0)}px` : '0px', opacity: isPulling || refreshing ? 1 : 0 }}
        >
          <div className="flex items-center gap-2 py-2">
            <RefreshCw className={`w-4 h-4 text-white ${refreshing ? 'animate-spin' : ''}`} style={{ transform: !refreshing ? `rotate(${pullY * 4}deg)` : undefined }} />
            <span className="text-white text-xs font-medium">{refreshing ? 'Refreshing...' : pullY > 50 ? 'Release to refresh' : 'Pull down to refresh'}</span>
          </div>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="fixed top-3 right-3 z-[60] w-9 h-9 rounded-full bg-background/40 backdrop-blur-sm flex items-center justify-center text-foreground hover:bg-background/60 transition-colors"
          aria-label="Refresh reels"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
        </button>
        <ReelViewer key={keyRef.current} reels={reels} startIndex={startIdx} />
      </div>
    </AppLayout>
  );
};

export default Reels;
