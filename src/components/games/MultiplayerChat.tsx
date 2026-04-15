import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { MessageCircle, Send, X } from 'lucide-react';

interface ChatMessage {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

interface MultiplayerChatProps {
  roomId: string;
}

const MultiplayerChat: React.FC<MultiplayerChatProps> = ({ roomId }) => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [unread, setUnread] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchMessages = async () => {
      const { data } = await supabase
        .from('game_chat_messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true })
        .limit(100);
      setMessages((data as ChatMessage[]) || []);
    };
    fetchMessages();

    const channel = supabase
      .channel(`game-chat-${roomId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'game_chat_messages',
        filter: `room_id=eq.${roomId}`,
      }, (payload: any) => {
        const msg = payload.new as ChatMessage;
        setMessages(prev => [...prev, msg]);
        if (!open && msg.sender_id !== user?.id) setUnread(u => u + 1);
      })
      .subscribe();

    return () => { channel.unsubscribe(); };
  }, [roomId, user?.id, open]);

  useEffect(() => {
    if (open) {
      setUnread(0);
      scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
    }
  }, [open, messages.length]);

  const send = async () => {
    if (!input.trim() || !user) return;
    await supabase.from('game_chat_messages').insert({
      room_id: roomId,
      sender_id: user.id,
      content: input.trim(),
    });
    setInput('');
  };

  if (!open) {
    return (
      <Button
        size="icon"
        variant="outline"
        className="fixed bottom-20 right-4 z-40 rounded-full w-12 h-12 shadow-lg"
        onClick={() => setOpen(true)}
      >
        <MessageCircle className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[10px] rounded-full w-5 h-5 flex items-center justify-center font-bold">
            {unread}
          </span>
        )}
      </Button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-72 bg-card border border-border rounded-xl shadow-xl flex flex-col animate-scale-in" style={{ maxHeight: 360 }}>
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <span className="text-sm font-semibold text-foreground flex items-center gap-1.5">
          <MessageCircle className="w-4 h-4 text-primary" /> Game Chat
        </span>
        <Button size="icon" variant="ghost" className="w-6 h-6" onClick={() => setOpen(false)}>
          <X className="w-3.5 h-3.5" />
        </Button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-2 space-y-1.5" style={{ maxHeight: 240 }}>
        {messages.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-4">No messages yet</p>
        )}
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}>
            <div className={`px-2.5 py-1.5 rounded-xl max-w-[85%] text-xs ${
              msg.sender_id === user?.id
                ? 'bg-primary text-primary-foreground rounded-br-sm'
                : 'bg-secondary text-foreground rounded-bl-sm'
            }`}>
              {msg.content}
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-1.5 p-2 border-t border-border">
        <Input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
          placeholder="Type a message..."
          className="text-xs h-8"
        />
        <Button size="icon" className="w-8 h-8 shrink-0" onClick={send}>
          <Send className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
};

export default MultiplayerChat;
