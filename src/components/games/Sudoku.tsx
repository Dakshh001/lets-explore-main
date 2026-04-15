import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { saveGameScore } from '@/lib/api';

const generateBoard = (difficulty: 'easy' | 'medium' | 'hard'): (number | null)[][] => {
  // Generate a solved board, then remove cells
  const board: number[][] = Array(9).fill(null).map(() => Array(9).fill(0));
  
  const isValid = (b: number[][], row: number, col: number, num: number) => {
    for (let i = 0; i < 9; i++) {
      if (b[row][i] === num || b[i][col] === num) return false;
    }
    const sr = Math.floor(row / 3) * 3, sc = Math.floor(col / 3) * 3;
    for (let i = sr; i < sr + 3; i++)
      for (let j = sc; j < sc + 3; j++)
        if (b[i][j] === num) return false;
    return true;
  };

  const solve = (b: number[][]): boolean => {
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 9; c++) {
        if (b[r][c] === 0) {
          const nums = [1,2,3,4,5,6,7,8,9].sort(() => Math.random() - 0.5);
          for (const n of nums) {
            if (isValid(b, r, c, n)) {
              b[r][c] = n;
              if (solve(b)) return true;
              b[r][c] = 0;
            }
          }
          return false;
        }
      }
    return true;
  };

  solve(board);

  const remove = difficulty === 'easy' ? 35 : difficulty === 'medium' ? 45 : 55;
  const puzzle: (number | null)[][] = board.map(r => [...r]);
  let removed = 0;
  while (removed < remove) {
    const r = Math.floor(Math.random() * 9), c = Math.floor(Math.random() * 9);
    if (puzzle[r][c] !== null) { puzzle[r][c] = null; removed++; }
  }

  return puzzle;
};

const Sudoku = () => {
  const { user } = useAuth();
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | null>(null);
  const [board, setBoard] = useState<(number | null)[][]>([]);
  const [original, setOriginal] = useState<(number | null)[][]>([]);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [won, setWon] = useState(false);
  const [startTime, setStartTime] = useState(0);

  const start = (d: 'easy' | 'medium' | 'hard') => {
    setDifficulty(d);
    const b = generateBoard(d);
    setBoard(b);
    setOriginal(b.map(r => [...r]));
    setWon(false);
    setStartTime(Date.now());
  };

  const checkWin = useCallback((b: (number | null)[][]) => {
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 9; c++)
        if (!b[r][c]) return false;
    // Validate
    for (let r = 0; r < 9; r++) {
      const row = new Set(b[r]);
      if (row.size !== 9) return false;
    }
    for (let c = 0; c < 9; c++) {
      const col = new Set(b.map(r => r[c]));
      if (col.size !== 9) return false;
    }
    return true;
  }, []);

  const setCell = (num: number | null) => {
    if (!selected || won) return;
    const [r, c] = selected;
    if (original[r][c] !== null) return;
    const newBoard = board.map(row => [...row]);
    newBoard[r][c] = num;
    setBoard(newBoard);
    if (checkWin(newBoard)) {
      setWon(true);
      const seconds = Math.floor((Date.now() - startTime) / 1000);
      const score = Math.max(1000 - seconds * 2, 100);
      if (user) saveGameScore(user.id, 'sudoku', score);
    }
  };

  if (!difficulty) {
    return (
      <Card className="max-w-sm mx-auto shadow-card">
        <CardHeader><CardTitle className="font-display text-center">Sudoku</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Button onClick={() => start('easy')} className="w-full" variant="outline">Easy</Button>
          <Button onClick={() => start('medium')} className="w-full" variant="outline">Medium</Button>
          <Button onClick={() => start('hard')} className="w-full gradient-primary text-primary-foreground">Hard</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-md mx-auto shadow-card">
      <CardHeader>
        <CardTitle className="font-display text-center">{won ? '🎉 Solved!' : 'Sudoku'}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-9 gap-px bg-border rounded-lg overflow-hidden mx-auto" style={{ maxWidth: 360 }}>
          {board.map((row, r) =>
            row.map((cell, c) => (
              <button
                key={`${r}-${c}`}
                onClick={() => setSelected([r, c])}
                className={`aspect-square flex items-center justify-center text-sm font-semibold transition-colors ${
                  original[r][c] !== null ? 'bg-muted text-foreground' : 'bg-card text-primary cursor-pointer hover:bg-secondary'
                } ${selected?.[0] === r && selected?.[1] === c ? 'ring-2 ring-primary' : ''}
                  ${c % 3 === 2 && c !== 8 ? 'border-r-2 border-border' : ''}
                  ${r % 3 === 2 && r !== 8 ? 'border-b-2 border-border' : ''}
                `}
              >
                {cell || ''}
              </button>
            ))
          )}
        </div>
        <div className="grid grid-cols-9 gap-1">
          {[1,2,3,4,5,6,7,8,9].map(n => (
            <Button key={n} size="sm" variant="outline" onClick={() => setCell(n)} className="text-xs p-0">{n}</Button>
          ))}
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setCell(null)} variant="outline" className="flex-1">Clear</Button>
          <Button onClick={() => start(difficulty)} variant="outline" className="flex-1">Reset</Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default Sudoku;
