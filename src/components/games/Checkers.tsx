import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { saveGameScore } from '@/lib/api';

type Piece = { player: 1 | 2; king: boolean } | null;

const initBoard = (): Piece[][] => {
  const b: Piece[][] = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) b[r][c] = { player: 2, king: false };
  for (let r = 5; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) b[r][c] = { player: 1, king: false };
  return b;
};

const Checkers = () => {
  const { user } = useAuth();
  const [board, setBoard] = useState<Piece[][]>(initBoard);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [currentPlayer, setCurrentPlayer] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<string | null>(null);

  const getValidMoves = useCallback((r: number, c: number, b: Piece[][]): [number, number][] => {
    const piece = b[r][c];
    if (!piece) return [];
    const moves: [number, number][] = [];
    const dirs = piece.king ? [-1, 1] : piece.player === 1 ? [-1] : [1];
    for (const dr of dirs) {
      for (const dc of [-1, 1]) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && !b[nr][nc]) moves.push([nr, nc]);
        const jr = r + dr * 2, jc = c + dc * 2;
        if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && !b[jr][jc] && b[nr]?.[nc] && b[nr][nc]!.player !== piece.player)
          moves.push([jr, jc]);
      }
    }
    return moves;
  }, []);

  const handleClick = (r: number, c: number) => {
    if (winner) return;
    const piece = board[r][c];
    if (selected) {
      const moves = getValidMoves(selected[0], selected[1], board);
      const move = moves.find(m => m[0] === r && m[1] === c);
      if (move) {
        const newBoard = board.map(row => row.map(p => p ? { ...p } : null));
        newBoard[r][c] = newBoard[selected[0]][selected[1]];
        newBoard[selected[0]][selected[1]] = null;
        if (Math.abs(r - selected[0]) === 2) {
          newBoard[(r + selected[0]) / 2][(c + selected[1]) / 2] = null;
        }
        if ((r === 0 && newBoard[r][c]!.player === 1) || (r === 7 && newBoard[r][c]!.player === 2))
          newBoard[r][c]!.king = true;
        setBoard(newBoard);
        const opp = currentPlayer === 1 ? 2 : 1;
        const oppPieces = newBoard.flat().filter(p => p?.player === opp);
        if (oppPieces.length === 0) {
          setWinner(currentPlayer === 1 ? 'Red' : 'Black');
          if (user && currentPlayer === 1) saveGameScore(user.id, 'checkers', 20);
        } else {
          setCurrentPlayer(opp);
        }
        setSelected(null);
        return;
      }
    }
    if (piece && piece.player === currentPlayer) setSelected([r, c]);
    else setSelected(null);
  };

  const validMoves = selected ? getValidMoves(selected[0], selected[1], board) : [];

  return (
    <Card className="max-w-sm mx-auto shadow-card">
      <CardHeader>
        <CardTitle className="font-display text-center">
          {winner ? `${winner} Wins!` : `${currentPlayer === 1 ? 'Red' : 'Black'}'s Turn`}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="mx-auto" style={{ width: 'fit-content' }}>
          {board.map((row, ri) => (
            <div key={ri} className="flex">
              {row.map((cell, ci) => {
                const isDark = (ri + ci) % 2 === 1;
                const isSelected = selected?.[0] === ri && selected?.[1] === ci;
                const isValid = validMoves.some(m => m[0] === ri && m[1] === ci);
                return (
                  <button key={ci} onClick={() => handleClick(ri, ci)}
                    className={`w-9 h-9 flex items-center justify-center ${isDark ? 'bg-amber-800' : 'bg-amber-200'} ${isSelected ? 'ring-2 ring-primary' : ''} ${isValid ? 'ring-2 ring-green-400' : ''}`}>
                    {cell && (
                      <div className={`w-7 h-7 rounded-full ${cell.player === 1 ? 'bg-red-500' : 'bg-gray-800'} ${cell.king ? 'ring-2 ring-yellow-400' : ''} shadow-md`}>
                        {cell.king && <span className="text-yellow-400 text-xs flex items-center justify-center h-full">♛</span>}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <Button onClick={() => { setBoard(initBoard()); setSelected(null); setCurrentPlayer(1); setWinner(null); }} variant="outline" className="w-full">Restart</Button>
      </CardContent>
    </Card>
  );
};

export default Checkers;
