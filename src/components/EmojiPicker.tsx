import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Search, Clock, Smile, Heart, Dog, Coffee, Plane, Gamepad2, Lightbulb, Hash, Flag, Sticker } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const EMOJI_DATA: Record<string, { icon: React.ReactNode; label: string; emojis: string[] }> = {
  smileys: {
    icon: <Smile className="w-4 h-4" />,
    label: 'Smileys & Emotions',
    emojis: [
      '😀','😃','😄','😁','😆','😅','🤣','😂','🙂','🙃','😉','😊','😇','🥰','😍','🤩',
      '😘','😗','😚','😙','🥲','😋','😛','😜','🤪','😝','🤑','🤗','🤭','🤫','🤔','🫡',
      '🤐','🤨','😐','😑','😶','🫥','😏','😒','🙄','😬','🤥','😌','😔','😪','🤤','😴',
      '😷','🤒','🤕','🤢','🤮','🥵','🥶','🥴','😵','🤯','🤠','🥳','🥸','😎','🤓','🧐',
      '😕','🫤','😟','🙁','😮','😯','😲','😳','🥺','🥹','😦','😧','😨','😰','😥','😢',
      '😭','😱','😖','😣','😞','😓','😩','😫','🥱','😤','😡','😠','🤬','😈','👿','💀',
      '☠️','💩','🤡','👹','👺','👻','👽','👾','🤖','😺','😸','😹','😻','😼','😽','🙀',
      '😿','😾','🫶','❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞',
      '💓','💗','💖','💘','💝','💟','♥️','🔥','💥','✨','🌟','⭐','💫','💯',
    ],
  },
  people: {
    icon: <Heart className="w-4 h-4" />,
    label: 'People & Gestures',
    emojis: [
      '👋','🤚','🖐️','✋','🖖','🫱','🫲','🫳','🫴','👌','🤌','🤏','✌️','🤞','🫰',
      '🤟','🤘','🤙','👈','👉','👆','🖕','👇','☝️','🫵','👍','👎','✊','👊','🤛','🤜',
      '👏','🙌','🫶','👐','🤲','🤝','🙏','✍️','💅','🤳','💪','🦾','🦿','🦵','🦶',
      '👂','🦻','👃','🧠','🫀','🫁','🦷','🦴','👀','👁️','👅','👄','🫦','💋',
      '👶','🧒','👦','👧','🧑','👱','👨','🧔','👩','🧓','👴','👵','🙍','🙎','🙅',
      '🙆','💁','🙋','🧏','🙇','🤦','🤷','💆','💇','🚶','🧍','🧎','🏃','💃','🕺',
    ],
  },
  animals: {
    icon: <Dog className="w-4 h-4" />,
    label: 'Animals & Nature',
    emojis: [
      '🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐻‍❄️','🐨','🐯','🦁','🐮','🐷','🐽',
      '🐸','🐵','🙈','🙉','🙊','🐒','🐔','🐧','🐦','🐤','🐣','🐥','🦆','🦅','🦉',
      '🦇','🐺','🐗','🐴','🦄','🐝','🪱','🐛','🦋','🐌','🐞','🐜','🪰','🪲','🪳',
      '🦟','🦗','🕷️','🦂','🐢','🐍','🦎','🦖','🦕','🐙','🦑','🦐','🦞','🦀','🐡',
      '🐠','🐟','🐬','🐳','🐋','🦈','🐊','🐅','🐆','🦓','🦍','🦧','🐘','🦛','🦏',
      '🌸','🌺','🌻','🌼','🌷','🌹','🥀','💐','🌿','☘️','🍀','🍃','🍂','🍁','🌾',
      '🌵','🌴','🌳','🌲','🏔️','🌋','🏞️','🌊','🌈','☀️','🌤️','⛅','🌥️','🌦️','🌧️',
    ],
  },
  food: {
    icon: <Coffee className="w-4 h-4" />,
    label: 'Food & Drinks',
    emojis: [
      '🍏','🍎','🍐','🍊','🍋','🍌','🍉','🍇','🍓','🫐','🍈','🍒','🍑','🥭','🍍',
      '🥥','🥝','🍅','🍆','🥑','🫛','🥦','🥬','🥒','🌶️','🫑','🌽','🥕','🫒','🧄',
      '🧅','🥔','🍠','🫘','🥐','🥖','🫓','🥨','🥯','🍞','🧀','🥚','🍳','🧈','🥞',
      '🧇','🥓','🥩','🍗','🍖','🦴','🌭','🍔','🍟','🍕','🫔','🌮','🌯','🫔','🥙',
      '🧆','🥗','🥘','🫕','🍝','🍜','🍲','🍛','🍣','🍱','🥟','🦪','🍤','🍙','🍚',
      '☕','🍵','🫖','🧋','🥤','🧃','🍶','🍺','🍻','🥂','🍷','🥃','🍸','🍹','🧉','🍾',
    ],
  },
  travel: {
    icon: <Plane className="w-4 h-4" />,
    label: 'Travel & Places',
    emojis: [
      '🚗','🚕','🚙','🚌','🚎','🏎️','🚓','🚑','🚒','🚐','🛻','🚚','🚛','🚜','🛵',
      '🏍️','🛺','🚲','🛴','🛹','🛼','🚁','✈️','🛩️','🚀','🛸','🚢','⛵','🛶','🚤',
      '🗺️','🧭','🏔️','🌋','🗻','🏕️','🏖️','🏜️','🏝️','🏞️','🏟️','🏛️','🏗️','🧱','🪨',
      '🏘️','🏚️','🏠','🏡','🏢','🏣','🏤','🏥','🏦','🏨','🏩','🏪','🏫','🏬','🏭',
      '🗼','🗽','⛪','🕌','🛕','🕍','⛩️','🕋','⛲','⛺','🌁','🌃','🏙️','🌄','🌅',
      '🌆','🌇','🌉','♨️','🎠','🛝','🎡','🎢','💈','🎪','🎭','🖼️','🎨',
    ],
  },
  activities: {
    icon: <Gamepad2 className="w-4 h-4" />,
    label: 'Activities & Sports',
    emojis: [
      '⚽','🏀','🏈','⚾','🥎','🎾','🏐','🏉','🥏','🎱','🪀','🏓','🏸','🏒','🏑',
      '🥍','🏏','🪃','🥅','⛳','🪁','🏹','🎣','🤿','🥊','🥋','🎽','🛹','🛼','🛷',
      '⛸️','🥌','🎿','⛷️','🏂','🪂','🏋️','🤼','🤸','🤺','⛹️','🏊','🚣','🧗','🚴',
      '🏆','🥇','🥈','🥉','🏅','🎖️','🏵️','🎗️','🎫','🎟️','🎪','🎭','🎨','🎬','🎤',
      '🎧','🎼','🎹','🥁','🪘','🎷','🎺','🪗','🎸','🪕','🎻','🎲','♟️','🎯','🎳',
      '🎮','🕹️','🧩','🪅','🪩','🪆',
    ],
  },
  objects: {
    icon: <Lightbulb className="w-4 h-4" />,
    label: 'Objects & Tools',
    emojis: [
      '📱','📲','💻','⌨️','🖥️','🖨️','🖱️','🖲️','💽','💾','💿','📀','📼','📷','📸',
      '📹','🎥','📽️','🎞️','📞','☎️','📟','📠','📺','📻','🎙️','🎚️','🎛️','🧭','⏱️',
      '⏲️','⏰','🕰️','⌛','⏳','📡','🔋','🔌','💡','🔦','🕯️','🪔','🧯','🛢️','💸',
      '💵','💴','💶','💷','🪙','💰','💳','💎','⚖️','🪜','🧰','🪛','🔧','🔨','⚒️',
      '🛠️','⛏️','🪚','🔩','⚙️','🪤','🧲','🔫','💣','🧨','🪓','🔪','🗡️','⚔️','🛡️',
      '📦','📫','📬','📭','📮','🏷️','📝','📄','📃','📑','🗒️','📒','📔','📕','📗','📘','📙',
    ],
  },
  symbols: {
    icon: <Hash className="w-4 h-4" />,
    label: 'Symbols',
    emojis: [
      '❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗',
      '💖','💘','💝','☮️','✝️','☪️','🕉️','☸️','✡️','🔯','🕎','☯️','☦️','🛐','⛎',
      '♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓','🆔','⚛️','🉑',
      '☢️','☣️','📴','📳','🈶','🈚','🈸','🈺','🈷️','✴️','🆚','💮','🉐','㊙️','㊗️',
      '🈴','🈵','🈹','🈲','🅰️','🅱️','🆎','🆑','🅾️','🆘','❌','⭕','🛑','⛔','📛',
      '🚫','💯','💢','♨️','🚷','🚯','🚳','🚱','🔞','📵','🚭','❗','❕','❓','❔',
      '‼️','⁉️','🔅','🔆','〽️','⚠️','🚸','🔱','⚜️','🔰','♻️','✅','🈯','💹','❇️',
      '✳️','❎','🌐','💠','Ⓜ️','🌀','💤','🏧','🚾','♿','🅿️','🛗','🈳','🈂️','🛂','🛃','🛄','🛅',
    ],
  },
  flags: {
    icon: <Flag className="w-4 h-4" />,
    label: 'Flags',
    emojis: [
      '🏁','🚩','🎌','🏴','🏳️','🏳️‍🌈','🏳️‍⚧️','🏴‍☠️',
      '🇦🇫','🇦🇱','🇩🇿','🇦🇸','🇦🇩','🇦🇴','🇦🇬','🇦🇷','🇦🇲','🇦🇺','🇦🇹','🇦🇿',
      '🇧🇸','🇧🇭','🇧🇩','🇧🇧','🇧🇾','🇧🇪','🇧🇿','🇧🇯','🇧🇹','🇧🇴','🇧🇦','🇧🇼',
      '🇧🇷','🇧🇳','🇧🇬','🇧🇫','🇧🇮','🇰🇭','🇨🇲','🇨🇦','🇨🇳','🇨🇴','🇨🇷','🇭🇷',
      '🇨🇺','🇨🇾','🇨🇿','🇩🇰','🇩🇴','🇪🇨','🇪🇬','🇸🇻','🇪🇪','🇪🇹','🇫🇯','🇫🇮',
      '🇫🇷','🇬🇦','🇬🇲','🇬🇪','🇩🇪','🇬🇭','🇬🇷','🇬🇹','🇬🇳','🇭🇹','🇭🇳','🇭🇰',
      '🇭🇺','🇮🇸','🇮🇳','🇮🇩','🇮🇷','🇮🇶','🇮🇪','🇮🇱','🇮🇹','🇯🇲','🇯🇵','🇯🇴',
      '🇰🇿','🇰🇪','🇰🇼','🇱🇧','🇱🇾','🇱🇹','🇱🇺','🇲🇾','🇲🇻','🇲🇱','🇲🇹','🇲🇽',
      '🇲🇦','🇲🇿','🇲🇲','🇳🇵','🇳🇱','🇳🇿','🇳🇬','🇰🇵','🇳🇴','🇴🇲','🇵🇰','🇵🇦',
      '🇵🇪','🇵🇭','🇵🇱','🇵🇹','🇶🇦','🇷🇴','🇷🇺','🇷🇼','🇸🇦','🇷🇸','🇸🇬','🇸🇰',
      '🇸🇮','🇿🇦','🇰🇷','🇪🇸','🇱🇰','🇸🇩','🇸🇪','🇨🇭','🇸🇾','🇹🇼','🇹🇿','🇹🇭',
      '🇹🇷','🇺🇦','🇦🇪','🇬🇧','🇺🇸','🇺🇾','🇻🇪','🇻🇳','🇾🇪','🇿🇲','🇿🇼',
    ],
  },
};

