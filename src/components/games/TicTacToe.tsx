import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { saveGameScore } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

type Cell = 'X' | 'O' | null;
type Mode = 'pvp' | 'pvc' | null;

const TicTacToe = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [isXTurn, setIsXTurn] = useState(true);
  const [winner, setWinner] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>(null);
  const [computerThinking, setComputerThinking] = useState(false);

  const checkWinner = useCallback((b: Cell[]): string | null => {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    for (const [a, bIdx, c] of lines) {
      if (b[a] && b[a] === b[bIdx] && b[a] === b[c]) return b[a]!;
    }
    if (b.every(c => c !== null)) return 'Draw';
    return null;
  }, []);

  const computerMove = useCallback((currentBoard: Cell[]) => {
    setComputerThinking(true);
    setTimeout(() => {
      const available = currentBoard.map((c, i) => c === null ? i : -1).filter(i => i !== -1);
      if (available.length === 0) { setComputerThinking(false); return; }

      // Simple AI: try to win, block, or random
      const tryWin = (player: Cell) => {
        const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
        for (const line of lines) {
          const vals = line.map(i => currentBoard[i]);
          const playerCount = vals.filter(v => v === player).length;
          const emptyIdx = line.find(i => currentBoard[i] === null);
          if (playerCount === 2 && emptyIdx !== undefined) return emptyIdx;
        }
        return -1;
      };

      let move = tryWin('O');
      if (move === -1) move = tryWin('X');
      if (move === -1) {
        if (currentBoard[4] === null) move = 4;
        else move = available[Math.floor(Math.random() * available.length)];
      }

      const newBoard = [...currentBoard];
      newBoard[move] = 'O';
      setBoard(newBoard);
      const result = checkWinner(newBoard);
      if (result) {
        setWinner(result);
        if (result === 'X' && user) saveGameScore(user.id, 'tic-tac-toe', 10);
      }
      setIsXTurn(true);
      setComputerThinking(false);
    }, 500);
  }, [checkWinner, user]);

  const handleClick = (i: number) => {
    if (board[i] || winner || computerThinking) return;
    if (mode === 'pvc' && !isXTurn) return;

    const newBoard = [...board];
    newBoard[i] = isXTurn ? 'X' : 'O';
    setBoard(newBoard);

    const result = checkWinner(newBoard);
    if (result) {
      setWinner(result);
      if (user) {
        if (result === 'X') saveGameScore(user.id, 'tic-tac-toe', 10);
        else if (result === 'Draw') saveGameScore(user.id, 'tic-tac-toe', 5);
      }
      return;
    }

    if (mode === 'pvc') {
      setIsXTurn(false);
      computerMove(newBoard);
    } else {
      setIsXTurn(!isXTurn);
    }
  };

  const reset = () => {
    setBoard(Array(9).fill(null));
    setIsXTurn(true);
    setWinner(null);
    setComputerThinking(false);
  };

  if (!mode) {
    return (
      <Card className="max-w-sm mx-auto shadow-card">
        <CardHeader><CardTitle className="font-display text-center">Tic Tac Toe</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Button onClick={() => setMode('pvp')} className="w-full">Player vs Player</Button>
          <Button onClick={() => setMode('pvc')} className="w-full gradient-primary text-primary-foreground">Player vs Computer</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-sm mx-auto shadow-card">
      <CardHeader>
        <CardTitle className="font-display text-center">
          {winner ? (winner === 'Draw' ? "It's a Draw!" : `${winner} Wins!`) : `${isXTurn ? 'X' : 'O'}'s Turn`}
          {computerThinking && ' (thinking...)'}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-2 max-w-[240px] mx-auto">
          {board.map((cell, i) => (
            <button
              key={i}
              onClick={() => handleClick(i)}
              disabled={!!cell || !!winner || computerThinking}
              className={`aspect-square rounded-lg text-2xl font-bold border border-border flex items-center justify-center transition-colors ${
                cell === 'X' ? 'text-primary bg-primary/10' : cell === 'O' ? 'text-accent bg-accent/10' : 'bg-secondary hover:bg-muted'
              }`}
            >
              {cell}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Button onClick={reset} variant="outline" className="flex-1">Reset</Button>
          <Button onClick={() => { reset(); setMode(null); }} variant="ghost" className="flex-1">Change Mode</Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default TicTacToe;
