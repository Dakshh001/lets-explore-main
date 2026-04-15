import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Search, Loader2, Hash, Globe, ArrowLeft } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { fetchConversations, type Conversation } from '@/lib/chat-api';
import { supabase } from '@/integrations/supabase/client';
import { fetchChannels, type Channel } from '@/lib/channel-api';
import { formatDistanceToNow } from 'date-fns';
import AppLayout from '@/components/AppLayout';

const ChatList = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [globalChannel, setGlobalChannel] = useState<Channel | null>(null);

  const loadConversations = async () => {
    if (!user) return;
    const [data, channels] = await Promise.all([
      fetchConversations(user.id),
      fetchChannels(),
    ]);
    setConversations(data);
    const gc = channels.find(c => c.name === 'Global Chat');
    if (gc) setGlobalChannel(gc);
    setLoading(false);
  };

  useEffect(() => {
    loadConversations();
  }, [user]);

  // Realtime: listen for conversation updates
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel('chat-list')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'conversations',
      }, () => {
        loadConversations();
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
      }, () => {
        loadConversations();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const filtered = conversations.filter(c =>
    !search || c.otherUser?.username?.toLowerCase().includes(search.toLowerCase()) ||
    c.otherUser?.display_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <button onClick={() => navigate('/')} className="w-8 h-8 rounded-full hover:bg-secondary flex items-center justify-center transition-colors">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-xl font-display font-bold text-foreground">Messages</h1>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => navigate('/channels')} className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-secondary text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
              <Hash className="w-3.5 h-3.5" /> Channels
            </button>
            <MessageCircle className="w-5 h-5 text-primary" />
          </div>
        </div>

        {/* Global Chat Banner */}
        {globalChannel && (
          <button
            onClick={() => navigate(`/channels/${globalChannel.id}`)}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-primary/10 border border-primary/20 hover:bg-primary/15 transition-colors mb-4"
          >
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 text-left min-w-0">
              <p className="text-sm font-semibold text-foreground">🌍 Global Chat</p>
              <p className="text-[10px] text-muted-foreground">{globalChannel.member_count} members · Open to everyone</p>
            </div>
            <span className="text-xs font-medium text-primary">Join</span>
          </button>
        )}

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search conversations..."
            className="pl-9 bg-secondary border-0 h-9 text-sm"
          />
        </div>

        {/* Conversation List */}
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">
              {search ? 'No conversations found' : 'No messages yet'}
            </p>
            <p className="text-muted-foreground text-xs mt-1">
              Visit a user's profile and tap "Message" to start chatting
            </p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {filtered.map(conv => {
              const hasUnread = (conv.unreadCount ?? 0) > 0;
              return (
                <button
                  key={conv.id}
                  onClick={() => navigate(`/chat/${conv.id}`)}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-colors ${hasUnread ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-secondary/80'}`}
                >
                  <div className="relative">
                    <Avatar className={`w-12 h-12 ${hasUnread ? 'ring-2 ring-green-500' : 'ring-2 ring-primary/10'}`}>
                      {conv.otherUser?.avatar_url ? (
                        <img src={conv.otherUser.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
                      ) : (
                        <AvatarFallback className="bg-secondary text-foreground text-sm font-bold">
                          {conv.otherUser?.username?.[0]?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      )}
                    </Avatar>
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex items-center justify-between">
                      <span className={`text-sm truncate ${hasUnread ? 'font-bold text-foreground' : 'font-semibold text-foreground'}`}>
                        {conv.otherUser?.display_name || conv.otherUser?.username || 'Unknown'}
                      </span>
                      <span className={`text-[10px] shrink-0 ml-2 ${hasUnread ? 'text-green-500 font-semibold' : 'text-muted-foreground'}`}>
                        {conv.last_message_at ? formatDistanceToNow(new Date(conv.last_message_at), { addSuffix: false }) : ''}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-0.5">
                      <p className={`text-xs truncate flex-1 ${hasUnread ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                        {conv.last_message_text || 'Start a conversation'}
                      </p>
                      {hasUnread && (
                        <span className="ml-2 min-w-[20px] h-5 px-1.5 rounded-full bg-green-500 text-[11px] font-bold text-white flex items-center justify-center shrink-0">
                          {conv.unreadCount! > 99 ? '99+' : conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default ChatList;
