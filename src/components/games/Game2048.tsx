import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useGameLevel } from '@/hooks/useGameLevel';
import GameLevelBadge from './GameLevelBadge';
import GameRewards from './GameRewards';
import GameLeaderboard from './GameLeaderboard';
import { Trophy } from 'lucide-react';

type Board = number[][];
const SIZE = 4;

const createEmpty = (): Board => Array(SIZE).fill(null).map(() => Array(SIZE).fill(0));

const addRandom = (board: Board): Board => {
  const empty: [number, number][] = [];
  board.forEach((row, r) => row.forEach((v, c) => { if (v === 0) empty.push([r, c]); }));
  if (empty.length === 0) return board;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const newBoard = board.map(row => [...row]);
  newBoard[r][c] = Math.random() < 0.9 ? 2 : 4;
  return newBoard;
};

const slideRow = (row: number[]): [number[], number] => {
  let score = 0;
  const filtered = row.filter(v => v !== 0);
  const result: number[] = [];
  for (let i = 0; i < filtered.length; i++) {
    if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
      result.push(filtered[i] * 2);
      score += filtered[i] * 2;
      i++;
    } else {
      result.push(filtered[i]);
    }
  }
  while (result.length < SIZE) result.push(0);
  return [result, score];
};

const Game2048 = () => {
  const { user } = useAuth();
  const { progress, difficulty, submitScore, lastReward, setLastReward } = useGameLevel('2048');
  const [board, setBoard] = useState<Board>(() => addRandom(addRandom(createEmpty())));
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const canMove = useCallback((b: Board) => {
    for (let r = 0; r < SIZE; r++)
      for (let c = 0; c < SIZE; c++) {
        if (b[r][c] === 0) return true;
        if (c + 1 < SIZE && b[r][c] === b[r][c + 1]) return true;
        if (r + 1 < SIZE && b[r][c] === b[r + 1][c]) return true;
      }
    return false;
  }, []);

  const move = useCallback((direction: string) => {
    if (gameOver) return;
    let newBoard = board.map(r => [...r]);
    let totalScore = 0;
    let moved = false;

    if (direction === 'left') {
      for (let r = 0; r < SIZE; r++) {
        const [slid, s] = slideRow(newBoard[r]);
        if (slid.join(',') !== newBoard[r].join(',')) moved = true;
        newBoard[r] = slid;
        totalScore += s;
      }
    } else if (direction === 'right') {
      for (let r = 0; r < SIZE; r++) {
        const [slid, s] = slideRow([...newBoard[r]].reverse());
        const result = slid.reverse();
        if (result.join(',') !== newBoard[r].join(',')) moved = true;
        newBoard[r] = result;
        totalScore += s;
      }
    } else if (direction === 'up') {
      for (let c = 0; c < SIZE; c++) {
        const col = newBoard.map(r => r[c]);
        const [slid, s] = slideRow(col);
        if (slid.join(',') !== col.join(',')) moved = true;
        slid.forEach((v, r) => newBoard[r][c] = v);
        totalScore += s;
      }
    } else if (direction === 'down') {
      for (let c = 0; c < SIZE; c++) {
        const col = newBoard.map(r => r[c]).reverse();
        const [slid, s] = slideRow(col);
        const result = slid.reverse();
        if (result.join(',') !== newBoard.map(r => r[c]).join(',')) moved = true;
        result.forEach((v, r) => newBoard[r][c] = v);
        totalScore += s;
      }
    }

    if (!moved) return;

    const withNew = addRandom(newBoard);
    const newScore = score + totalScore;
    setBoard(withNew);
    setScore(newScore);

    if (withNew.some(r => r.some(v => v === 2048)) && !won) setWon(true);
    if (!canMove(withNew)) {
      setGameOver(true);
      submitScore(newScore, won || withNew.some(r => r.some(v => v >= 2048)));
    }
  }, [board, score, gameOver, won, canMove, submitScore]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const map: Record<string, string> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
      if (map[e.key]) { e.preventDefault(); move(map[e.key]); }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [move]);

  const reset = () => {
    setBoard(addRandom(addRandom(createEmpty())));
    setScore(0);
    setGameOver(false);
    setWon(false);
  };

  const tileColors: Record<number, string> = {
    0: 'bg-muted', 2: 'bg-secondary text-foreground', 4: 'bg-secondary text-foreground',
    8: 'bg-orange-400/80 text-white', 16: 'bg-orange-500/80 text-white',
    32: 'bg-orange-600/80 text-white', 64: 'bg-red-500/80 text-white',
    128: 'bg-yellow-400/80 text-white', 256: 'bg-yellow-500/80 text-white',
    512: 'bg-yellow-600/80 text-white', 1024: 'bg-primary/80 text-primary-foreground',
    2048: 'bg-primary text-primary-foreground',
  };

  return (
    <>
      {lastReward && <GameRewards reward={lastReward} onDismiss={() => setLastReward(null)} />}
      <Card className="max-w-sm mx-auto shadow-card">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="font-display">2048</CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Score: <span className="text-primary font-bold">{score}</span></span>
              <Button size="icon" variant="ghost" className="w-7 h-7" onClick={() => setShowLeaderboard(!showLeaderboard)}>
                <Trophy className="w-4 h-4" />
              </Button>
            </div>
          </div>
          {progress && <GameLevelBadge level={progress.level} xp={progress.xp} gamesPlayed={progress.games_played} gamesWon={progress.games_won} />}
        </CardHeader>
        <CardContent className="space-y-4">
          {showLeaderboard ? (
            <GameLeaderboard gameName="2048" onClose={() => setShowLeaderboard(false)} />
          ) : (
            <>
              {won && <p className="text-center text-primary font-bold">🎉 You reached 2048!</p>}
              {gameOver && <p className="text-center text-accent font-bold">Game Over!</p>}
              <div className="grid grid-cols-4 gap-2 p-2 bg-muted rounded-lg">
                {board.flat().map((v, i) => (
                  <div key={i} className={`aspect-square rounded-lg flex items-center justify-center font-bold text-sm ${tileColors[v] || 'bg-primary text-primary-foreground'}`}>
                    {v || ''}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1 max-w-[180px] mx-auto">
                <div />
                <Button size="sm" variant="outline" onClick={() => move('up')}>↑</Button>
                <div />
                <Button size="sm" variant="outline" onClick={() => move('left')}>←</Button>
                <Button size="sm" variant="outline" onClick={() => move('down')}>↓</Button>
                <Button size="sm" variant="outline" onClick={() => move('right')}>→</Button>
              </div>
              <Button onClick={reset} variant="outline" className="w-full">Reset</Button>
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
};

export default Game2048;
