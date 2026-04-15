import { supabase } from '@/integrations/supabase/client';
import { createNotification } from '@/lib/notifications-api';

export interface PostProfile {
  username: string;
  display_name: string | null;
  avatar_url: string | null;
}

export interface Post {
  id: string;
  user_id: string;
  post_type: string;
  caption: string | null;
  content: string | null;
  media_url: string | null;
  thumbnail_url: string | null;
  tags: string[] | null;
  like_count: number;
  comment_count: number;
  view_count: number;
  created_at: string;
  profile?: PostProfile;
}

export interface Comment {
  id: string;
  user_id: string;
  post_id: string;
  content: string;
  created_at: string;
  profile?: { username: string; avatar_url: string | null };
}

export const fetchPosts = async (type?: string, limit = 50): Promise<Post[]> => {
  let query = supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (type) query = query.eq('post_type', type);

  const { data: posts, error } = await query;
  if (error) throw error;
  if (!posts?.length) return [];

  const userIds = [...new Set(posts.map(p => p.user_id))];
  const { data: profiles } = await supabase.from('profiles').select('user_id, username, display_name, avatar_url').in('user_id', userIds);
  const profileMap = new Map(profiles?.map(p => [p.user_id, p]) ?? []);

  return posts.map(p => ({
    ...p,
    profile: profileMap.get(p.user_id) as PostProfile | undefined,
  }));
};

export const createPost = async (post: {
  user_id: string;
  post_type: string;
  caption?: string;
  content?: string;
  media_url?: string;
  thumbnail_url?: string;
  tags?: string[];
  is_promotion?: boolean;
  promotion_actions?: string[];
  promotion_whatsapp?: string | null;
  promotion_phone?: string | null;
  promotion_website?: string | null;
}) => {
  const { data, error } = await supabase.from('posts').insert(post as any).select().single();
  if (error) throw error;
  return data;
};

export const deletePost = async (postId: string) => {
  const { error } = await supabase.from('posts').delete().eq('id', postId);
  if (error) throw error;
};

export const toggleLike = async (postId: string, userId: string, postOwnerId?: string) => {
  const { data: existing } = await supabase.from('likes').select('id').eq('post_id', postId).eq('user_id', userId).maybeSingle();
  if (existing) {
    await supabase.from('likes').delete().eq('id', existing.id);
    return false;
  } else {
    await supabase.from('likes').insert({ post_id: postId, user_id: userId });
    if (postOwnerId) {
      createNotification(postOwnerId, 'like', 'Liked your post', 'liked your post', userId, postId, 'post').catch(() => {});
    }
    return true;
  }
};

export const checkLiked = async (postId: string, userId: string) => {
  const { data } = await supabase.from('likes').select('id').eq('post_id', postId).eq('user_id', userId).maybeSingle();
  return !!data;
};

export const fetchComments = async (postId: string): Promise<Comment[]> => {
  const { data: comments, error } = await supabase
    .from('comments')
    .select('*')
    .eq('post_id', postId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  if (!comments?.length) return [];

  const userIds = [...new Set(comments.map(c => c.user_id))];
  const { data: profiles } = await supabase.from('profiles').select('user_id, username, avatar_url').in('user_id', userIds);
  const profileMap = new Map(profiles?.map(p => [p.user_id, p]) ?? []);

  return comments.map(c => ({
    ...c,
    profile: profileMap.get(c.user_id) as { username: string; avatar_url: string | null } | undefined,
  }));
};

export const addComment = async (postId: string, userId: string, content: string, postOwnerId?: string) => {
  const { data, error } = await supabase.from('comments').insert({ post_id: postId, user_id: userId, content }).select().single();
  if (error) throw error;
  if (postOwnerId) {
    createNotification(postOwnerId, 'comment', 'Commented on your post', 'commented on your post', userId, postId, 'post').catch(() => {});
  }
  return data;
};

export const uploadMedia = async (file: File, userId: string) => {
  const ext = file.name.split('.').pop();
  const path = `${userId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('media').upload(path, file);
  if (error) throw error;
  const { data } = supabase.storage.from('media').getPublicUrl(path);
  return data.publicUrl;
};

export const saveGameScore = async (userId: string, gameName: string, score: number) => {
  const { error } = await supabase.from('game_scores').insert({ user_id: userId, game_name: gameName, score });
  if (error) throw error;
};

export const getHighScores = async (gameName: string, limit = 10) => {
  const { data: scores, error } = await supabase
    .from('game_scores')
    .select('*')
    .eq('game_name', gameName)
    .order('score', { ascending: false })
    .limit(limit);
  if (error) throw error;
  if (!scores?.length) return [];

  const userIds = [...new Set(scores.map(s => s.user_id))];
  const { data: profiles } = await supabase.from('profiles').select('user_id, username').in('user_id', userIds);
  const profileMap = new Map(profiles?.map(p => [p.user_id, p.username]) ?? []);

  return scores.map(s => ({ ...s, username: profileMap.get(s.user_id) ?? 'Unknown' }));
};
