import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, ImagePlus, Smile, Check, CheckCheck, Loader2, Sticker } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  fetchMessages, sendMessage, markMessagesAsRead, uploadChatMedia,
  type Message,
} from '@/lib/chat-api';
import { supabase } from '@/integrations/supabase/client';
import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns';
import EmojiPicker from '@/components/EmojiPicker';
import SmartEmojiSuggestions from '@/components/SmartEmojiSuggestions';
import MessageReactions from '@/components/MessageReactions';

const ChatRoom = () => {
  const { conversationId } = useParams<{ conversationId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [otherUser, setOtherUser] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, 100);
  }, []);

  // Load conversation data
  useEffect(() => {
    if (!conversationId || !user) return;

    const load = async () => {
      // Get conversation to find other user
      const { data: conv } = await supabase
        .from('conversations' as any)
        .select('*')
        .eq('id', conversationId)
        .single();

      if (conv) {
        const c = conv as any;
        const otherId = c.participant_1 === user.id ? c.participant_2 : c.participant_1;
        const { data: profile } = await supabase
          .from('profiles')
          .select('user_id, username, display_name, avatar_url')
          .eq('user_id', otherId)
          .single();
        setOtherUser(profile);
      }

      const msgs = await fetchMessages(conversationId);
      setMessages(msgs);
      setLoading(false);
      scrollToBottom();

      // Mark as read
      await markMessagesAsRead(conversationId, user.id);
    };

    load();
  }, [conversationId, user, scrollToBottom]);

  // Realtime messages
  useEffect(() => {
    if (!conversationId || !user) return;

    const channel = supabase
      .channel(`chat-${conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      }, (payload) => {
        const newMsg = payload.new as unknown as Message;
        setMessages(prev => {
          if (prev.some(m => m.id === newMsg.id)) return prev;
          return [...prev, newMsg];
        });
        scrollToBottom();
        // Mark as read if from other user
        if (newMsg.sender_id !== user.id) {
          markMessagesAsRead(conversationId, user.id);
        }
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      }, (payload) => {
        const updated = payload.new as unknown as Message;
        setMessages(prev => prev.map(m => m.id === updated.id ? updated : m));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [conversationId, user, scrollToBottom]);

  const handleSend = async () => {
    if (!text.trim() || !conversationId || !user || sending) return;
    const msgText = text.trim();
    setText('');
    setSending(true);
    try {
      await sendMessage(conversationId, user.id, msgText);
    } catch {
      toast({ title: 'Failed to send', variant: 'destructive' });
      setText(msgText);
    }
    setSending(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !conversationId || !user) return;
    setUploading(true);
    try {
      const url = await uploadChatMedia(file, user.id);
      const type = file.type.startsWith('video/') ? 'video' : 'image';
      await sendMessage(conversationId, user.id, null, type, url);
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

  const formatMsgTime = (date: string) => {
    const d = new Date(date);
    return format(d, 'HH:mm');
  };

  const getDateLabel = (date: string) => {
    const d = new Date(date);
    if (isToday(d)) return 'Today';
    if (isYesterday(d)) return 'Yesterday';
    return format(d, 'MMM d, yyyy');
  };

  // Group messages by date
  const groupedMessages: { date: string; messages: Message[] }[] = [];
  messages.forEach(msg => {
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
          <span className="text-xs font-medium text-muted-foreground hidden sm:inline">Back</span>
        </button>
        {otherUser && (
          <button onClick={() => navigate(`/user/${otherUser.user_id}`)} className="flex items-center gap-2.5 flex-1 min-w-0">
            <Avatar className="w-9 h-9 ring-2 ring-primary/10">
              {otherUser.avatar_url ? (
                <img src={otherUser.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
              ) : (
                <AvatarFallback className="bg-secondary text-foreground text-xs font-bold">
                  {otherUser.username?.[0]?.toUpperCase() || 'U'}
                </AvatarFallback>
              )}
            </Avatar>
            <div className="text-left min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{otherUser.display_name || otherUser.username}</p>
              <p className="text-[10px] text-muted-foreground">@{otherUser.username}</p>
            </div>
          </button>
        )}
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground text-sm">No messages yet. Say hello! 👋</p>
          </div>
        ) : (
          groupedMessages.map(group => (
            <div key={group.date}>
              <div className="flex justify-center mb-3">
                <span className="text-[10px] font-medium text-muted-foreground bg-secondary px-2.5 py-0.5 rounded-full">
                  {group.date}
                </span>
              </div>
              <div className="space-y-1">
                {group.messages.map((msg, idx) => {
                  const isMine = msg.sender_id === user?.id;
                  const showTail = idx === group.messages.length - 1 ||
                    group.messages[idx + 1]?.sender_id !== msg.sender_id;

                    return (
                    <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'} group`}>
                      <div className="max-w-[75%]">
                      <div
                        className={`px-3 py-2 ${
                          isMine
                            ? `bg-primary text-primary-foreground ${showTail ? 'rounded-2xl rounded-br-md' : 'rounded-2xl'}`
                            : `bg-secondary text-foreground ${showTail ? 'rounded-2xl rounded-bl-md' : 'rounded-2xl'}`
                        }`}
                      >
                        {/* Image/Video */}
                        {msg.message_type === 'image' && msg.media_url && (
                          <img src={msg.media_url} alt="" className="rounded-lg max-w-full max-h-48 object-cover mb-1" loading="lazy" />
                        )}
                        {msg.message_type === 'video' && msg.media_url && (
                          <video src={msg.media_url} className="rounded-lg max-w-full max-h-48 mb-1" controls playsInline />
                        )}

                        {/* Shared post preview */}
                        {msg.message_type === 'post' && msg.shared_post_id && (
                          <button
                            onClick={() => navigate(`/`)}
                            className={`block w-full rounded-lg p-2 mb-1 text-left ${isMine ? 'bg-primary-foreground/10' : 'bg-background/50'}`}
                          >
                            <p className="text-[10px] font-medium opacity-70">📌 Shared Post</p>
                            {msg.content && <p className="text-xs mt-0.5 line-clamp-2">{msg.content}</p>}
                          </button>
                        )}

                        {/* Text */}
                        {msg.content && msg.message_type !== 'post' && (
                          <p className="text-[13px] leading-relaxed whitespace-pre-wrap break-words">{msg.content}</p>
                        )}

                        {/* Time & status */}
                        <div className={`flex items-center gap-1 mt-0.5 ${isMine ? 'justify-end' : 'justify-start'}`}>
                          <span className={`text-[9px] ${isMine ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>
                            {formatMsgTime(msg.created_at)}
                          </span>
                          {isMine && (
                            msg.is_read ? (
                              <CheckCheck className="w-3 h-3 text-primary-foreground/60" />
                            ) : (
                              <Check className="w-3 h-3 text-primary-foreground/40" />
                            )
                          )}
                        </div>
                      </div>
                      <MessageReactions messageId={msg.id} isMine={isMine} />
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
      {showEmoji && (
        <EmojiPicker onSelect={handleEmojiClick} showStickers={true} />
      )}

      {/* Input Bar */}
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

          <Button
            onClick={handleSend}
            size="icon"
            disabled={!text.trim() || sending}
            className="w-9 h-9 rounded-full gradient-primary text-primary-foreground shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ChatRoom;