const EMOJI_KEYWORDS: Record<string, string[]> = {
  '😀': ['happy','smile','grin'],
  '😃': ['happy','smile','joy'],
  '😄': ['happy','smile','laugh'],
  '😁': ['happy','grin','teeth'],
  '😆': ['happy','laugh'],
  '😅': ['sweat','nervous','laugh'],
  '🤣': ['rofl','laugh','funny'],
  '😂': ['laugh','cry','funny','lol'],
  '🙂': ['smile','ok'],
  '😉': ['wink'],
  '😊': ['blush','happy','smile'],
  '😇': ['angel','innocent'],
  '🥰': ['love','hearts','adore'],
  '😍': ['love','heart eyes','admire'],
  '🤩': ['star','amazing','wow'],
  '😘': ['kiss','love'],
  '🥲': ['happy','tear','proud'],
  '😋': ['yummy','food','delicious'],
  '😜': ['wink','tongue','silly'],
  '🤪': ['crazy','silly','zany'],
  '🤑': ['money','rich'],
  '🤗': ['hug','love'],
  '🤔': ['think','hmm','wonder'],
  '😏': ['smirk'],
  '😒': ['unamused','bored'],
  '🙄': ['eyeroll','whatever'],
  '😌': ['relieved','calm','peace'],
  '😔': ['sad','pensive'],
  '😪': ['sleepy','tired'],
  '😴': ['sleep','zzz'],
  '🤢': ['sick','nausea'],
  '🤮': ['vomit','sick'],
  '🥵': ['hot','sweating'],
  '🥶': ['cold','freezing'],
  '🥴': ['drunk','dizzy','woozy'],
  '🤯': ['mind blown','exploding','shocked'],
  '🥳': ['party','celebrate','birthday','new year'],
  '😎': ['cool','sunglasses'],
  '🤓': ['nerd','geek'],
  '😕': ['confused'],
  '😟': ['worried'],
  '😮': ['surprised','wow'],
  '😲': ['shocked','astonished'],
  '😳': ['embarrassed','flushed'],
  '🥺': ['pleading','puppy'],
  '😢': ['sad','cry','tear'],
  '😭': ['crying','sad','sob'],
  '😱': ['scared','scream','horror'],
  '😤': ['angry','steam','frustrated'],
  '😡': ['angry','mad','rage'],
  '😠': ['angry'],
  '🤬': ['swearing','angry','cursing'],
  '💀': ['dead','skull','rip'],
  '💩': ['poop','funny'],
  '🤡': ['clown'],
  '👻': ['ghost','halloween','boo'],
  '👽': ['alien','ufo'],
  '🤖': ['robot'],
  '❤️': ['love','heart','red'],
  '🧡': ['love','heart','orange'],
  '💛': ['love','heart','yellow'],
  '💚': ['love','heart','green'],
  '💙': ['love','heart','blue'],
  '💜': ['love','heart','purple'],
  '🖤': ['love','heart','black'],
  '💔': ['broken','heart','sad'],
  '💕': ['love','hearts'],
  '💖': ['love','sparkle','heart'],
  '💘': ['love','cupid','heart'],
  '🔥': ['fire','hot','lit'],
  '💥': ['explosion','boom','crash'],
  '✨': ['sparkle','stars','magic'],
  '💯': ['hundred','perfect','score'],
  '👍': ['thumbs up','like','good','yes','ok'],
  '👎': ['thumbs down','dislike','bad','no'],
  '👏': ['clap','applause','bravo','good job','congratulations'],
  '🙌': ['celebrate','hooray','hands up'],
  '🤝': ['handshake','deal','agree'],
  '🙏': ['pray','please','thank','namaste'],
  '💪': ['strong','muscle','power','flex'],
  '🎂': ['birthday','cake','celebrate'],
  '🎉': ['party','celebrate','congratulations','new year','birthday'],
  '🎊': ['confetti','party','celebrate','new year'],
  '🎁': ['gift','present','birthday'],
  '🏆': ['trophy','winner','champion','congratulations'],
  '🥇': ['gold','first','winner'],
  '🎆': ['fireworks','new year','celebrate'],
  '🎇': ['sparkler','new year'],
  '🚀': ['rocket','launch','fast','fire'],
  '👀': ['eyes','look','see','watching'],
  '💡': ['idea','light','bulb'],
  '📌': ['pin','important'],
};

