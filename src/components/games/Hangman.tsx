import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { saveGameScore } from '@/lib/api';

const WORDS = ['JAVASCRIPT', 'REACT', 'PROGRAMMING', 'DEVELOPER', 'ALGORITHM', 'FUNCTION', 'DATABASE', 'COMPONENT', 'INTERFACE', 'VARIABLE', 'KEYBOARD', 'NETWORK', 'INTERNET', 'SOFTWARE', 'COMPUTER'];
const MAX_WRONG = 6;

const Hangman = () => {
  const { user } = useAuth();
  const [word, setWord] = useState(() => WORDS[Math.floor(Math.random() * WORDS.length)]);
  const [guessed, setGuessed] = useState<Set<string>>(new Set());
  const wrong = [...guessed].filter(l => !word.includes(l)).length;
  const won = [...word].every(l => guessed.has(l));
  const lost = wrong >= MAX_WRONG;

  const guess = useCallback((letter: string) => {
    if (won || lost) return;
    setGuessed(prev => new Set(prev).add(letter));
  }, [won, lost]);

  const reset = () => { setWord(WORDS[Math.floor(Math.random() * WORDS.length)]); setGuessed(new Set()); };

  if (won && user) saveGameScore(user.id, 'hangman', Math.max(20 - wrong * 3, 5));

  const hangmanParts = ['😵', '👕', '🤚', '✋', '👖', '👟'];

  return (
    <Card className="max-w-sm mx-auto shadow-card">
      <CardHeader><CardTitle className="font-display text-center">Hangman</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center text-4xl h-16 flex items-center justify-center gap-1">
          {hangmanParts.slice(0, wrong).map((p, i) => <span key={i}>{p}</span>)}
        </div>
        <p className="text-sm text-center text-muted-foreground">{wrong}/{MAX_WRONG} wrong</p>
        <div className="flex justify-center gap-2 text-2xl font-mono tracking-widest">
          {[...word].map((l, i) => (
            <span key={i} className={`border-b-2 border-foreground w-6 text-center ${guessed.has(l) || lost ? 'text-foreground' : 'text-transparent'}`}>
              {guessed.has(l) || lost ? l : '_'}
            </span>
          ))}
        </div>
        {won && <p className="text-center text-green-500 font-bold">🎉 You Won!</p>}
        {lost && <p className="text-center text-destructive font-bold">💀 Game Over! Word: {word}</p>}
        <div className="flex flex-wrap gap-1 justify-center">
          {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(l => (
            <button key={l} onClick={() => guess(l)} disabled={guessed.has(l) || won || lost}
              className={`w-8 h-8 rounded text-sm font-bold transition-all ${
                guessed.has(l) ? (word.includes(l) ? 'bg-green-500/20 text-green-500' : 'bg-destructive/20 text-destructive') : 'bg-secondary text-foreground hover:bg-primary hover:text-primary-foreground'
              }`}>{l}</button>
          ))}
        </div>
        <Button onClick={reset} variant="outline" className="w-full">New Word</Button>
      </CardContent>
    </Card>
  );
};

export default Hangman;
