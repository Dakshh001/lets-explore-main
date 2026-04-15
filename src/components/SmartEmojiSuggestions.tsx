import React, { useMemo } from 'react';

const WORD_EMOJI_MAP: Record<string, string[]> = {
  happy: ['😊','😄','😁','🤩','🎉'],
  birthday: ['🎂','🎉','🎁','🥳','🎈'],
  congratulations: ['🎉','👏','🏆','🥳','✨'],
  congrats: ['🎉','👏','🏆','🥳'],
  'good job': ['👍','👏','🔥','💪'],
  'well done': ['👏','🔥','💪','🎉'],
  love: ['❤️','💖','😍','💘','💕'],
  thank: ['🙏','❤️','😊','💖'],
  thanks: ['🙏','❤️','😊','💖'],
  sorry: ['😔','🙏','😢','💔'],
  sad: ['😢','😞','😔','😭'],
  angry: ['😤','😡','😠','💢'],
  funny: ['😂','🤣','😆','💀'],
  lol: ['😂','🤣','💀'],
  cool: ['😎','🔥','✨','💯'],
  amazing: ['🤩','🔥','✨','💯','👏'],
  awesome: ['🔥','✨','💯','🙌'],
  great: ['👍','🔥','👏','💯'],
  good: ['👍','😊','✨'],
  bad: ['👎','😔','😞'],
  hello: ['👋','😊','🤗'],
  hi: ['👋','😊'],
  bye: ['👋','😢','💕'],
  goodnight: ['🌙','😴','💤','✨'],
  'good morning': ['☀️','🌅','☕','😊'],
  party: ['🎉','🥳','🎊','🍾'],
  fire: ['🔥','🚀','💥'],
  food: ['🍕','🍔','😋','🤤'],
  rain: ['🌧️','☔','💧'],
  sun: ['☀️','🌞','😎'],
  tired: ['😴','😪','🥱','💤'],
  sick: ['🤒','🤢','😷','🤕'],
  excited: ['🤩','🎉','🔥','😆'],
  scared: ['😱','😨','👻','😰'],
  cry: ['😢','😭','💔'],
  'new year': ['🎆','🎇','🎉','🥳','✨'],
  christmas: ['🎄','🎅','🎁','❄️','⭐'],
  valentine: ['❤️','💕','🌹','💘','😍'],
  halloween: ['🎃','👻','🦇','💀','🕷️'],
  win: ['🏆','🥇','🎉','💪'],
  money: ['💰','💵','🤑','💸'],
  music: ['🎵','🎶','🎸','🎤'],
  travel: ['✈️','🌍','🗺️','🏖️'],
  miss: ['😢','💔','🥺','💕'],
  hug: ['🤗','🫂','💕','❤️'],
};

interface SmartEmojiSuggestionsProps {
  text: string;
  onSelect: (emoji: string) => void;
}

const SmartEmojiSuggestions: React.FC<SmartEmojiSuggestionsProps> = ({ text, onSelect }) => {
  const suggestions = useMemo(() => {
    if (!text || text.length < 2) return [];
    const lower = text.toLowerCase();
    const found = new Set<string>();

    for (const [keyword, emojis] of Object.entries(WORD_EMOJI_MAP)) {
      if (lower.includes(keyword)) {
        emojis.forEach(e => found.add(e));
      }
    }
    return Array.from(found).slice(0, 6);
  }, [text]);

  if (suggestions.length === 0) return null;

  return (
    <div className="flex items-center gap-1 px-2 py-1 border-t border-border bg-card/80">
      <span className="text-[10px] text-muted-foreground mr-1">Suggestions:</span>
      {suggestions.map(emoji => (
        <button
          key={emoji}
          onClick={() => onSelect(emoji)}
          className="text-lg hover:scale-125 active:scale-90 transition-transform"
        >
          {emoji}
        </button>
      ))}
    </div>
  );
};

export default SmartEmojiSuggestions;
