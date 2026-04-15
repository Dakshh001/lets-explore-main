import { supabase } from '@/integrations/supabase/client';
import type { Post, PostProfile } from './api';

/**
 * Content Ranking Algorithm
 * 
 * Scores each post based on:
 * - Engagement rate (likes + comments relative to views)
 * - View velocity (views per hour since creation)
 * - Recency decay (newer content boosted)
 * - Save signals (saves indicate high value)
 * - Follow generation (posts from followed users or boosted posts)
 * - Skip penalty (low watch progress = skip)
 * - Full watch bonus (high watch progress = quality)
 */

interface ScoredPost extends Post {
  score: number;
}

const HOUR_MS = 3600000;
const DAY_MS = 86400000;

function computeScore(post: Post, saves: number, avgWatchProgress: number, followsGenerated: number): number {
  const ageHours = Math.max(1, (Date.now() - new Date(post.created_at).getTime()) / HOUR_MS);
  const ageDays = ageHours / 24;

  // Engagement rate: likes + comments per view (0-1 scale, capped)
  const views = Math.max(post.view_count, 1);
  const engagementRate = Math.min((post.like_count + post.comment_count) / views, 1);

  // View velocity: views per hour, normalized
  const viewVelocity = Math.min(views / ageHours, 100) / 100;

  // Recency: exponential decay — half-life of 24 hours
  const recencyBoost = Math.pow(0.5, ageDays / 1);

  // Save ratio
  const saveRatio = Math.min(saves / views, 0.5) * 2;

  // Watch progress bonus: >0.7 is "full watch", <0.2 is "skip"
  let watchBonus = 0;
  if (avgWatchProgress > 0.7) watchBonus = 0.3;
  else if (avgWatchProgress > 0.4) watchBonus = 0.1;
  else if (avgWatchProgress < 0.15 && avgWatchProgress > 0) watchBonus = -0.2; // skip penalty

  // Follow generation bonus
  const followBonus = Math.min(followsGenerated * 0.05, 0.3);

  // Weighted score
  const score =
    engagementRate * 30 +
    viewVelocity * 20 +
    recencyBoost * 25 +
    saveRatio * 10 +
    watchBonus * 10 +
    followBonus * 5;

  return Math.round(score * 100) / 100;
}

export async function fetchRankedFeed(userId: string, type?: string, limit = 60): Promise<Post[]> {
  const weekAgo = new Date(Date.now() - 7 * DAY_MS).toISOString();

  // Fetch hidden posts/users in parallel with posts
  const [postsRes, hiddenPostsRes, hiddenUsersRes] = await Promise.all([
    (() => {
      let q = supabase.from('posts').select('*').gte('created_at', weekAgo).order('created_at', { ascending: false }).limit(200);
      if (type) q = q.eq('post_type', type);
      return q;
    })(),
    supabase.from('hidden_posts' as any).select('post_id').eq('user_id', userId),
    supabase.from('hidden_users' as any).select('hidden_user_id').eq('user_id', userId),
  ]);

  const posts = postsRes.data;
  if (postsRes.error || !posts?.length) return [];

  const hiddenPostIds = new Set((hiddenPostsRes.data as any[])?.map((d: any) => d.post_id) || []);
  const hiddenUserIds = new Set((hiddenUsersRes.data as any[])?.map((d: any) => d.hidden_user_id) || []);

  // Filter out hidden posts, hidden users, and ALL own posts
  // Creator's content belongs in their Profile, not the discovery feed
  const candidatePosts = posts.filter(
    p => p.user_id !== userId && !hiddenPostIds.has(p.id) && !hiddenUserIds.has(p.user_id)
  );
  const postIds = candidatePosts.map(p => p.id);

  // Batch fetch engagement signals
  const [savesRes, watchRes] = await Promise.all([
    supabase.from('saved_posts').select('post_id').in('post_id', postIds),
    supabase.from('content_views').select('content_id, watch_progress').in('content_id', postIds),
  ]);

  // Aggregate saves per post
  const saveCountMap = new Map<string, number>();
  (savesRes.data || []).forEach(s => {
    saveCountMap.set(s.post_id, (saveCountMap.get(s.post_id) || 0) + 1);
  });

  // Aggregate avg watch progress per post
  const watchMap = new Map<string, { total: number; count: number }>();
  (watchRes.data || []).forEach(v => {
    const existing = watchMap.get(v.content_id) || { total: 0, count: 0 };
    existing.total += (v.watch_progress || 0);
    existing.count += 1;
    watchMap.set(v.content_id, existing);
  });

  // Score each post
  const scored: ScoredPost[] = candidatePosts.map(post => {
    const saves = saveCountMap.get(post.id) || 0;
    const watchData = watchMap.get(post.id);
    const avgWatch = watchData ? watchData.total / watchData.count : 0;
    const score = computeScore(post as Post, saves, avgWatch, 0);
    return { ...post, score } as ScoredPost;
  });

  // Sort by score descending
  scored.sort((a, b) => b.score - a.score);

  // Take top posts
  const topPosts = scored.slice(0, limit);

  // Attach profiles
  const userIds = [...new Set(topPosts.map(p => p.user_id))];
  const { data: profiles } = await supabase
    .from('profiles')
    .select('user_id, username, display_name, avatar_url')
    .in('user_id', userIds);
  const profileMap = new Map(profiles?.map(p => [p.user_id, p]) ?? []);

  return topPosts.map(p => ({
    ...p,
    profile: profileMap.get(p.user_id) as PostProfile | undefined,
  }));
}

export async function fetchRankedReels(userId: string, limit = 100): Promise<Post[]> {
  const posts = await fetchRankedFeed(userId, 'reel', limit);
  
  // For reels: add slight randomization to scored order for variety
  // Group into tiers: top 30% get slight shuffle, rest get more shuffle
  const topTier = Math.ceil(posts.length * 0.3);
  const top = posts.slice(0, topTier);
  const rest = posts.slice(topTier);
  
  // Light shuffle within tiers
  const lightShuffle = (arr: Post[]) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.max(0, i - Math.floor(Math.random() * 3));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  
  return [...lightShuffle(top), ...lightShuffle(rest)];
}
