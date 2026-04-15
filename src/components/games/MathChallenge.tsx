import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { saveGameScore } from '@/lib/api';

type Op = '+' | '-' | '×' | '÷';

const MathChallenge = () => {
  const { user } = useAuth();
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [timeLimit, setTimeLimit] = useState(60);
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [question, setQuestion] = useState({ a: 0, b: 0, op: '+' as Op, answer: 0 });
  const [userAnswer, setUserAnswer] = useState('');
  const [gameOver, setGameOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const generateQuestion = () => {
    const ops: Op[] = difficulty === 'easy' ? ['+', '-'] : difficulty === 'medium' ? ['+', '-', '×'] : ['+', '-', '×', '÷'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    const max = difficulty === 'easy' ? 20 : difficulty === 'medium' ? 50 : 100;
    let a = Math.floor(Math.random() * max) + 1;
    let b = Math.floor(Math.random() * max) + 1;
    let answer: number;

    switch (op) {
      case '+': answer = a + b; break;
      case '-': if (b > a) [a, b] = [b, a]; answer = a - b; break;
      case '×': b = Math.floor(Math.random() * 12) + 1; answer = a * b; break;
      case '÷': b = Math.floor(Math.random() * 12) + 1; a = b * (Math.floor(Math.random() * 12) + 1); answer = a / b; break;
      default: answer = 0;
    }
    setQuestion({ a, b, op, answer });
    setUserAnswer('');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const startGame = () => {
    setPlaying(true);
    setGameOver(false);
    setScore(0);
    setTimeLeft(timeLimit);
    generateQuestion();
  };

  useEffect(() => {
    if (!playing || gameOver) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setGameOver(true);
          setPlaying(false);
          if (user) saveGameScore(user.id, 'math-challenge', score);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [playing, gameOver]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parseInt(userAnswer) === question.answer) {
      setScore(prev => prev + 1);
    }
    generateQuestion();
  };

  if (!playing && !gameOver) {
    return (
      <Card className="max-w-sm mx-auto shadow-card">
        <CardHeader><CardTitle className="font-display text-center">Math Challenge</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">Difficulty</label>
            <Select value={difficulty} onValueChange={(v: any) => setDifficulty(v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="easy">Easy</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="hard">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">Time (seconds)</label>
            <Select value={String(timeLimit)} onValueChange={v => setTimeLimit(Number(v))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="30">30s</SelectItem>
                <SelectItem value="60">60s</SelectItem>
                <SelectItem value="120">120s</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={startGame} className="w-full gradient-primary text-primary-foreground">Start</Button>
        </CardContent>
      </Card>
    );
  }

  if (gameOver) {
    return (
      <Card className="max-w-sm mx-auto shadow-card">
        <CardHeader><CardTitle className="font-display text-center">Time's Up!</CardTitle></CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-4xl font-bold text-primary">{score}</p>
          <p className="text-muted-foreground">correct answers</p>
          <Button onClick={startGame} className="w-full">Play Again</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-sm mx-auto shadow-card">
      <CardHeader>
        <div className="flex justify-between items-center">
          <span className="text-sm text-muted-foreground">Score: <span className="text-primary font-bold">{score}</span></span>
          <span className="text-sm text-muted-foreground">Time: <span className={`font-bold ${timeLeft <= 10 ? 'text-accent' : 'text-primary'}`}>{timeLeft}s</span></span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-center mb-6">
          <p className="text-3xl font-display font-bold text-foreground">{question.a} {question.op} {question.b} = ?</p>
        </div>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input ref={inputRef} type="number" value={userAnswer} onChange={e => setUserAnswer(e.target.value)} placeholder="Answer" autoFocus />
          <Button type="submit">Submit</Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default MathChallenge;
