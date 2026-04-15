import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { saveGameScore } from '@/lib/api';

const COLORS = [
  { name: 'Red', value: 'bg-red-500', text: 'text-red-500' },
  { name: 'Blue', value: 'bg-blue-500', text: 'text-blue-500' },
  { name: 'Green', value: 'bg-green-500', text: 'text-green-500' },
  { name: 'Yellow', value: 'bg-yellow-500', text: 'text-yellow-500' },
  { name: 'Purple', value: 'bg-purple-500', text: 'text-purple-500' },
  { name: 'Orange', value: 'bg-orange-500', text: 'text-orange-500' },
];

const ColorMatch = () => {
  const { user } = useAuth();
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [displayColor, setDisplayColor] = useState(0);
  const [textColor, setTextColor] = useState(0);
  const [options, setOptions] = useState<number[]>([]);

  const generateRound = useCallback(() => {
    const text = Math.floor(Math.random() * COLORS.length);
    const display = Math.floor(Math.random() * COLORS.length);
    const correctAnswer = display; // The display color is what we're asking about
    const opts = [correctAnswer];
    while (opts.length < 4) {
      const r = Math.floor(Math.random() * COLORS.length);
      if (!opts.includes(r)) opts.push(r);
    }
    // Shuffle options
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    setDisplayColor(display);
    setTextColor(text);
    setOptions(opts);
  }, []);

  const start = () => {
    setScore(0);
    setTimeLeft(20);
    setRunning(true);
    setGameOver(false);
    generateRound();
  };

  useEffect(() => {
    if (!running || timeLeft <= 0) return;
    const t = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(t);
  }, [running, timeLeft]);

  useEffect(() => {
    if (timeLeft <= 0 && running) {
      setRunning(false);
      setGameOver(true);
      if (user && score > 0) saveGameScore(user.id, 'color-match', score);
    }
  }, [timeLeft, running, user, score]);

  const handleAnswer = (colorIdx: number) => {
    if (colorIdx === displayColor) {
      setScore(s => s + 10);
      setTimeLeft(t => Math.min(t + 2, 30));
    } else {
      setTimeLeft(t => Math.max(t - 3, 0));
    }
    generateRound();
  };

  return (
    <Card className="max-w-sm mx-auto shadow-card">
      <CardHeader><CardTitle className="font-display text-center">Color Match 🎨</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {!running && !gameOver && <Button onClick={start} className="w-full gradient-primary text-primary-foreground">Start</Button>}
        {gameOver && (
          <div className="text-center space-y-3">
            <p className="text-xl font-bold text-foreground">Score: {score}</p>
            <Button onClick={start} className="w-full">Play Again</Button>
          </div>
        )}
        {running && (
          <>
            <div className="flex justify-between text-sm font-semibold">
              <span className="text-foreground">Score: {score}</span>
              <span className={`${timeLeft <= 5 ? 'text-destructive animate-pulse' : 'text-foreground'}`}>⏱ {timeLeft}s</span>
            </div>
            <div className="text-center py-6">
              <p className="text-xs text-muted-foreground mb-2">What COLOR is the text displayed in?</p>
              <p className={`text-4xl font-black ${COLORS[displayColor].text}`}>
                {COLORS[textColor].name}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {options.map(idx => (
                <Button key={idx} onClick={() => handleAnswer(idx)} variant="outline" className="h-12">
                  <div className={`w-5 h-5 rounded-full ${COLORS[idx].value} mr-2`} />
                  {COLORS[idx].name}
                </Button>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default ColorMatch;
