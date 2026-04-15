import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, ImagePlus, Smile, Pin, PinOff, Trash2, Users, Hash, Loader2, MoreVertical, Shield, VolumeX, Volume2 } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { format, isToday, isYesterday } from 'date-fns';
import {
  fetchChannelMessages, sendChannelMessage, togglePinMessage, deleteChannelMessage,
  getChannelMember, fetchPinnedMessages, uploadChannelMedia,
  type Channel, type ChannelMessage, type ChannelMember,
} from '@/lib/channel-api';
import EmojiPicker from '@/components/EmojiPicker';
import SmartEmojiSuggestions from '@/components/SmartEmojiSuggestions';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const ChannelRoom = () => {
  const { channelId } = useParams<{ channelId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [channel, setChannel] = useState<Channel | null>(null);
  const [myRole, setMyRole] = useState<ChannelMember | null>(null);
  const [messages, setMessages] = useState<ChannelMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showPinned, setShowPinned] = useState(false);
  const [pinnedMessages, setPinnedMessages] = useState<ChannelMessage[]>([]);
  const [uploading, setUploading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const profileCache = useRef<Map<string, any>>(new Map());

  const isMod = myRole?.role === 'admin' || myRole?.role === 'moderator';

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, 100);
  }, []);

  useEffect(() => {
    if (!channelId || !user) return;
    const load = async () => {
      const [chRes, member] = await Promise.all([
        supabase.from('channels' as any).select('*').eq('id', channelId).single(),
        getChannelMember(channelId, user.id),
      ]);
      if (chRes.data) setChannel(chRes.data as unknown as Channel);
      setMyRole(member);
      // Allow access to global chat without membership
      const isGlobal = (chRes.data as any)?.name === 'Global Chat';
      if (!member && !isGlobal) { navigate('/channels'); return; }
      const msgs = await fetchChannelMessages(channelId);
      // Cache profiles
      msgs.forEach(m => { if (m.sender) profileCache.current.set(m.sender_id, m.sender); });
      setMessages(msgs);
      setLoading(false);
      scrollToBottom();
    };
    load();
  }, [channelId, user, navigate, scrollToBottom]);

  // Realtime
  useEffect(() => {
    if (!channelId || !user) return;
    const channel = supabase
      .channel(`channel-${channelId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'channel_messages',
        filter: `channel_id=eq.${channelId}`,
      }, async (payload) => {
        const newMsg = payload.new as unknown as ChannelMessage;
        // Fetch sender profile if not cached
        if (!profileCache.current.has(newMsg.sender_id)) {
          const { data: p } = await supabase.from('profiles').select('user_id, username, display_name, avatar_url').eq('user_id', newMsg.sender_id).single();
          if (p) profileCache.current.set(newMsg.sender_id, { username: p.username, display_name: p.display_name, avatar_url: p.avatar_url });
        }
        newMsg.sender = profileCache.current.get(newMsg.sender_id);
        setMessages(prev => {
          if (prev.some(m => m.id === newMsg.id)) return prev;
          return [...prev, newMsg];
        });
        scrollToBottom();
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'channel_messages',
        filter: `channel_id=eq.${channelId}`,
      }, (payload) => {
        const updated = payload.new as unknown as ChannelMessage;
        updated.sender = profileCache.current.get(updated.sender_id);
        setMessages(prev => prev.map(m => m.id === updated.id ? { ...m, ...updated } : m));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [channelId, user, scrollToBottom]);

  const handleSend = async () => {
    if (!text.trim() || !channelId || !user || sending) return;
    const t = text.trim();
    setText('');
    setSending(true);
    try {
      await sendChannelMessage(channelId, user.id, t);
    } catch {
      toast({ title: 'Failed to send', variant: 'destructive' });
      setText(t);
    }
    setSending(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !channelId || !user) return;
    setUploading(true);
    try {
      const url = await uploadChannelMedia(file, user.id);
      const type = file.type.startsWith('video/') ? 'video' : 'image';
      await sendChannelMessage(channelId, user.id, null, type, url);
    } catch {
      toast({ title: 'Upload failed', variant: 'destructive' });
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleEmojiClick = (emoji: string) => {
    setText(prev => prev + emoji);
    inputRef.current?.focus();
  };

  const handlePin = async (msgId: string, pinned: boolean) => {
    await togglePinMessage(msgId, !pinned);
    toast({ title: pinned ? 'Unpinned' : 'Pinned' });
  };

  const handleDeleteMsg = async (msgId: string) => {
    await deleteChannelMessage(msgId);
    setMessages(prev => prev.filter(m => m.id !== msgId));
    toast({ title: 'Message deleted' });
  };

  const openPinned = async () => {
    if (!channelId) return;
    const pins = await fetchPinnedMessages(channelId);
    setPinnedMessages(pins);
    setShowPinned(true);
  };

  const formatMsgTime = (date: string) => format(new Date(date), 'HH:mm');
  const getDateLabel = (date: string) => {
    const d = new Date(date);
    if (isToday(d)) return 'Today';
    if (isYesterday(d)) return 'Yesterday';
    return format(d, 'MMM d, yyyy');
  };

  // Group messages by date
  const groupedMessages: { date: string; messages: ChannelMessage[] }[] = [];
  messages.forEach(msg => {
    if (msg.is_deleted) return;
    const dateLabel = getDateLabel(msg.created_at);
    const lastGroup = groupedMessages[groupedMessages.length - 1];
    if (lastGroup?.date === dateLabel) {
      lastGroup.messages.push(msg);
    } else {
      groupedMessages.push({ date: dateLabel, messages: [msg] });
    }
  });

  return (
    <div className="fixed inset-0 z-[60] bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card/95 backdrop-blur-xl px-3 py-2.5 flex items-center gap-3 safe-area-top">
        <button onClick={() => navigate('/chat')} className="flex items-center gap-1.5 px-2 py-1.5 rounded-full hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
          <span className="text-xs font-medium text-muted-foreground hidden sm:inline">Chat</span>
        </button>
        {channel && (
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center text-lg shrink-0">
              {channel.icon_emoji || '💬'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{channel.name}</p>
              <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                <Users className="w-3 h-3" /> {channel.member_count} members
              </p>
            </div>
          </div>
        )}
        <button onClick={openPinned} className="w-8 h-8 rounded-full hover:bg-secondary flex items-center justify-center" title="Pinned messages">
          <Pin className="w-4 h-4 text-muted-foreground" />
        </button>
      </header>

      {/* Muted banner */}
      {myRole?.is_muted && (
        <div className="bg-destructive/10 px-3 py-1.5 text-center">
          <p className="text-[10px] text-destructive font-medium flex items-center justify-center gap-1">
            <VolumeX className="w-3 h-3" /> You are muted in this channel
          </p>
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
        ) : messages.length === 0 ? (
          <div className="text-center py-16">
            <Hash className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">Welcome to <b>{channel?.name}</b>!</p>
            <p className="text-muted-foreground text-xs mt-1">Be the first to send a message 🎉</p>
          </div>
        ) : (
          groupedMessages.map(group => (
            <div key={group.date}>
              <div className="flex justify-center mb-3">
                <span className="text-[10px] font-medium text-muted-foreground bg-secondary px-2.5 py-0.5 rounded-full">{group.date}</span>
              </div>
              <div className="space-y-2">
                {group.messages.map((msg, idx) => {
                  const isMine = msg.sender_id === user?.id;
                  const showAvatar = idx === 0 || group.messages[idx - 1]?.sender_id !== msg.sender_id;

                  return (
                    <div key={msg.id} className="flex gap-2 group">
                      {/* Avatar */}
                      <div className="w-8 shrink-0">
                        {showAvatar && !isMine && msg.sender ? (
                          <Avatar className="w-8 h-8">
                            {msg.sender.avatar_url ? (
                              <img src={msg.sender.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
                            ) : (
                              <AvatarFallback className="text-[10px] font-bold bg-secondary">{msg.sender.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                            )}
                          </Avatar>
                        ) : null}
                      </div>

                      <div className="flex-1 min-w-0">
                        {showAvatar && (
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="text-xs font-semibold text-foreground">
                              {isMine ? 'You' : msg.sender?.display_name || msg.sender?.username || 'User'}
                            </span>
                            <span className="text-[9px] text-muted-foreground">{formatMsgTime(msg.created_at)}</span>
                            {msg.is_pinned && <Pin className="w-3 h-3 text-primary" />}
                          </div>
                        )}

                        <div className="flex items-start gap-1">
                          <div className={`rounded-xl px-3 py-1.5 max-w-[85%] ${isMine ? 'bg-primary/10' : 'bg-secondary'}`}>
                            {msg.message_type === 'image' && msg.media_url && (
                              <img src={msg.media_url} alt="" className="rounded-lg max-w-full max-h-48 object-cover mb-1" loading="lazy" />
                            )}
                            {msg.message_type === 'video' && msg.media_url && (
                              <video src={msg.media_url} className="rounded-lg max-w-full max-h-48 mb-1" controls playsInline />
                            )}
                            {msg.content && (
                              <p className="text-[13px] text-foreground leading-relaxed whitespace-pre-wrap break-words">{msg.content}</p>
                            )}
                          </div>

                          {/* Actions */}
                          {(isMine || isMod) && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button className="w-6 h-6 rounded-full hover:bg-secondary flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                  <MoreVertical className="w-3.5 h-3.5 text-muted-foreground" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-36">
                                {isMod && (
                                  <DropdownMenuItem onClick={() => handlePin(msg.id, msg.is_pinned)} className="text-xs">
                                    {msg.is_pinned ? <PinOff className="w-3.5 h-3.5 mr-2" /> : <Pin className="w-3.5 h-3.5 mr-2" />}
                                    {msg.is_pinned ? 'Unpin' : 'Pin'}
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem onClick={() => handleDeleteMsg(msg.id)} className="text-xs text-destructive">
                                  <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Smart Suggestions */}
      <SmartEmojiSuggestions text={text} onSelect={handleEmojiClick} />

      {/* Emoji Panel */}
      {showEmoji && <EmojiPicker onSelect={handleEmojiClick} showStickers={true} />}

      {/* Input Bar */}
      {(!myRole?.is_muted || channel?.name === 'Global Chat') && (
        <div className="border-t border-border bg-card px-3 py-2 safe-area-bottom">
          <div className="flex items-center gap-2">
            <button
              onClick={() => fileRef.current?.click()}
              className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors shrink-0"
              disabled={uploading}
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
            </button>
            <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleImageUpload} />

            <button
              onClick={() => setShowEmoji(!showEmoji)}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors shrink-0 ${showEmoji ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground hover:text-foreground'}`}
            >
              <Smile className="w-4 h-4" />
            </button>

            <input
              ref={inputRef}
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
              placeholder="Type a message..."
              className="flex-1 bg-secondary rounded-full px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/30"
            />

            <Button onClick={handleSend} size="icon" disabled={!text.trim() || sending} className="w-9 h-9 rounded-full gradient-primary text-primary-foreground shrink-0">
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Pinned Messages Dialog */}
      <Dialog open={showPinned} onOpenChange={setShowPinned}>
        <DialogContent className="max-w-md max-h-[60vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold flex items-center gap-2"><Pin className="w-4 h-4 text-primary" /> Pinned Messages</DialogTitle>
          </DialogHeader>
          {pinnedMessages.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No pinned messages</p>
          ) : (
            <div className="space-y-2">
              {pinnedMessages.map(pm => (
                <div key={pm.id} className="p-2.5 bg-secondary rounded-lg">
                  <p className="text-xs text-foreground whitespace-pre-wrap">{pm.content}</p>
                  <p className="text-[9px] text-muted-foreground mt-1">{format(new Date(pm.created_at), 'MMM d, HH:mm')}</p>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ChannelRoom;
