import { supabase } from '@/integrations/supabase/client';

export interface Story {
  id: string;
  user_id: string;
  media_url: string;
  media_type: string;
  caption: string | null;
  created_at: string;
  expires_at: string;
  profile?: { username: string; display_name: string | null; avatar_url: string | null };
  viewer_count?: number;
  viewed_by_me?: boolean;
}

export interface StoryGroup {
  user_id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  stories: Story[];
  hasUnviewed: boolean;
}

export const fetchActiveStories = async (currentUserId?: string): Promise<StoryGroup[]> => {
  const { data: stories, error } = await supabase
    .from('stories')
    .select('*')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: true });

  if (error || !stories?.length) return [];

  const userIds = [...new Set(stories.map(s => s.user_id))];
  const { data: profiles } = await supabase.from('profiles').select('user_id, username, display_name, avatar_url').in('user_id', userIds);
  const profileMap = new Map(profiles?.map(p => [p.user_id, p]) ?? []);

  // Check which stories current user has viewed
  let viewedSet = new Set<string>();
  if (currentUserId) {
    const storyIds = stories.map(s => s.id);
    const { data: views } = await supabase.from('story_views').select('story_id').eq('viewer_id', currentUserId).in('story_id', storyIds);
    viewedSet = new Set(views?.map(v => v.story_id) ?? []);
  }

  // Group by user
  const groupMap = new Map<string, StoryGroup>();
  for (const story of stories) {
    const prof = profileMap.get(story.user_id);
    if (!groupMap.has(story.user_id)) {
      groupMap.set(story.user_id, {
        user_id: story.user_id,
        username: prof?.username || 'user',
        display_name: prof?.display_name || null,
        avatar_url: prof?.avatar_url || null,
        stories: [],
        hasUnviewed: false,
      });
    }
    const group = groupMap.get(story.user_id)!;
    const viewed = viewedSet.has(story.id);
    group.stories.push({ ...story, profile: prof as any, viewed_by_me: viewed });
    if (!viewed) group.hasUnviewed = true;
  }

  // Put current user first
  const groups = Array.from(groupMap.values());
  if (currentUserId) {
    const myIdx = groups.findIndex(g => g.user_id === currentUserId);
    if (myIdx > 0) {
      const [mine] = groups.splice(myIdx, 1);
      groups.unshift(mine);
    }
  }

  return groups;
};

export const createStory = async (userId: string, file: File): Promise<Story> => {
  const ext = file.name.split('.').pop();
  const path = `${userId}/story_${Date.now()}.${ext}`;
  const { error: uploadError } = await supabase.storage.from('media').upload(path, file);
  if (uploadError) throw uploadError;
  const { data: urlData } = supabase.storage.from('media').getPublicUrl(path);

  const mediaType = file.type.startsWith('video/') ? 'video' : 'image';
  const { data, error } = await supabase.from('stories').insert({
    user_id: userId,
    media_url: urlData.publicUrl,
    media_type: mediaType,
  }).select().single();
  if (error) throw error;
  return data as Story;
};

export const markStoryViewed = async (storyId: string, viewerId: string) => {
  await supabase.from('story_views').upsert({ story_id: storyId, viewer_id: viewerId }, { onConflict: 'story_id,viewer_id' });
};

export const getStoryViewers = async (storyId: string) => {
  const { data: views } = await supabase.from('story_views').select('viewer_id, viewed_at').eq('story_id', storyId);
  if (!views?.length) return [];
  const viewerIds = views.map(v => v.viewer_id);
  const { data: profiles } = await supabase.from('profiles').select('user_id, username, avatar_url').in('user_id', viewerIds);
  const profileMap = new Map(profiles?.map(p => [p.user_id, p]) ?? []);
  return views.map(v => ({ ...v, profile: profileMap.get(v.viewer_id) }));
};

export const deleteStory = async (storyId: string) => {
  const { error } = await supabase.from('stories').delete().eq('id', storyId);
  if (error) throw error;
};
