import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Heart, UserPlus, MessageCircle, Hash, AtSign, Check, CheckCheck, Loader2 } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import {
  fetchNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  type AppNotification,
} from '@/lib/notifications-api';
import { formatDistanceToNow } from 'date-fns';

const FILTERS = ['All', 'Follows', 'Likes', 'Mentions', 'Messages'] as const;
type Filter = typeof FILTERS[number];

const filterMap: Record<Filter, string[]> = {
  All: [],
  Follows: ['follow'],
  Likes: ['like'],
  Mentions: ['mention', 'comment'],
  Messages: ['message', 'channel'],
};

const typeIcon: Record<string, React.ReactNode> = {
  follow: <UserPlus className="w-4 h-4 text-blue-500" />,
  like: <Heart className="w-4 h-4 text-red-500" />,
  comment: <MessageCircle className="w-4 h-4 text-green-500" />,
  mention: <AtSign className="w-4 h-4 text-purple-500" />,
  message: <MessageCircle className="w-4 h-4 text-primary" />,
  channel: <Hash className="w-4 h-4 text-orange-500" />,
};

const NotificationCenter: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<Filter>('All');
  const [loading, setLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [notifs, count] = await Promise.all([
      fetchNotifications(user.id),
      getUnreadCount(user.id),
    ]);
    setNotifications(notifs);
    setUnreadCount(count);
    setLoading(false);
  }, [user]);

  // Load on open
  useEffect(() => {
    if (open) loadNotifications();
  }, [open, loadNotifications]);

  // Poll unread count
  useEffect(() => {
    if (!user) return;
    getUnreadCount(user.id).then(setUnreadCount);
    const interval = setInterval(() => {
      getUnreadCount(user.id).then(setUnreadCount);
    }, 15000);
    return () => clearInterval(interval);
  }, [user]);

  // Realtime subscription
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel('notifications-rt')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${user.id}`,
      }, () => {
        setUnreadCount(prev => prev + 1);
        if (open) loadNotifications();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, open, loadNotifications]);

  const handleClick = async (notif: AppNotification) => {
    if (!notif.is_read) {
      await markNotificationRead(notif.id);
      setUnreadCount(prev => Math.max(0, prev - 1));
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
    }
    setOpen(false);
    // Navigate based on target
    if (notif.target_type === 'chat' && notif.target_id) navigate(`/chat/${notif.target_id}`);
    else if (notif.target_type === 'channel' && notif.target_id) navigate(`/channels/${notif.target_id}`);
    else if (notif.target_type === 'profile' && notif.actor_id) navigate(`/user/${notif.actor_id}`);
    else if (notif.target_type === 'post') navigate('/');
  };

  const handleMarkAllRead = async () => {
    if (!user) return;
    await markAllNotificationsRead(user.id);
    setUnreadCount(0);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  const filtered = filter === 'All'
    ? notifications
    : notifications.filter(n => filterMap[filter].includes(n.type));

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="w-8 h-8 text-muted-foreground hover:text-foreground relative">
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-[10px] font-bold text-white flex items-center justify-center animate-scale-in">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:w-96 p-0 flex flex-col">
        <SheetHeader className="p-4 pb-2 border-b border-border">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-lg font-display font-bold">Notifications</SheetTitle>
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" className="text-xs text-primary h-7" onClick={handleMarkAllRead}>
                <CheckCheck className="w-3.5 h-3.5 mr-1" /> Mark all read
              </Button>
            )}
          </div>
          {/* Filters */}
          <div className="flex gap-1.5 mt-2 overflow-x-auto pb-1">
            {FILTERS.map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  filter === f
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-muted-foreground hover:text-foreground'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </SheetHeader>

        <ScrollArea className="flex-1">
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 px-4">
              <Bell className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-40" />
              <p className="text-sm text-muted-foreground">No notifications yet</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filtered.map(notif => (
                <button
                  key={notif.id}
                  onClick={() => handleClick(notif)}
                  className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/60 ${
                    !notif.is_read ? 'bg-primary/5' : ''
                  }`}
                >
                  <div className="relative shrink-0">
                    <Avatar className="w-10 h-10">
                      {notif.actor?.avatar_url ? (
                        <img src={notif.actor.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
                      ) : (
                        <AvatarFallback className="bg-secondary text-foreground text-xs font-bold">
                          {notif.actor?.username?.[0]?.toUpperCase() || '?'}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-card flex items-center justify-center">
                      {typeIcon[notif.type] || <Bell className="w-3.5 h-3.5 text-muted-foreground" />}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm leading-snug">
                      <span className="font-semibold text-foreground">
                        {notif.actor?.display_name || notif.actor?.username || 'Someone'}
                      </span>{' '}
                      <span className="text-muted-foreground">{notif.body || notif.title}</span>
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {formatDistanceToNow(new Date(notif.created_at), { addSuffix: true })}
                    </p>
                  </div>
                  {!notif.is_read && (
                    <div className="w-2 h-2 rounded-full bg-primary shrink-0 mt-2" />
                  )}
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
};

export default NotificationCenter;
