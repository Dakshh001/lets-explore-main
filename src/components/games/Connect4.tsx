import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { saveGameScore } from '@/lib/api';

const ROWS = 6, COLS = 7;
type Cell = 0 | 1 | 2;

const Connect4 = () => {
  const { user } = useAuth();
  const [board, setBoard] = useState<Cell[][]>(Array.from({ length: ROWS }, () => Array(COLS).fill(0)));
  const [currentPlayer, setCurrentPlayer] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<string | null>(null);
  const [mode, setMode] = useState<'pvp' | 'pvc' | null>(null);

  const checkWin = useCallback((b: Cell[][], r: number, c: number, player: Cell): boolean => {
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (const [dr, dc] of dirs) {
      let count = 1;
      for (let d = 1; d < 4; d++) { if (b[r + dr * d]?.[c + dc * d] === player) count++; else break; }
      for (let d = 1; d < 4; d++) { if (b[r - dr * d]?.[c - dc * d] === player) count++; else break; }
      if (count >= 4) return true;
    }
    return false;
  }, []);

  const dropPiece = useCallback((col: number, player: 1 | 2, b: Cell[][]): [Cell[][], number] | null => {
    const newBoard = b.map(r => [...r]);
    for (let r = ROWS - 1; r >= 0; r--) {
      if (newBoard[r][col] === 0) { newBoard[r][col] = player; return [newBoard, r]; }
    }
    return null;
  }, []);

  const aiMove = useCallback((b: Cell[][]) => {
    // Try to win, block, or center
    for (const p of [2, 1] as Cell[]) {
      for (let c = 0; c < COLS; c++) {
        const result = dropPiece(c, p as 1 | 2, b);
        if (result && checkWin(result[0], result[1], c, p)) return c;
      }
    }
    if (b[0][3] === 0) return 3;
    const available = Array.from({ length: COLS }, (_, i) => i).filter(c => b[0][c] === 0);
    return available[Math.floor(Math.random() * available.length)];
  }, [checkWin, dropPiece]);

  const handleDrop = (col: number) => {
    if (winner) return;
    const result = dropPiece(col, currentPlayer, board);
    if (!result) return;
    const [newBoard, row] = result;
    setBoard(newBoard);
    if (checkWin(newBoard, row, col, currentPlayer)) {
      setWinner(currentPlayer === 1 ? 'Red' : 'Yellow');
      if (user && currentPlayer === 1) saveGameScore(user.id, 'connect-4', 15);
      return;
    }
    if (newBoard[0].every(c => c !== 0)) { setWinner('Draw'); return; }

    if (mode === 'pvc' && currentPlayer === 1) {
      setCurrentPlayer(2);
      setTimeout(() => {
        const aiCol = aiMove(newBoard);
        const aiResult = dropPiece(aiCol, 2, newBoard);
        if (aiResult) {
          setBoard(aiResult[0]);
          if (checkWin(aiResult[0], aiResult[1], aiCol, 2)) { setWinner('Yellow'); return; }
        }
        setCurrentPlayer(1);
      }, 400);
    } else {
      setCurrentPlayer(currentPlayer === 1 ? 2 : 1);
    }
  };

  const reset = () => { setBoard(Array.from({ length: ROWS }, () => Array(COLS).fill(0))); setCurrentPlayer(1); setWinner(null); };

  if (!mode) return (
    <Card className="max-w-sm mx-auto shadow-card">
      <CardHeader><CardTitle className="font-display text-center">Connect 4</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <Button onClick={() => setMode('pvp')} className="w-full">Player vs Player</Button>
        <Button onClick={() => setMode('pvc')} className="w-full gradient-primary text-primary-foreground">vs Computer</Button>
      </CardContent>
    </Card>
  );

  return (
    <Card className="max-w-sm mx-auto shadow-card">
      <CardHeader>
        <CardTitle className="font-display text-center">
          {winner ? (winner === 'Draw' ? "Draw!" : `${winner} Wins!`) : `${currentPlayer === 1 ? 'Red' : 'Yellow'}'s Turn`}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="bg-blue-900 rounded-xl p-2">
          {board.map((row, ri) => (
            <div key={ri} className="flex gap-1 justify-center mb-1">
              {row.map((cell, ci) => (
                <button key={ci} onClick={() => handleDrop(ci)} className="w-10 h-10 rounded-full bg-blue-950 flex items-center justify-center transition-all hover:bg-blue-800">
                  {cell > 0 && <div className={`w-8 h-8 rounded-full ${cell === 1 ? 'bg-red-500' : 'bg-yellow-400'} shadow-lg`} />}
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <Button onClick={reset} variant="outline" className="flex-1">Reset</Button>
          <Button onClick={() => { reset(); setMode(null); }} variant="ghost" className="flex-1">Mode</Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default Connect4;
