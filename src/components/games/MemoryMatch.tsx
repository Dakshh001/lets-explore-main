import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useGameLevel } from '@/hooks/useGameLevel';
import GameLevelBadge from './GameLevelBadge';
import GameRewards from './GameRewards';
import GameLeaderboard from './GameLeaderboard';
import { Trophy } from 'lucide-react';

const emojis = ['🎮', '🎯', '🎲', '🎪', '🎭', '🎨', '🎬', '🎸', '🎹', '🎻', '🎷', '🎺'];

interface CardType { id: number; emoji: string; flipped: boolean; matched: boolean; }

const MemoryMatch = () => {
  const { user } = useAuth();
  const { progress, currentLevel, difficulty, submitScore, lastReward, setLastReward } = useGameLevel('memory-match');
  const [cards, setCards] = useState<CardType[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [pairs, setPairs] = useState(6);
  const [won, setWon] = useState(false);
  const [locked, setLocked] = useState(false);
  const [startTime, setStartTime] = useState(0);
  const [started, setStarted] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  // Scale pairs with level
  const levelPairs = Math.min(12, 4 + Math.floor((currentLevel - 1) / 2));

  const initGame = (pairCount: number) => {
    const selected = emojis.slice(0, pairCount);
    const deck = [...selected, ...selected]
      .map((emoji, i) => ({ id: i, emoji, flipped: false, matched: false }))
      .sort(() => Math.random() - 0.5);
    setCards(deck);
    setFlipped([]);
    setMoves(0);
    setWon(false);
    setLocked(false);
    setStartTime(Date.now());
    setStarted(true);
  };

  const handleFlip = (id: number) => {
    if (locked) return;
    const card = cards[id];
    if (card.flipped || card.matched) return;
    if (flipped.length === 1 && flipped[0] === id) return;

    const newCards = [...cards];
    newCards[id] = { ...newCards[id], flipped: true };
    setCards(newCards);

    if (flipped.length === 0) {
      setFlipped([id]);
    } else {
      setMoves(m => m + 1);
      setLocked(true);
      const firstId = flipped[0];
      if (newCards[firstId].emoji === newCards[id].emoji) {
        newCards[firstId] = { ...newCards[firstId], matched: true };
        newCards[id] = { ...newCards[id], matched: true };
        setCards(newCards);
        setFlipped([]);
        setLocked(false);
        if (newCards.every(c => c.matched)) {
          setWon(true);
          const seconds = Math.floor((Date.now() - startTime) / 1000);
          const score = Math.max(Math.round((1000 - moves * 10 - seconds * 2) * difficulty.scoreMultiplier), 100);
          submitScore(score, true);
        }
      } else {
        // Flip-back delay shortens at higher levels
        const delay = Math.max(400, 800 - (currentLevel - 1) * 50);
        setTimeout(() => {
          const reset = [...newCards];
          reset[firstId] = { ...reset[firstId], flipped: false };
          reset[id] = { ...reset[id], flipped: false };
          setCards(reset);
          setFlipped([]);
          setLocked(false);
        }, delay);
      }
    }
  };

  if (!started) {
    return (
      <Card className="max-w-sm mx-auto shadow-card">
        <CardHeader>
          <CardTitle className="font-display text-center">Memory Match</CardTitle>
          {progress && <GameLevelBadge level={progress.level} xp={progress.xp} gamesPlayed={progress.games_played} gamesWon={progress.games_won} />}
        </CardHeader>
        <CardContent className="space-y-3">
          <Button onClick={() => { setPairs(4); initGame(4); }} className="w-full" variant="outline">Easy (4 pairs)</Button>
          <Button onClick={() => { setPairs(6); initGame(6); }} className="w-full" variant="outline">Medium (6 pairs)</Button>
          <Button onClick={() => { setPairs(Math.min(12, 8 + Math.floor((currentLevel - 1) / 2))); initGame(Math.min(12, 8 + Math.floor((currentLevel - 1) / 2))); }} className="w-full gradient-primary text-primary-foreground">
            Hard ({Math.min(12, 8 + Math.floor((currentLevel - 1) / 2))} pairs)
          </Button>
          <Button variant="ghost" className="w-full" onClick={() => setShowLeaderboard(!showLeaderboard)}>
            <Trophy className="w-4 h-4 mr-1" /> Leaderboard
          </Button>
          {showLeaderboard && <GameLeaderboard gameName="memory-match" />}
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {lastReward && <GameRewards reward={lastReward} onDismiss={() => setLastReward(null)} />}
      <Card className="max-w-md mx-auto shadow-card">
        <CardHeader>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Moves: <span className="text-primary font-bold">{moves}</span></span>
            <div className="flex items-center gap-2">
              {won && <span className="text-sm font-bold text-primary">🎉 You Won!</span>}
              <Button size="icon" variant="ghost" className="w-7 h-7" onClick={() => setShowLeaderboard(!showLeaderboard)}>
                <Trophy className="w-4 h-4" />
              </Button>
            </div>
          </div>
          {progress && <GameLevelBadge level={progress.level} xp={progress.xp} />}
        </CardHeader>
        <CardContent className="space-y-4">
          {showLeaderboard ? (
            <GameLeaderboard gameName="memory-match" onClose={() => setShowLeaderboard(false)} />
          ) : (
            <>
              <div className={`grid gap-2 ${pairs <= 4 ? 'grid-cols-4' : pairs <= 6 ? 'grid-cols-4' : pairs <= 8 ? 'grid-cols-4' : 'grid-cols-6'}`}>
                {cards.map((card, i) => (
                  <button
                    key={card.id}
                    onClick={() => handleFlip(i)}
                    className={`aspect-square rounded-lg text-2xl flex items-center justify-center transition-all duration-300 ${
                      card.flipped || card.matched ? 'bg-primary/20 scale-100' : 'bg-secondary hover:bg-muted scale-100 hover:scale-105'
                    } ${card.matched ? 'opacity-60' : ''}`}
                  >
                    {card.flipped || card.matched ? card.emoji : '?'}
                  </button>
                ))}
              </div>
              <Button onClick={() => initGame(pairs)} variant="outline" className="w-full">Reset</Button>
              <Button onClick={() => setStarted(false)} variant="ghost" className="w-full text-xs">Back to Menu</Button>
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
};

export default MemoryMatch;
