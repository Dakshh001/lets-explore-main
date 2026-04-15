import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { saveGameScore } from '@/lib/api';

const ROWS = 8, COLS = 8, MINES = 10;

interface Cell { mine: boolean; revealed: boolean; flagged: boolean; adjacent: number; }

const createBoard = (): Cell[][] => {
  const b: Cell[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => ({ mine: false, revealed: false, flagged: false, adjacent: 0 }))
  );
  let placed = 0;
  while (placed < MINES) {
    const r = Math.floor(Math.random() * ROWS), c = Math.floor(Math.random() * COLS);
    if (!b[r][c].mine) { b[r][c].mine = true; placed++; }
  }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (b[r][c].mine) continue;
    let count = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (b[r + dr]?.[c + dc]?.mine) count++;
    }
    b[r][c].adjacent = count;
  }
  return b;
};

const Minesweeper = () => {
  const { user } = useAuth();
  const [board, setBoard] = useState<Cell[][]>(createBoard);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [flagMode, setFlagMode] = useState(false);

  const reveal = useCallback((r: number, c: number, b: Cell[][]) => {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS || b[r][c].revealed || b[r][c].flagged) return;
    b[r][c].revealed = true;
    if (b[r][c].adjacent === 0 && !b[r][c].mine) {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) reveal(r + dr, c + dc, b);
    }
  }, []);

  const handleClick = (r: number, c: number) => {
    if (gameOver || won) return;
    const nb = board.map(row => row.map(cell => ({ ...cell })));
    if (flagMode) {
      if (!nb[r][c].revealed) nb[r][c].flagged = !nb[r][c].flagged;
      setBoard(nb);
      return;
    }
    if (nb[r][c].flagged) return;
    if (nb[r][c].mine) {
      nb.forEach(row => row.forEach(cell => { cell.revealed = true; }));
      setBoard(nb);
      setGameOver(true);
      return;
    }
    reveal(r, c, nb);
    setBoard(nb);
    const unrevealed = nb.flat().filter(c => !c.revealed && !c.mine).length;
    if (unrevealed === 0) {
      setWon(true);
      if (user) saveGameScore(user.id, 'minesweeper', 30);
    }
  };

  return (
    <Card className="max-w-sm mx-auto shadow-card">
      <CardHeader><CardTitle className="font-display text-center">{won ? '🎉 You Win!' : gameOver ? '💥 Game Over!' : 'Minesweeper'}</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-between items-center">
          <span className="text-sm text-muted-foreground">💣 {MINES}</span>
          <Button size="sm" variant={flagMode ? 'default' : 'outline'} onClick={() => setFlagMode(!flagMode)}>🚩 Flag</Button>
        </div>
        <div className="mx-auto" style={{ width: 'fit-content' }}>
          {board.map((row, ri) => (
            <div key={ri} className="flex">
              {row.map((cell, ci) => (
                <button key={ci} onClick={() => handleClick(ri, ci)}
                  className={`w-8 h-8 text-xs font-bold border border-border flex items-center justify-center transition-all ${
                    cell.revealed ? (cell.mine ? 'bg-destructive/20' : 'bg-muted') : 'bg-secondary hover:bg-accent'
                  }`}>
                  {cell.revealed ? (cell.mine ? '💣' : cell.adjacent || '') : (cell.flagged ? '🚩' : '')}
                </button>
              ))}
            </div>
          ))}
        </div>
        <Button onClick={() => { setBoard(createBoard()); setGameOver(false); setWon(false); }} variant="outline" className="w-full">New Game</Button>
      </CardContent>
    </Card>
  );
};

export default Minesweeper;
