import { supabase } from '@/integrations/supabase/client';

export interface AppNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  actor_id: string | null;
  target_id: string | null;
  target_type: string | null;
  is_read: boolean;
  created_at: string;
  actor?: {
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  };
}

export const fetchNotifications = async (userId: string, limit = 50): Promise<AppNotification[]> => {
  const { data, error } = await supabase
    .from('notifications' as any)
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  const notifs = data as unknown as AppNotification[];

  // Fetch actor profiles
  const actorIds = [...new Set(notifs.map(n => n.actor_id).filter(Boolean))] as string[];
  if (actorIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, username, display_name, avatar_url')
      .in('user_id', actorIds);
    const profileMap = new Map(profiles?.map(p => [p.user_id, p]) ?? []);
    notifs.forEach(n => {
      if (n.actor_id) n.actor = profileMap.get(n.actor_id) as any;
    });
  }

  return notifs;
};

export const getUnreadCount = async (userId: string): Promise<number> => {
  const { count } = await supabase
    .from('notifications' as any)
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  return count ?? 0;
};

export const markNotificationRead = async (notificationId: string) => {
  await supabase
    .from('notifications' as any)
    .update({ is_read: true })
    .eq('id', notificationId);
};

export const markAllNotificationsRead = async (userId: string) => {
  await supabase
    .from('notifications' as any)
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
};

export const createNotification = async (
  userId: string,
  type: string,
  title: string,
  body?: string,
  actorId?: string,
  targetId?: string,
  targetType?: string,
) => {
  // Don't notify yourself
  if (actorId === userId) return;
  
  await supabase
    .from('notifications' as any)
    .insert({
      user_id: userId,
      type,
      title,
      body: body || null,
      actor_id: actorId || null,
      target_id: targetId || null,
      target_type: targetType || null,
    });
};
