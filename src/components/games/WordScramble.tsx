import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { saveGameScore } from '@/lib/api';

const WORD_LIST = [
  'ADVENTURE', 'BRILLIANT', 'COMPUTER', 'DINOSAUR', 'ELEPHANT', 'FOOTBALL', 'GEOMETRY',
  'HOSPITAL', 'INTERNET', 'JAPANESE', 'KEYBOARD', 'LANGUAGE', 'MOUNTAIN', 'NOTEBOOK',
  'ORIGINAL', 'PLATINUM', 'QUESTION', 'ROBOTICS', 'SOFTWARE', 'TREASURE', 'UMBRELLA',
];

const scramble = (word: string): string => {
  const arr = word.split('');
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.join('') === word ? scramble(word) : arr.join('');
};

const WordScramble = () => {
  const { user } = useAuth();
  const [word, setWord] = useState(() => WORD_LIST[Math.floor(Math.random() * WORD_LIST.length)]);
  const [scrambled, setScrambled] = useState('');
  const [guess, setGuess] = useState('');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const [gameActive, setGameActive] = useState(false);

  useEffect(() => {
    setScrambled(scramble(word));
  }, [word]);

  useEffect(() => {
    if (!gameActive || timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(timer);
  }, [gameActive, timeLeft]);

  useEffect(() => {
    if (timeLeft <= 0 && gameActive) {
      setGameActive(false);
      if (user && score > 0) saveGameScore(user.id, 'word-scramble', score);
    }
  }, [timeLeft, gameActive, user, score]);

  const startGame = () => {
    setGameActive(true);
    setScore(0);
    setStreak(0);
    setTimeLeft(30);
    setFeedback(null);
    nextWord();
  };

  const nextWord = () => {
    const newWord = WORD_LIST[Math.floor(Math.random() * WORD_LIST.length)];
    setWord(newWord);
    setGuess('');
    setFeedback(null);
  };

  const checkGuess = () => {
    if (guess.toUpperCase() === word) {
      setFeedback('correct');
      const points = 10 + streak * 2;
      setScore(s => s + points);
      setStreak(s => s + 1);
      setTimeLeft(t => Math.min(t + 5, 60));
      setTimeout(nextWord, 500);
    } else {
      setFeedback('wrong');
      setStreak(0);
      setTimeout(() => setFeedback(null), 800);
    }
  };

  return (
    <Card className="max-w-sm mx-auto shadow-card">
      <CardHeader><CardTitle className="font-display text-center">Word Scramble</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {!gameActive && timeLeft > 0 && (
          <Button onClick={startGame} className="w-full gradient-primary text-primary-foreground">Start Game</Button>
        )}
        {!gameActive && timeLeft <= 0 && (
          <div className="text-center space-y-3">
            <p className="text-xl font-bold text-foreground">⏰ Time's Up!</p>
            <p className="text-lg text-foreground">Score: {score}</p>
            <Button onClick={startGame} className="w-full">Play Again</Button>
          </div>
        )}
        {gameActive && (
          <>
            <div className="flex justify-between text-sm">
              <span className="text-foreground font-semibold">Score: {score}</span>
              <span className="text-foreground font-semibold">🔥 x{streak}</span>
              <span className={`font-semibold ${timeLeft <= 10 ? 'text-destructive animate-pulse' : 'text-foreground'}`}>⏱ {timeLeft}s</span>
            </div>
            <div className="text-center py-4">
              <p className="text-3xl font-mono font-bold tracking-[0.3em] text-primary">{scrambled}</p>
              <p className="text-xs text-muted-foreground mt-2">{word.length} letters</p>
            </div>
            <div className="flex gap-2">
              <Input
                value={guess}
                onChange={e => setGuess(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && checkGuess()}
                placeholder="Your guess..."
                className={`flex-1 ${feedback === 'correct' ? 'border-green-500' : feedback === 'wrong' ? 'border-destructive' : ''}`}
              />
              <Button onClick={checkGuess}>Go</Button>
            </div>
            {feedback === 'correct' && <p className="text-center text-green-500 font-bold">✅ Correct!</p>}
            {feedback === 'wrong' && <p className="text-center text-destructive font-bold">❌ Try again!</p>}
            <Button variant="ghost" size="sm" onClick={nextWord} className="w-full text-muted-foreground">Skip →</Button>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default WordScramble;
