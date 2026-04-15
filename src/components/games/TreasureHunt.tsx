import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useGameLevel } from '@/hooks/useGameLevel';
import GameLevelBadge from './GameLevelBadge';
import GameRewards from './GameRewards';
import GameLeaderboard from './GameLeaderboard';
import { Trophy, MapPin, Clock, Star, Eye, Lightbulb } from 'lucide-react';

interface HiddenItem {
  id: string;
  x: number;
  y: number;
  emoji: string;
  name: string;
  found: boolean;
  clue: string;
}

interface GameLevel {
  name: string;
  theme: string;
  bgColor: string;
  items: Omit<HiddenItem, 'found'>[];
  timeLimit: number;
  gridSize: number;
}

const LEVELS: GameLevel[] = [
  {
    name: 'Park Picnic',
    theme: '🌳',
    bgColor: 'bg-green-900/30',
    timeLimit: 60,
    gridSize: 6,
    items: [
      { id: '1', x: 1, y: 2, emoji: '🔑', name: 'Golden Key', clue: 'Near the top-left area' },
      { id: '2', x: 4, y: 3, emoji: '💎', name: 'Diamond', clue: 'In the middle-right zone' },
      { id: '3', x: 2, y: 5, emoji: '🏆', name: 'Trophy', clue: 'Down low, slightly left' },
      { id: '4', x: 5, y: 1, emoji: '📿', name: 'Necklace', clue: 'Far right, up high' },
    ],
  },
  {
    name: 'City Explorer',
    theme: '🏙️',
    bgColor: 'bg-slate-800/30',
    timeLimit: 50,
    gridSize: 7,
    items: [
      { id: '1', x: 0, y: 0, emoji: '🗝️', name: 'Antique Key', clue: 'Top-left corner' },
      { id: '2', x: 6, y: 6, emoji: '💰', name: 'Gold Coins', clue: 'Bottom-right corner' },
      { id: '3', x: 3, y: 2, emoji: '📜', name: 'Ancient Map', clue: 'Center-top area' },
      { id: '4', x: 1, y: 4, emoji: '🔮', name: 'Crystal Ball', clue: 'Left side, below middle' },
      { id: '5', x: 5, y: 3, emoji: '👑', name: 'Crown', clue: 'Right of center' },
    ],
  },
  {
    name: 'Jungle Adventure',
    theme: '🌴',
    bgColor: 'bg-emerald-900/30',
    timeLimit: 45,
    gridSize: 8,
    items: [
      { id: '1', x: 2, y: 1, emoji: '🗿', name: 'Idol', clue: 'Upper-left quadrant' },
      { id: '2', x: 7, y: 5, emoji: '💎', name: 'Emerald', clue: 'Far right, lower half' },
      { id: '3', x: 4, y: 4, emoji: '🏺', name: 'Ancient Vase', clue: 'Dead center' },
      { id: '4', x: 0, y: 7, emoji: '📿', name: 'Amulet', clue: 'Bottom-left' },
      { id: '5', x: 6, y: 0, emoji: '🔱', name: 'Trident', clue: 'Top-right area' },
      { id: '6', x: 3, y: 6, emoji: '🪙', name: 'Gold Coin', clue: 'Below center' },
    ],
  },
  {
    name: 'Secret Maze',
    theme: '🏰',
    bgColor: 'bg-purple-900/30',
    timeLimit: 40,
    gridSize: 9,
    items: [
      { id: '1', x: 1, y: 1, emoji: '🗡️', name: 'Sword', clue: 'Near the entrance' },
      { id: '2', x: 8, y: 8, emoji: '🛡️', name: 'Shield', clue: 'Far corner' },
      { id: '3', x: 4, y: 2, emoji: '📖', name: 'Spell Book', clue: 'Upper middle' },
      { id: '4', x: 2, y: 6, emoji: '🧪', name: 'Potion', clue: 'Lower-left area' },
      { id: '5', x: 7, y: 3, emoji: '🔮', name: 'Orb', clue: 'Right side, upper' },
      { id: '6', x: 5, y: 7, emoji: '👑', name: 'Crown', clue: 'Below center-right' },
      { id: '7', x: 0, y: 4, emoji: '💍', name: 'Ring', clue: 'Far left, middle' },
    ],
  },
  {
    name: 'Ocean Deep',
    theme: '🌊',
    bgColor: 'bg-blue-900/30',
    timeLimit: 35,
    gridSize: 10,
    items: [
      { id: '1', x: 3, y: 2, emoji: '🐚', name: 'Pearl Shell', clue: 'Shallow waters' },
      { id: '2', x: 9, y: 1, emoji: '⚓', name: 'Anchor', clue: 'Far east, shallow' },
      { id: '3', x: 1, y: 8, emoji: '🧜', name: 'Mermaid Comb', clue: 'Deep south-west' },
      { id: '4', x: 5, y: 5, emoji: '🏴‍☠️', name: 'Pirate Flag', clue: 'Dead center' },
      { id: '5', x: 7, y: 7, emoji: '💎', name: 'Sapphire', clue: 'Deep south-east' },
      { id: '6', x: 0, y: 0, emoji: '🗺️', name: 'Treasure Map', clue: 'Surface, far west' },
      { id: '7', x: 8, y: 4, emoji: '🔱', name: 'Trident', clue: 'Eastern depths' },
      { id: '8', x: 4, y: 9, emoji: '👑', name: 'Sea Crown', clue: 'Very deep, center' },
    ],
  },
];

