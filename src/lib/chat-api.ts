import { supabase } from '@/integrations/supabase/client';
import { createNotification } from '@/lib/notifications-api';

export interface Conversation {
  id: string;
  participant_1: string;
  participant_2: string;
  last_message_text: string | null;
  last_message_at: string;
  created_at: string;
  otherUser?: {
    user_id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  };
  unreadCount?: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string | null;
  message_type: string;
  media_url: string | null;
  shared_post_id: string | null;
  is_read: boolean;
  created_at: string;
}

export const getOrCreateConversation = async (userId: string, otherUserId: string): Promise<string> => {
  // Ensure consistent ordering
  const [p1, p2] = [userId, otherUserId].sort();

  const { data: existing } = await supabase
    .from('conversations' as any)
    .select('id')
    .eq('participant_1', p1)
    .eq('participant_2', p2)
    .maybeSingle();

  if (existing) return (existing as any).id;

  const { data, error } = await supabase
    .from('conversations' as any)
    .insert({ participant_1: p1, participant_2: p2 })
    .select('id')
    .single();

  if (error) throw error;
  return (data as any).id;
};

export const fetchConversations = async (userId: string): Promise<Conversation[]> => {
  const { data, error } = await supabase
    .from('conversations' as any)
    .select('*')
    .or(`participant_1.eq.${userId},participant_2.eq.${userId}`)
    .order('last_message_at', { ascending: false });

  if (error || !data) return [];

  const convs = data as unknown as Conversation[];
  const otherIds = convs.map(c => c.participant_1 === userId ? c.participant_2 : c.participant_1);

  const { data: profiles } = await supabase
    .from('profiles')
    .select('user_id, username, display_name, avatar_url')
    .in('user_id', otherIds);

  const profileMap = new Map(profiles?.map(p => [p.user_id, p]) ?? []);

  // Get unread counts
  const { data: unreadData } = await supabase
    .from('messages' as any)
    .select('conversation_id')
    .neq('sender_id', userId)
    .eq('is_read', false)
    .in('conversation_id', convs.map(c => c.id));

  const unreadMap = new Map<string, number>();
  ((unreadData as any[]) || []).forEach((m: any) => {
    unreadMap.set(m.conversation_id, (unreadMap.get(m.conversation_id) || 0) + 1);
  });

  return convs.map(c => ({
    ...c,
    otherUser: profileMap.get(c.participant_1 === userId ? c.participant_2 : c.participant_1) as any,
    unreadCount: unreadMap.get(c.id) || 0,
  }));
};

export const fetchMessages = async (conversationId: string, limit = 100): Promise<Message[]> => {
  const { data, error } = await supabase
    .from('messages' as any)
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(limit);

  if (error) return [];
  return (data as unknown as Message[]) || [];
};

export const sendMessage = async (
  conversationId: string,
  senderId: string,
  content: string | null,
  messageType = 'text',
  mediaUrl?: string | null,
  sharedPostId?: string | null,
  receiverId?: string | null,
): Promise<Message> => {
  const { data, error } = await supabase
    .from('messages' as any)
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      content,
      message_type: messageType,
      media_url: mediaUrl || null,
      shared_post_id: sharedPostId || null,
    })
    .select()
    .single();

  if (error) throw error;

  // Update conversation last message
  await supabase
    .from('conversations' as any)
    .update({
      last_message_text: content || (messageType === 'image' ? '📷 Image' : messageType === 'video' ? '🎬 Video' : messageType === 'post' ? '📌 Shared post' : content),
      last_message_at: new Date().toISOString(),
    })
    .eq('id', conversationId);

  // Notify receiver
  if (receiverId) {
    const msgPreview = content ? (content.length > 40 ? content.slice(0, 40) + '…' : content) : 'sent you a message';
    createNotification(receiverId, 'message', 'New message', msgPreview, senderId, conversationId, 'chat').catch(() => {});
  }

  return data as unknown as Message;
};

export const markMessagesAsRead = async (conversationId: string, userId: string) => {
  await supabase
    .from('messages' as any)
    .update({ is_read: true })
    .eq('conversation_id', conversationId)
    .neq('sender_id', userId)
    .eq('is_read', false);
};

export const uploadChatMedia = async (file: File, userId: string): Promise<string> => {
  const ext = file.name.split('.').pop();
  const path = `chat/${userId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('media').upload(path, file);
  if (error) throw error;
  const { data } = supabase.storage.from('media').getPublicUrl(path);
  return data.publicUrl;
};
