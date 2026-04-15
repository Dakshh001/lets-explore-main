import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { saveGameScore } from '@/lib/api';

const GRID = 9;
const GAME_TIME = 30;

const WhackAMole = () => {
  const { user } = useAuth();
  const [moles, setMoles] = useState<boolean[]>(Array(GRID).fill(false));
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_TIME);
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [highScore, setHighScore] = useState(0);
  const [whacked, setWhacked] = useState<number | null>(null);

  const start = () => {
    setScore(0);
    setTimeLeft(GAME_TIME);
    setRunning(true);
    setGameOver(false);
    setMoles(Array(GRID).fill(false));
  };

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    const spawn = setInterval(() => {
      setMoles(prev => {
        const next = Array(GRID).fill(false);
        const count = 1 + Math.floor(Math.random() * 2);
        for (let i = 0; i < count; i++) {
          next[Math.floor(Math.random() * GRID)] = true;
        }
        return next;
      });
    }, 800);
    return () => clearInterval(spawn);
  }, [running]);

  useEffect(() => {
    if (timeLeft <= 0 && running) {
      setRunning(false);
      setGameOver(true);
      if (score > highScore) setHighScore(score);
      if (user && score > 0) saveGameScore(user.id, 'whack-a-mole', score);
    }
  }, [timeLeft, running, score, highScore, user]);

  const whack = (idx: number) => {
    if (!running || !moles[idx]) return;
    setWhacked(idx);
    setTimeout(() => setWhacked(null), 150);
    setMoles(prev => { const n = [...prev]; n[idx] = false; return n; });
    setScore(s => s + 10);
  };

  return (
    <Card className="max-w-sm mx-auto shadow-card">
      <CardHeader><CardTitle className="font-display text-center">Whack-a-Mole 🔨</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {!running && !gameOver && <Button onClick={start} className="w-full gradient-primary text-primary-foreground">Start Game</Button>}
        {gameOver && (
          <div className="text-center space-y-3">
            <p className="text-2xl font-bold text-foreground">Score: {score}</p>
            <p className="text-sm text-muted-foreground">Best: {highScore}</p>
            <Button onClick={start} className="w-full">Play Again</Button>
          </div>
        )}
        {(running || gameOver) && (
          <>
            {running && (
              <div className="flex justify-between text-sm font-semibold">
                <span className="text-foreground">Score: {score}</span>
                <span className={`${timeLeft <= 5 ? 'text-destructive animate-pulse' : 'text-foreground'}`}>⏱ {timeLeft}s</span>
              </div>
            )}
            <div className="grid grid-cols-3 gap-2 max-w-[240px] mx-auto">
              {moles.map((hasMole, i) => (
                <button
                  key={i}
                  onClick={() => whack(i)}
                  className={`aspect-square rounded-xl border-2 border-border flex items-center justify-center text-3xl transition-all ${
                    whacked === i ? 'bg-yellow-300 scale-90' : hasMole ? 'bg-amber-100 dark:bg-amber-900/30 hover:scale-95 cursor-pointer' : 'bg-secondary'
                  }`}
                >
                  {hasMole ? '🐹' : '🕳️'}
                </button>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default WhackAMole;
