import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { QUICK_REACTIONS } from './EmojiPicker';
import { Plus, SmilePlus } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface Reaction {
  emoji: string;
  count: number;
  reacted: boolean;
}

interface MessageReactionsProps {
  messageId: string;
  isMine: boolean;
}

const MessageReactions: React.FC<MessageReactionsProps> = ({ messageId, isMine }) => {
  const { user } = useAuth();
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [showPicker, setShowPicker] = useState(false);

  const fetchReactions = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('message_reactions' as any)
      .select('emoji, user_id')
      .eq('message_id', messageId);

    if (!data) return;
    const map = new Map<string, { count: number; reacted: boolean }>();
    (data as any[]).forEach((r: any) => {
      const existing = map.get(r.emoji) || { count: 0, reacted: false };
      existing.count++;
      if (r.user_id === user.id) existing.reacted = true;
      map.set(r.emoji, existing);
    });
    setReactions(Array.from(map.entries()).map(([emoji, v]) => ({ emoji, ...v })));
  };

  useEffect(() => { fetchReactions(); }, [messageId, user?.id]);

  const toggleReaction = async (emoji: string) => {
    if (!user) return;
    const existing = reactions.find(r => r.emoji === emoji && r.reacted);
    if (existing) {
      await supabase
        .from('message_reactions' as any)
        .delete()
        .eq('message_id', messageId)
        .eq('user_id', user.id)
        .eq('emoji', emoji);
    } else {
      await supabase
        .from('message_reactions' as any)
        .insert({ message_id: messageId, user_id: user.id, emoji });
    }
    fetchReactions();
    setShowPicker(false);
  };

  return (
    <div className={`flex items-center gap-1 flex-wrap mt-0.5 ${isMine ? 'justify-end' : 'justify-start'}`}>
      {reactions.map(r => (
        <button
          key={r.emoji}
          onClick={() => toggleReaction(r.emoji)}
          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] transition-all ${
            r.reacted
              ? 'bg-primary/15 border border-primary/30 text-primary'
              : 'bg-secondary/80 border border-border text-muted-foreground hover:bg-secondary'
          }`}
        >
          <span className="text-xs">{r.emoji}</span>
          <span className="font-medium">{r.count}</span>
        </button>
      ))}

      <Popover open={showPicker} onOpenChange={setShowPicker}>
        <PopoverTrigger asChild>
          <button className="w-5 h-5 rounded-full bg-secondary/50 hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors opacity-0 group-hover:opacity-100">
            <SmilePlus className="w-3 h-3" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-1.5" side={isMine ? 'left' : 'right'} align="start">
          <div className="flex gap-1">
            {QUICK_REACTIONS.map(emoji => (
              <button
                key={emoji}
                onClick={() => toggleReaction(emoji)}
                className="w-8 h-8 flex items-center justify-center text-lg rounded-lg hover:bg-secondary active:scale-90 transition-all"
              >
                {emoji}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};

export default MessageReactions;
