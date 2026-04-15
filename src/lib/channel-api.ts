import { supabase } from '@/integrations/supabase/client';

export interface Channel {
  id: string;
  name: string;
  description: string | null;
  category: string;
  icon_emoji: string;
  cover_url: string | null;
  created_by: string;
  member_count: number;
  is_active: boolean;
  created_at: string;
}

export interface ChannelMember {
  id: string;
  channel_id: string;
  user_id: string;
  role: 'admin' | 'moderator' | 'member';
  is_muted: boolean;
  joined_at: string;
}

export interface ChannelMessage {
  id: string;
  channel_id: string;
  sender_id: string;
  content: string | null;
  message_type: string;
  media_url: string | null;
  shared_content_id: string | null;
  is_pinned: boolean;
  is_deleted: boolean;
  created_at: string;
  // joined from profiles
  sender?: { username: string; display_name: string | null; avatar_url: string | null };
}

export const fetchChannels = async (search?: string): Promise<Channel[]> => {
  let query = supabase
    .from('channels' as any)
    .select('*')
    .eq('is_active', true)
    .order('member_count', { ascending: false });

  if (search) {
    query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%,category.ilike.%${search}%`);
  }

  const { data, error } = await query.limit(50);
  if (error) throw error;
  return (data as unknown as Channel[]) || [];
};

export const fetchMyChannels = async (userId: string): Promise<string[]> => {
  const { data } = await supabase
    .from('channel_members' as any)
    .select('channel_id')
    .eq('user_id', userId);
  return ((data as any[]) || []).map((d: any) => d.channel_id);
};

export const joinChannel = async (channelId: string, userId: string) => {
  const { error } = await supabase
    .from('channel_members' as any)
    .insert({ channel_id: channelId, user_id: userId });
  if (error && !error.message.includes('duplicate')) throw error;
};

export const leaveChannel = async (channelId: string, userId: string) => {
  await supabase
    .from('channel_members' as any)
    .delete()
    .eq('channel_id', channelId)
    .eq('user_id', userId);
};

export const createChannel = async (channel: {
  name: string;
  description?: string;
  category: string;
  icon_emoji?: string;
  created_by: string;
}): Promise<Channel> => {
  const { data, error } = await supabase
    .from('channels' as any)
    .insert(channel)
    .select()
    .single();
  if (error) throw error;
  // Auto-join as admin
  await supabase
    .from('channel_members' as any)
    .insert({ channel_id: (data as any).id, user_id: channel.created_by, role: 'admin' });
  return data as unknown as Channel;
};

export const fetchChannelMessages = async (channelId: string, limit = 100): Promise<ChannelMessage[]> => {
  const { data, error } = await supabase
    .from('channel_messages' as any)
    .select('*')
    .eq('channel_id', channelId)
    .eq('is_deleted', false)
    .order('created_at', { ascending: true })
    .limit(limit);
  if (error) throw error;

  const messages = (data as unknown as ChannelMessage[]) || [];
  // Fetch sender profiles
  const senderIds = [...new Set(messages.map(m => m.sender_id))];
  if (senderIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, username, display_name, avatar_url')
      .in('user_id', senderIds);
    const profileMap = new Map(profiles?.map(p => [p.user_id, p]) ?? []);
    messages.forEach(m => {
      const p = profileMap.get(m.sender_id);
      if (p) m.sender = { username: p.username, display_name: p.display_name, avatar_url: p.avatar_url };
    });
  }
  return messages;
};

export const sendChannelMessage = async (
  channelId: string,
  senderId: string,
  content: string | null,
  messageType = 'text',
  mediaUrl?: string | null,
) => {
  const { error } = await supabase
    .from('channel_messages' as any)
    .insert({
      channel_id: channelId,
      sender_id: senderId,
      content,
      message_type: messageType,
      media_url: mediaUrl || null,
    });
  if (error) throw error;
};

export const togglePinMessage = async (messageId: string, pinned: boolean) => {
  await supabase
    .from('channel_messages' as any)
    .update({ is_pinned: pinned })
    .eq('id', messageId);
};

export const deleteChannelMessage = async (messageId: string) => {
  await supabase
    .from('channel_messages' as any)
    .update({ is_deleted: true })
    .eq('id', messageId);
};

export const muteChannelMember = async (channelId: string, userId: string, muted: boolean) => {
  await supabase
    .from('channel_members' as any)
    .update({ is_muted: muted })
    .eq('channel_id', channelId)
    .eq('user_id', userId);
};

export const getChannelMember = async (channelId: string, userId: string): Promise<ChannelMember | null> => {
  const { data } = await supabase
    .from('channel_members' as any)
    .select('*')
    .eq('channel_id', channelId)
    .eq('user_id', userId)
    .maybeSingle();
  return data as unknown as ChannelMember | null;
};

export const fetchPinnedMessages = async (channelId: string): Promise<ChannelMessage[]> => {
  const { data } = await supabase
    .from('channel_messages' as any)
    .select('*')
    .eq('channel_id', channelId)
    .eq('is_pinned', true)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false })
    .limit(20);
  return (data as unknown as ChannelMessage[]) || [];
};

export const uploadChannelMedia = async (file: File, userId: string): Promise<string> => {
  const ext = file.name.split('.').pop();
  const path = `channels/${userId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('media').upload(path, file);
  if (error) throw error;
  const { data } = supabase.storage.from('media').getPublicUrl(path);
  return data.publicUrl;
};
