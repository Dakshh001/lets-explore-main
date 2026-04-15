import { supabase } from '@/integrations/supabase/client';
import { createNotification } from '@/lib/notifications-api';

export const followUser = async (followerId: string, followingId: string) => {
  const { error } = await supabase.from('follows').insert({ follower_id: followerId, following_id: followingId });
  if (error) throw error;
  createNotification(followingId, 'follow', 'New follower', 'started following you', followerId, followingId, 'profile').catch(() => {});
};

export const unfollowUser = async (followerId: string, followingId: string) => {
  const { error } = await supabase.from('follows').delete().eq('follower_id', followerId).eq('following_id', followingId);
  if (error) throw error;
};

export const checkFollowing = async (followerId: string, followingId: string) => {
  const { data } = await supabase.from('follows').select('id').eq('follower_id', followerId).eq('following_id', followingId).maybeSingle();
  return !!data;
};

export const getFollowerCount = async (userId: string) => {
  const { count } = await supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', userId);
  return count || 0;
};

export const getFollowingCount = async (userId: string) => {
  const { count } = await supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', userId);
  return count || 0;
};

export const savePost = async (userId: string, postId: string) => {
  const { data: existing } = await supabase.from('saved_posts').select('id').eq('user_id', userId).eq('post_id', postId).maybeSingle();
  if (existing) {
    await supabase.from('saved_posts').delete().eq('id', existing.id);
    return false;
  }
  await supabase.from('saved_posts').insert({ user_id: userId, post_id: postId });
  return true;
};

export const checkSaved = async (userId: string, postId: string) => {
  const { data } = await supabase.from('saved_posts').select('id').eq('user_id', userId).eq('post_id', postId).maybeSingle();
  return !!data;
};

// --- Content Preferences ---

export const hidePost = async (userId: string, postId: string) => {
  await supabase.from('hidden_posts' as any).insert({ user_id: userId, post_id: postId });
};

export const hideUser = async (userId: string, hiddenUserId: string) => {
  await supabase.from('hidden_users' as any).insert({ user_id: userId, hidden_user_id: hiddenUserId });
};

export const getHiddenPostIds = async (userId: string): Promise<string[]> => {
  const { data } = await supabase.from('hidden_posts' as any).select('post_id').eq('user_id', userId);
  return (data as any[])?.map((d: any) => d.post_id) || [];
};

export const getHiddenUserIds = async (userId: string): Promise<string[]> => {
  const { data } = await supabase.from('hidden_users' as any).select('hidden_user_id').eq('user_id', userId);
  return (data as any[])?.map((d: any) => d.hidden_user_id) || [];
};

export const getUserStats = async (userId: string) => {
  const [
    { count: postCount },
    { count: followerCount },
    { count: followingCount },
  ] = await Promise.all([
    supabase.from('posts').select('*', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', userId),
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', userId),
  ]);

  // Get total likes and views on user's posts
  const { data: posts } = await supabase.from('posts').select('like_count, view_count, comment_count').eq('user_id', userId);
  const totalLikes = posts?.reduce((sum, p) => sum + (p.like_count || 0), 0) || 0;
  const totalViews = posts?.reduce((sum, p) => sum + (p.view_count || 0), 0) || 0;
  const totalComments = posts?.reduce((sum, p) => sum + (p.comment_count || 0), 0) || 0;

  return {
    posts: postCount || 0,
    followers: followerCount || 0,
    following: followingCount || 0,
    totalLikes,
    totalViews,
    totalComments,
  };
};
