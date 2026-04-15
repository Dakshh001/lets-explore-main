import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { saveGameScore } from '@/lib/api';

const choices = ['🪨', '📄', '✂️'] as const;
const names = ['Rock', 'Paper', 'Scissors'];
const getResult = (p: number, c: number): string => {
  if (p === c) return 'Draw';
  if ((p + 1) % 3 === c) return 'Lose';
  return 'Win';
};

const RockPaperScissors = () => {
  const { user } = useAuth();
  const [playerChoice, setPlayerChoice] = useState<number | null>(null);
  const [cpuChoice, setCpuChoice] = useState<number | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [scores, setScores] = useState({ wins: 0, losses: 0, draws: 0 });
  const [animating, setAnimating] = useState(false);

  const play = (choice: number) => {
    setAnimating(true);
    setPlayerChoice(choice);
    setResult(null);
    setCpuChoice(null);
    setTimeout(() => {
      const cpu = Math.floor(Math.random() * 3);
      setCpuChoice(cpu);
      const r = getResult(choice, cpu);
      setResult(r);
      setAnimating(false);
      if (r === 'Win') {
        setScores(s => ({ ...s, wins: s.wins + 1 }));
        if (user) saveGameScore(user.id, 'rps', 5);
      } else if (r === 'Lose') setScores(s => ({ ...s, losses: s.losses + 1 }));
      else setScores(s => ({ ...s, draws: s.draws + 1 }));
    }, 600);
  };

  return (
    <Card className="max-w-sm mx-auto shadow-card">
      <CardHeader><CardTitle className="font-display text-center">Rock Paper Scissors</CardTitle></CardHeader>
      <CardContent className="space-y-6">
        <div className="flex justify-around text-sm font-semibold text-muted-foreground">
          <span className="text-green-500">W: {scores.wins}</span>
          <span>D: {scores.draws}</span>
          <span className="text-destructive">L: {scores.losses}</span>
        </div>
        <div className="flex justify-center gap-8 text-5xl min-h-[80px] items-center">
          <div className={`transition-all ${animating ? 'animate-bounce' : ''}`}>
            {playerChoice !== null ? choices[playerChoice] : '❓'}
          </div>
          <span className="text-muted-foreground text-lg">vs</span>
          <div className={`transition-all ${animating ? 'animate-bounce' : ''}`}>
            {cpuChoice !== null ? choices[cpuChoice] : '❓'}
          </div>
        </div>
        {result && (
          <p className={`text-center text-xl font-bold ${result === 'Win' ? 'text-green-500' : result === 'Lose' ? 'text-destructive' : 'text-muted-foreground'}`}>
            {result === 'Win' ? '🎉 You Win!' : result === 'Lose' ? '😢 You Lose!' : '🤝 Draw!'}
          </p>
        )}
        <div className="flex justify-center gap-3">
          {choices.map((c, i) => (
            <Button key={i} onClick={() => play(i)} disabled={animating} variant="outline"
              className="text-3xl w-16 h-16 rounded-xl hover:scale-110 transition-transform">{c}</Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default RockPaperScissors;