const STICKER_PACKS = {
  reactions: {
    label: '😂 Reactions',
    stickers: ['👍','👎','❤️','😂','😮','😢','😡','🔥','👏','🤯','😍','🥳','🤮','💀','🤡','🙄'],
  },
  celebrations: {
    label: '🎉 Celebrations',
    stickers: ['🎉','🎊','🥳','🎂','🎁','🎆','🎇','🏆','🥇','🏅','🍾','🥂','💐','🌟','✨','💯'],
  },
  greetings: {
    label: '👋 Greetings',
    stickers: ['👋','🤝','🫡','🙏','✌️','🤙','💋','🫶','😊','🥰','😘','💕','🌹','☀️','🌈','⭐'],
  },
  memes: {
    label: '🤡 Meme',
    stickers: ['💀','🤡','👽','🤖','👻','💩','🙈','🙉','🙊','🐸','🦄','🧢','🪦','⚰️','🗿','😈'],
  },
};

const QUICK_REACTIONS = ['👍','❤️','😂','😮','😢','😡','🔥','👏','🤯','😍'];

const RECENT_KEY = 'emoji_recent';

function getRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').slice(0, 30);
  } catch { return []; }
}

function addRecent(emoji: string) {
  const recent = getRecent().filter(e => e !== emoji);
  recent.unshift(emoji);
  localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, 30)));
}

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
  onClose?: () => void;
  showStickers?: boolean;
}