const TERRAIN_EMOJIS = ['🌿', '🍃', '🌸', '🪨', '🌾', '🍂', '🌻', '🪵', '🌺', '🍄'];
const CITY_EMOJIS = ['🏢', '🏠', '🏪', '🌳', '🚗', '🏥', '🏫', '🏛️', '🏗️', '⛲'];
const JUNGLE_EMOJIS = ['🌴', '🌿', '🍃', '🦜', '🐒', '🌺', '🪵', '🌻', '🍄', '🦎'];
const MAZE_EMOJIS = ['🧱', '🪨', '🕯️', '🕸️', '🦇', '🗝️', '🚪', '⛓️', '🔥', '💀'];
const OCEAN_EMOJIS = ['🐟', '🐠', '🌊', '🪸', '🐙', '🦑', '🐡', '🐬', '🪼', '🫧'];

const getThemeEmojis = (idx: number) => {
  return [TERRAIN_EMOJIS, CITY_EMOJIS, JUNGLE_EMOJIS, MAZE_EMOJIS, OCEAN_EMOJIS][idx] || TERRAIN_EMOJIS;
};

const TreasureHunt = () => {
  const { user } = useAuth();
  const { progress, currentLevel: playerLevel, difficulty, submitScore, lastReward, setLastReward } = useGameLevel('treasure-hunt');
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'won' | 'lost'>('menu');
  const [levelIdx, setLevelIdx] = useState(0);
  const [items, setItems] = useState<HiddenItem[]>([]);
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [showClue, setShowClue] = useState<string | null>(null);
  const [cluesUsed, setCluesUsed] = useState(0);
  const [revealedCells, setRevealedCells] = useState<Set<string>>(new Set());
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const timerRef = useRef<NodeJS.Timeout>();
  const terrainRef = useRef<Map<string, string>>(new Map());

  const level = LEVELS[levelIdx];
  const maxLevel = Math.min(LEVELS.length, Math.max(1, Math.ceil(playerLevel / 2)));

  const startLevel = (idx: number) => {
    const lvl = LEVELS[idx];
    setLevelIdx(idx);
    setItems(lvl.items.map(i => ({ ...i, found: false })));
    setTimeLeft(Math.round(lvl.timeLimit * difficulty.timeMultiplier));
    setScore(0);
    setCluesUsed(0);
    setRevealedCells(new Set());
    setShowClue(null);
    setGameState('playing');

    // Generate terrain
    const terrain = new Map<string, string>();
    const emojis = getThemeEmojis(idx);
    for (let y = 0; y < lvl.gridSize; y++) {
      for (let x = 0; x < lvl.gridSize; x++) {
        if (!lvl.items.some(i => i.x === x && i.y === y)) {
          terrain.set(`${x}-${y}`, emojis[Math.floor(Math.random() * emojis.length)]);
        }
      }
    }
    terrainRef.current = terrain;
  };

  useEffect(() => {
    if (gameState !== 'playing') return;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          setGameState('lost');
          submitScore(score, false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [gameState, score, submitScore]);

  const handleCellClick = (x: number, y: number) => {
    if (gameState !== 'playing') return;
    const key = `${x}-${y}`;
    if (revealedCells.has(key)) return;

    setRevealedCells(prev => new Set(prev).add(key));

    const item = items.find(i => i.x === x && i.y === y && !i.found);
    if (item) {
      const newItems = items.map(i => i.id === item.id ? { ...i, found: true } : i);
      setItems(newItems);
      const bonus = Math.round(100 * (timeLeft / level.timeLimit));
      setScore(s => s + bonus);
      setShowClue(`Found ${item.emoji} ${item.name}! +${bonus} pts`);
      setTimeout(() => setShowClue(null), 1500);

      if (newItems.every(i => i.found)) {
        const finalScore = Math.round((score + bonus + timeLeft * 5) * difficulty.scoreMultiplier);
        setGameState('won');
        submitScore(finalScore, true);
      }
    }
  };

  const useClue = () => {
    const unfound = items.find(i => !i.found);
    if (!unfound) return;
    setShowClue(`💡 ${unfound.name}: ${unfound.clue}`);
    setCluesUsed(c => c + 1);
    setScore(s => Math.max(0, s - 20));
    setTimeout(() => setShowClue(null), 3000);
  };

  if (gameState === 'menu' || showLeaderboard) {
    return (
      <Card className="max-w-md mx-auto shadow-card">
        <CardHeader>
          <CardTitle className="font-display text-center">🗺️ Treasure Hunt</CardTitle>
          {progress && <GameLevelBadge level={progress.level} xp={progress.xp} gamesPlayed={progress.games_played} gamesWon={progress.games_won} />}
        </CardHeader>
        <CardContent className="space-y-3">
          {showLeaderboard ? (
            <GameLeaderboard gameName="treasure-hunt" onClose={() => setShowLeaderboard(false)} />
          ) : (
            <>
              <p className="text-xs text-center text-muted-foreground">Tap cells to find hidden treasures before time runs out!</p>
              {LEVELS.slice(0, maxLevel).map((lvl, i) => (
                <Button key={i} onClick={() => startLevel(i)} className="w-full justify-between" variant={i === 0 ? 'default' : 'outline'}>
                  <span>{lvl.theme} {lvl.name}</span>
                  <span className="text-xs opacity-70">{lvl.items.length} items • {lvl.timeLimit}s</span>
                </Button>
              ))}
              {maxLevel < LEVELS.length && (
                <p className="text-[10px] text-center text-muted-foreground">🔒 Reach level {maxLevel * 2 + 1} to unlock more maps</p>
              )}
              <Button variant="ghost" className="w-full" onClick={() => setShowLeaderboard(true)}>
                <Trophy className="w-4 h-4 mr-1" /> Leaderboard
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    );
  }

  const foundCount = items.filter(i => i.found).length;

  return (
    <>
      {lastReward && <GameRewards reward={lastReward} onDismiss={() => setLastReward(null)} />}
      <Card className="max-w-lg mx-auto shadow-card">
        <CardHeader className="pb-2">
          <div className="flex justify-between items-center">
            <CardTitle className="font-display text-base">{level.theme} {level.name}</CardTitle>
            <div className="flex items-center gap-2 text-xs">
              <span className="flex items-center gap-0.5 text-muted-foreground"><Star className="w-3 h-3 text-amber-500" />{score}</span>
              <span className={`flex items-center gap-0.5 font-mono font-bold ${timeLeft <= 10 ? 'text-destructive animate-pulse' : 'text-foreground'}`}>
                <Clock className="w-3 h-3" />{timeLeft}s
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <div className="flex-1 bg-secondary rounded-full h-2">
              <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${(foundCount / items.length) * 100}%` }} />
            </div>
            <span className="text-[10px] text-muted-foreground">{foundCount}/{items.length}</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {showClue && (
            <div className="bg-primary/10 border border-primary/30 rounded-lg px-3 py-2 text-center text-xs font-medium text-primary animate-fade-in">
              {showClue}
            </div>
          )}

          {/* Game Grid */}
          <div className={`${level.bgColor} rounded-xl p-2 border border-border`}>
            <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${level.gridSize}, 1fr)` }}>
              {Array.from({ length: level.gridSize }, (_, y) =>
                Array.from({ length: level.gridSize }, (_, x) => {
                  const key = `${x}-${y}`;
                  const revealed = revealedCells.has(key);
                  const item = items.find(i => i.x === x && i.y === y);
                  const isFound = item?.found;

                  return (
                    <button
                      key={key}
                      onClick={() => handleCellClick(x, y)}
                      disabled={gameState !== 'playing' || revealed}
                      className={`aspect-square rounded-lg flex items-center justify-center text-lg transition-all duration-200 ${
                        isFound ? 'bg-primary/20 scale-110 shadow-md' :
                        revealed ? 'bg-muted/50 opacity-50' :
                        'bg-secondary/80 hover:bg-muted hover:scale-105 cursor-pointer active:scale-95'
                      }`}
                    >
                      {isFound ? item.emoji :
                       revealed ? (terrainRef.current.get(key) || '·') :
                       <Eye className="w-3 h-3 text-muted-foreground/40" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="flex-1" onClick={useClue} disabled={gameState !== 'playing'}>
              <Lightbulb className="w-3.5 h-3.5 mr-1" /> Clue (-20pts)
            </Button>
            <Button size="sm" variant="outline" className="flex-1" onClick={() => setGameState('menu')}>
              Menu
            </Button>
          </div>

          {/* Items List */}
          <div className="flex flex-wrap gap-1.5">
            {items.map(item => (
              <span key={item.id} className={`text-xs px-2 py-0.5 rounded-full ${
                item.found ? 'bg-primary/20 text-primary line-through' : 'bg-secondary text-muted-foreground'
              }`}>
                {item.emoji} {item.name}
              </span>
            ))}
          </div>

          {(gameState === 'won' || gameState === 'lost') && (
            <div className={`text-center p-3 rounded-xl ${gameState === 'won' ? 'bg-primary/10' : 'bg-destructive/10'}`}>
              <p className="font-bold text-lg">{gameState === 'won' ? '🎉 All Treasures Found!' : '⏰ Time\'s Up!'}</p>
              <p className="text-sm text-muted-foreground">Score: {score} • Items: {foundCount}/{items.length}</p>
              <div className="flex gap-2 mt-2">
                <Button size="sm" className="flex-1" onClick={() => startLevel(levelIdx)}>Retry</Button>
                {gameState === 'won' && levelIdx < maxLevel - 1 && (
                  <Button size="sm" className="flex-1 gradient-primary text-primary-foreground" onClick={() => startLevel(levelIdx + 1)}>
                    Next Map →
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
};

export default TreasureHunt;
