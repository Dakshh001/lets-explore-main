import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { saveGameScore } from '@/lib/api';

const SIZE = 4;
const shuffle = (): number[] => {
  let arr = Array.from({ length: SIZE * SIZE }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
};

const SlidingPuzzle = () => {
  const { user } = useAuth();
  const [tiles, setTiles] = useState<number[]>(shuffle);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  const handleClick = useCallback((idx: number) => {
    if (won) return;
    const emptyIdx = tiles.indexOf(0);
    const r1 = Math.floor(idx / SIZE), c1 = idx % SIZE;
    const r2 = Math.floor(emptyIdx / SIZE), c2 = emptyIdx % SIZE;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
    const newTiles = [...tiles];
    [newTiles[idx], newTiles[emptyIdx]] = [newTiles[emptyIdx], newTiles[idx]];
    setTiles(newTiles);
    setMoves(m => m + 1);
    if (newTiles.every((t, i) => t === (i + 1) % (SIZE * SIZE))) {
      setWon(true);
      if (user) saveGameScore(user.id, 'sliding-puzzle', Math.max(100 - moves, 10));
    }
  }, [tiles, won, moves, user]);

  return (
    <Card className="max-w-xs mx-auto shadow-card">
      <CardHeader><CardTitle className="font-display text-center">{won ? '🎉 Solved!' : 'Sliding Puzzle'}</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <p className="text-center text-sm text-muted-foreground">Moves: {moves}</p>
        <div className="grid grid-cols-4 gap-1 max-w-[240px] mx-auto">
          {tiles.map((tile, i) => (
            <button key={i} onClick={() => handleClick(i)}
              className={`aspect-square rounded-lg text-lg font-bold flex items-center justify-center transition-all ${
                tile === 0 ? 'bg-transparent' : 'bg-primary text-primary-foreground hover:opacity-80 shadow-md'
              }`}>
              {tile || ''}
            </button>
          ))}
        </div>
        <Button onClick={() => { setTiles(shuffle()); setMoves(0); setWon(false); }} variant="outline" className="w-full">Shuffle</Button>
      </CardContent>
    </Card>
  );
};

export default SlidingPuzzle;