const EmojiPicker: React.FC<EmojiPickerProps> = ({ onSelect, onClose, showStickers = true }) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('smileys');
  const [recent, setRecent] = useState<string[]>(getRecent);
  const [tab, setTab] = useState<'emoji' | 'sticker'>('emoji');

  const handleSelect = useCallback((emoji: string) => {
    addRecent(emoji);
    setRecent(getRecent());
    onSelect(emoji);
  }, [onSelect]);

  const searchResults = useMemo(() => {
    if (!search.trim()) return null;
    const q = search.toLowerCase();
    const results: string[] = [];
    // Search keywords
    for (const [emoji, keywords] of Object.entries(EMOJI_KEYWORDS)) {
      if (keywords.some(k => k.includes(q)) || emoji.includes(q)) {
        results.push(emoji);
      }
    }
    // Also search all emojis directly
    if (results.length < 20) {
      for (const cat of Object.values(EMOJI_DATA)) {
        for (const e of cat.emojis) {
          if (!results.includes(e) && results.length < 40) {
            // Basic character match
          }
        }
      }
    }
    return results;
  }, [search]);

  const categories = Object.keys(EMOJI_DATA);

  return (
    <div className="w-full bg-card border-t border-border">
      {showStickers ? (
        <div className="flex border-b border-border">
          <button
            onClick={() => setTab('emoji')}
            className={`flex-1 py-2 text-xs font-semibold transition-colors ${tab === 'emoji' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground'}`}
          >
            😊 Emojis
          </button>
          <button
            onClick={() => setTab('sticker')}
            className={`flex-1 py-2 text-xs font-semibold transition-colors ${tab === 'sticker' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground'}`}
          >
            <Sticker className="w-3.5 h-3.5 inline mr-1" />
            Stickers
          </button>
        </div>
      ) : null}

      {tab === 'emoji' ? (
        <>
          {/* Search */}
          <div className="px-2 pt-2 pb-1">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search emojis..."
                className="pl-8 h-8 text-xs bg-secondary border-none"
              />
            </div>
          </div>

          {/* Category tabs */}
          {!search && (
            <div className="flex gap-0.5 px-1.5 py-1 overflow-x-auto scrollbar-hide">
              {recent.length > 0 && (
                <button
                  onClick={() => setActiveCategory('recent')}
                  className={`p-1.5 rounded-lg shrink-0 transition-colors ${activeCategory === 'recent' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-secondary'}`}
                  title="Recent"
                >
                  <Clock className="w-4 h-4" />
                </button>
              )}
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`p-1.5 rounded-lg shrink-0 transition-colors ${activeCategory === cat ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-secondary'}`}
                  title={EMOJI_DATA[cat].label}
                >
                  {EMOJI_DATA[cat].icon}
                </button>
              ))}
            </div>
          )}

          {/* Emoji grid */}
          <ScrollArea className="h-48">
            <div className="px-2 pb-2">
              {search && searchResults ? (
                <>
                  <p className="text-[10px] text-muted-foreground mb-1 px-1">
                    {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} for "{search}"
                  </p>
                  <div className="grid grid-cols-8 gap-0.5">
                    {searchResults.map(emoji => (
                      <button
                        key={emoji}
                        onClick={() => handleSelect(emoji)}
                        className="w-9 h-9 flex items-center justify-center text-xl rounded-lg hover:bg-secondary active:scale-90 transition-all"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                  {searchResults.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-6">No emojis found</p>
                  )}
                </>
              ) : activeCategory === 'recent' ? (
                <>
                  <p className="text-[10px] font-medium text-muted-foreground mb-1 px-1">Recently Used</p>
                  <div className="grid grid-cols-8 gap-0.5">
                    {recent.map((emoji, i) => (
                      <button
                        key={`${emoji}-${i}`}
                        onClick={() => handleSelect(emoji)}
                        className="w-9 h-9 flex items-center justify-center text-xl rounded-lg hover:bg-secondary active:scale-90 transition-all"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <p className="text-[10px] font-medium text-muted-foreground mb-1 px-1">
                    {EMOJI_DATA[activeCategory]?.label}
                  </p>
                  <div className="grid grid-cols-8 gap-0.5">
                    {EMOJI_DATA[activeCategory]?.emojis.map((emoji, i) => (
                      <button
                        key={`${emoji}-${i}`}
                        onClick={() => handleSelect(emoji)}
                        className="w-9 h-9 flex items-center justify-center text-xl rounded-lg hover:bg-secondary active:scale-90 transition-all"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </ScrollArea>
        </>
      ) : (
        /* Sticker tab */
        <ScrollArea className="h-56">
          <div className="p-2 space-y-3">
            {Object.entries(STICKER_PACKS).map(([key, pack]) => (
              <div key={key}>
                <p className="text-xs font-semibold text-foreground mb-1.5">{pack.label}</p>
                <div className="grid grid-cols-8 gap-1">
                  {pack.stickers.map((sticker, i) => (
                    <button
                      key={`${sticker}-${i}`}
                      onClick={() => handleSelect(sticker)}
                      className="w-9 h-9 flex items-center justify-center text-2xl rounded-xl hover:bg-secondary active:scale-75 transition-all"
                    >
                      {sticker}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
};

export { QUICK_REACTIONS, EMOJI_KEYWORDS };
export default EmojiPicker;
