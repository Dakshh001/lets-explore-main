import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useGameLevel } from '@/hooks/useGameLevel';
import GameLevelBadge from './GameLevelBadge';
import GameRewards from './GameRewards';
import GameLeaderboard from './GameLeaderboard';
import GameLobby from './GameLobby';
import MultiplayerChat from './MultiplayerChat';
import { Trophy, Dice1, Dice2, Dice3, Dice4, Dice5, Dice6 } from 'lucide-react';

const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308'];
const COLOR_NAMES = ['Red', 'Blue', 'Green', 'Yellow'];
const BG_COLORS = ['bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500'];
const LIGHT_BG = ['bg-red-100', 'bg-blue-100', 'bg-green-100', 'bg-yellow-100'];
const BOARD_SIZE = 52;
const SAFE_POSITIONS = [0, 8, 13, 21, 26, 34, 39, 47]; // Safe squares
const DiceIcons = [Dice1, Dice2, Dice3, Dice4, Dice5, Dice6];

type AILevel = 'easy' | 'medium' | 'hard';
type GameMode = 'menu' | 'local' | 'ai' | 'online';

interface Token {
  pos: number;
  home: boolean;
  finished: boolean;
  stepsFromStart: number;
  animating?: boolean;
}

// Board path coordinates for the cross-shaped Ludo board (15x15 grid)
const getBoardCoords = (absPos: number): { row: number; col: number } => {
  // The path goes around the board in a specific pattern
  const path: { row: number; col: number }[] = [
    // Bottom-center going up (Red start area, positions 0-4)
    { row: 13, col: 6 }, { row: 12, col: 6 }, { row: 11, col: 6 }, { row: 10, col: 6 }, { row: 9, col: 6 },
    // Turn left (positions 5-10)
    { row: 8, col: 5 }, { row: 8, col: 4 }, { row: 8, col: 3 }, { row: 8, col: 2 }, { row: 8, col: 1 }, { row: 8, col: 0 },
    // Turn up (positions 11-12)
    { row: 7, col: 0 }, { row: 6, col: 0 },
    // Turn right (positions 13-18)
    { row: 6, col: 1 }, { row: 6, col: 2 }, { row: 6, col: 3 }, { row: 6, col: 4 }, { row: 6, col: 5 },
    // Turn up (positions 19-23)
    { row: 5, col: 6 }, { row: 4, col: 6 }, { row: 3, col: 6 }, { row: 2, col: 6 }, { row: 1, col: 6 }, { row: 0, col: 6 },
    // Turn right (positions 24-25)
    { row: 0, col: 7 }, { row: 0, col: 8 },
    // Turn down (positions 26-31)
    { row: 1, col: 8 }, { row: 2, col: 8 }, { row: 3, col: 8 }, { row: 4, col: 8 }, { row: 5, col: 8 },
    // Turn right (positions 32-37)
    { row: 6, col: 9 }, { row: 6, col: 10 }, { row: 6, col: 11 }, { row: 6, col: 12 }, { row: 6, col: 13 }, { row: 6, col: 14 },
    // Turn down (positions 38-39)
    { row: 7, col: 14 }, { row: 8, col: 14 },
    // Turn left (positions 40-45)
    { row: 8, col: 13 }, { row: 8, col: 12 }, { row: 8, col: 11 }, { row: 8, col: 10 }, { row: 8, col: 9 },
    // Turn down (positions 46-51)
    { row: 9, col: 8 }, { row: 10, col: 8 }, { row: 11, col: 8 }, { row: 12, col: 8 }, { row: 13, col: 8 }, { row: 14, col: 8 },
  ];
  return path[absPos % 52] || { row: 7, col: 7 };
};

// Home stretch paths for each player (6 cells leading to center)
const getHomeStretchCoords = (player: number, step: number): { row: number; col: number } => {
  const stretches = [
    // Red: bottom to center
    [{ row: 14, col: 7 }, { row: 13, col: 7 }, { row: 12, col: 7 }, { row: 11, col: 7 }, { row: 10, col: 7 }, { row: 9, col: 7 }],
    // Blue: left to center
    [{ row: 7, col: 0 }, { row: 7, col: 1 }, { row: 7, col: 2 }, { row: 7, col: 3 }, { row: 7, col: 4 }, { row: 7, col: 5 }],
    // Green: top to center
    [{ row: 0, col: 7 }, { row: 1, col: 7 }, { row: 2, col: 7 }, { row: 3, col: 7 }, { row: 4, col: 7 }, { row: 5, col: 7 }],
    // Yellow: right to center
    [{ row: 7, col: 14 }, { row: 7, col: 13 }, { row: 7, col: 12 }, { row: 7, col: 11 }, { row: 7, col: 10 }, { row: 7, col: 9 }],
  ];
  return stretches[player]?.[step - 1] || { row: 7, col: 7 };
};

const Ludo = () => {
  const { user } = useAuth();
  const { progress, currentLevel, difficulty, submitScore, lastReward, setLastReward } = useGameLevel('ludo');
  const [mode, setMode] = useState<GameMode>('menu');
  const [aiLevel, setAiLevel] = useState<AILevel>('medium');
  const [tokens, setTokens] = useState<Token[][]>(initTokens());
  const [currentPlayer, setCurrentPlayer] = useState(0);
  const [dice, setDice] = useState(0);
  const [rolled, setRolled] = useState(false);
  const [winner, setWinner] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [onlineRoom, setOnlineRoom] = useState<any>(null);
  const [message, setMessage] = useState('');
  const aiTimerRef = useRef<NodeJS.Timeout>();

  function initTokens(): Token[][] {
    return Array.from({ length: 4 }, () =>
      Array.from({ length: 4 }, () => ({ pos: -1, home: true, finished: false, stepsFromStart: 0 }))
    );
  }

  const reset = () => { setTokens(initTokens()); setCurrentPlayer(0); setDice(0); setRolled(false); setWinner(null); setMessage(''); };
  const startLocal = () => { reset(); setMode('local'); };
  const startAI = () => { reset(); setMode('ai'); };
  const startOnline = (room: any) => { reset(); setMode('online'); setOnlineRoom(room); };

  const rollDice = useCallback(() => {
    if (rolled || winner !== null || rolling) return;
    setRolling(true);
    let count = 0;
    const interval = setInterval(() => {
      setDice(Math.floor(Math.random() * 6) + 1);
      count++;
      if (count > 12) {
        clearInterval(interval);
        const val = Math.floor(Math.random() * 6) + 1;
        setDice(val);
        setRolled(true);
        setRolling(false);
        const playerTokens = tokens[currentPlayer];
        const canMove = playerTokens.some(t => {
          if (t.finished) return false;
          if (t.home && val === 6) return true;
          if (!t.home && t.stepsFromStart + val <= 57) return true;
          return false;
        });
        if (!canMove) {
          setMessage(`No valid moves. Passing turn...`);
          setTimeout(() => { setCurrentPlayer(p => (p + 1) % 4); setRolled(false); setMessage(''); }, 1000);
        } else {
          setMessage(`Rolled ${val}! Select a token to move.`);
        }
      }
    }, 50);
  }, [rolled, winner, tokens, currentPlayer, rolling]);

  const moveToken = (tokenIdx: number) => {
    if (!rolled || winner !== null) return;
    const newTokens = tokens.map(p => p.map(t => ({ ...t })));
    const token = newTokens[currentPlayer][tokenIdx];
    if (token.finished) return;

    if (token.home) {
      if (dice !== 6) return;
      token.home = false;
      token.pos = currentPlayer * 13;
      token.stepsFromStart = 0;
      setMessage(`${COLOR_NAMES[currentPlayer]} token entered the board!`);
    } else {
      if (token.stepsFromStart + dice > 57) return;
      token.stepsFromStart += dice;
      if (token.stepsFromStart >= 52) {
        // In home stretch or finished
        if (token.stepsFromStart === 57) {
          token.finished = true;
          setMessage(`${COLOR_NAMES[currentPlayer]} token reached home! 🎉`);
        } else {
          token.pos = -2;
        }
      } else {
        token.pos = (currentPlayer * 13 + token.stepsFromStart) % BOARD_SIZE;
      }
    }

    // Capture logic (not on safe positions or home stretch)
    if (!token.finished && token.stepsFromStart < 52 && !SAFE_POSITIONS.includes(token.pos)) {
      for (let p = 0; p < 4; p++) {
        if (p === currentPlayer) continue;
        newTokens[p].forEach(t => {
          if (!t.home && !t.finished && t.stepsFromStart < 52 && t.pos === token.pos) {
            t.home = true;
            t.pos = -1;
            t.stepsFromStart = 0;
            setMessage(`${COLOR_NAMES[currentPlayer]} captured ${COLOR_NAMES[p]}'s token! 💥`);
          }
        });
      }
    }

    setTokens(newTokens);

    if (newTokens[currentPlayer].every(t => t.finished)) {
      setWinner(currentPlayer);
      const isPlayerWin = mode === 'ai' ? currentPlayer === 0 : true;
      submitScore(Math.round((isPlayerWin ? 50 : 10) * difficulty.scoreMultiplier), isPlayerWin);
      return;
    }

    if (dice !== 6) {
      setCurrentPlayer(p => (p + 1) % 4);
    } else {
      setMessage(`Rolled 6! Roll again.`);
    }
    setRolled(false);
  };

  // AI logic
  useEffect(() => {
    if (mode !== 'ai' || currentPlayer === 0 || winner !== null) return;
    aiTimerRef.current = setTimeout(() => {
      if (!rolled) rollDice();
    }, 700);
    return () => { if (aiTimerRef.current) clearTimeout(aiTimerRef.current); };
  }, [mode, currentPlayer, winner, rolled, rollDice]);

  useEffect(() => {
    if (mode !== 'ai' || currentPlayer === 0 || !rolled || winner !== null) return;
    const timer = setTimeout(() => {
      const playerTokens = tokens[currentPlayer];
      const movable = playerTokens.map((t, i) => ({ t, i })).filter(({ t }) => {
        if (t.finished) return false;
        if (t.home && dice === 6) return true;
        if (!t.home && t.stepsFromStart + dice <= 57) return true;
        return false;
      });
      if (movable.length === 0) return;

      let choice = movable[0].i;
      if (aiLevel === 'hard') {
        const canFinish = movable.find(({ t }) => !t.home && t.stepsFromStart + dice === 57);
        if (canFinish) choice = canFinish.i;
        else {
          const canCapture = movable.find(({ t }) => {
            if (t.home) return false;
            const newPos = (currentPlayer * 13 + t.stepsFromStart + dice) % BOARD_SIZE;
            return !SAFE_POSITIONS.includes(newPos) && tokens.some((p, pi) => pi !== currentPlayer && p.some(ot => !ot.home && !ot.finished && ot.stepsFromStart < 52 && ot.pos === newPos));
          });
          if (canCapture) choice = canCapture.i;
          else choice = movable.reduce((a, b) => a.t.stepsFromStart > b.t.stepsFromStart ? a : b).i;
        }
      } else if (aiLevel === 'medium') {
        const canCapture = movable.find(({ t }) => {
          if (t.home) return false;
          const newPos = (currentPlayer * 13 + t.stepsFromStart + dice) % BOARD_SIZE;
          return tokens.some((p, pi) => pi !== currentPlayer && p.some(ot => !ot.home && !ot.finished && ot.pos === newPos));
        });
        choice = canCapture ? canCapture.i : movable[Math.floor(Math.random() * movable.length)].i;
      } else {
        choice = movable[Math.floor(Math.random() * movable.length)].i;
      }
      moveToken(choice);
    }, 500);
    return () => clearTimeout(timer);
  }, [mode, currentPlayer, rolled, dice, tokens, winner, aiLevel]);

  // Render the 15x15 board
  const renderBoard = () => {
    const grid: React.ReactNode[][] = [];

    for (let r = 0; r < 15; r++) {
      grid[r] = [];
      for (let c = 0; c < 15; c++) {
        let cellBg = 'bg-card';
        let cellContent: React.ReactNode = null;
        let isSafe = false;
        let isPath = false;

        // Home quadrants (6x6 corners)
        if (r < 6 && c < 6) cellBg = 'bg-blue-500/20'; // Blue home
        else if (r < 6 && c > 8) cellBg = 'bg-green-500/20'; // Green home
        else if (r > 8 && c < 6) cellBg = 'bg-red-500/20'; // Red home
        else if (r > 8 && c > 8) cellBg = 'bg-yellow-500/20'; // Yellow home

        // Center (finish area)
        if (r >= 6 && r <= 8 && c >= 6 && c <= 8) {
          cellBg = 'bg-gradient-to-br from-primary/30 to-accent/30';
          if (r === 7 && c === 7) cellContent = <span className="text-[8px]">🏠</span>;
        }

        // Path cells - check if any path position matches
        for (let pathIdx = 0; pathIdx < 52; pathIdx++) {
          const coords = getBoardCoords(pathIdx);
          if (coords.row === r && coords.col === c) {
            isPath = true;
            const isSafeSpot = SAFE_POSITIONS.includes(pathIdx);
            if (isSafeSpot) {
              isSafe = true;
              cellBg = 'bg-muted border border-primary/40';
              cellContent = <span className="text-[6px]">⭐</span>;
            } else {
              cellBg = 'bg-secondary border border-border/50';
            }
            // Color start positions
            if (pathIdx === 0) cellBg = 'bg-red-400/60 border border-red-500';
            if (pathIdx === 13) cellBg = 'bg-blue-400/60 border border-blue-500';
            if (pathIdx === 26) cellBg = 'bg-green-400/60 border border-green-500';
            if (pathIdx === 39) cellBg = 'bg-yellow-400/60 border border-yellow-500';
          }
        }

        // Home stretch cells
        for (let p = 0; p < 4; p++) {
          for (let step = 1; step <= 6; step++) {
            const coords = getHomeStretchCoords(p, step);
            if (coords.row === r && coords.col === c) {
              isPath = true;
              cellBg = `${BG_COLORS[p]}/30 border border-${['red', 'blue', 'green', 'yellow'][p]}-500/50`;
            }
          }
        }

        // Home base tokens (in home)
        const homePositions: { r: number; c: number }[][] = [
          [{ r: 10, c: 1 }, { r: 10, c: 3 }, { r: 12, c: 1 }, { r: 12, c: 3 }], // Red
          [{ r: 1, c: 1 }, { r: 1, c: 3 }, { r: 3, c: 1 }, { r: 3, c: 3 }],       // Blue
          [{ r: 1, c: 10 }, { r: 1, c: 12 }, { r: 3, c: 10 }, { r: 3, c: 12 }],   // Green
          [{ r: 10, c: 10 }, { r: 10, c: 12 }, { r: 12, c: 10 }, { r: 12, c: 12 }], // Yellow
        ];

        // Render tokens
        const tokensHere: { player: number; idx: number }[] = [];
        tokens.forEach((playerTokens, pIdx) => {
          playerTokens.forEach((t, tIdx) => {
            if (t.home) {
              const hp = homePositions[pIdx][tIdx];
              if (hp && hp.r === r && hp.c === c) {
                tokensHere.push({ player: pIdx, idx: tIdx });
              }
            } else if (t.finished) {
              // Show in center
              if (r === 7 && c === 7) tokensHere.push({ player: pIdx, idx: tIdx });
            } else if (t.stepsFromStart >= 52 && t.stepsFromStart < 57) {
              const coords = getHomeStretchCoords(pIdx, t.stepsFromStart - 51);
              if (coords.row === r && coords.col === c) {
                tokensHere.push({ player: pIdx, idx: tIdx });
              }
            } else {
              const coords = getBoardCoords(t.pos);
              if (coords.row === r && coords.col === c) {
                tokensHere.push({ player: pIdx, idx: tIdx });
              }
            }
          });
        });

        if (tokensHere.length > 0) {
          cellContent = (
            <div className="flex flex-wrap gap-[1px] items-center justify-center">
              {tokensHere.map(({ player, idx }) => {
                const isClickable = rolled && currentPlayer === player && !tokens[player][idx].finished && !(mode === 'ai' && player !== 0);
                return (
                  <button
                    key={`${player}-${idx}`}
                    onClick={() => isClickable && moveToken(idx)}
                    className={`w-3.5 h-3.5 md:w-4 md:h-4 rounded-full border-2 border-white shadow-md transition-all duration-300 ${
                      isClickable ? 'animate-pulse ring-1 ring-white cursor-pointer hover:scale-125' : ''
                    }`}
                    style={{ backgroundColor: COLORS[player] }}
                    disabled={!isClickable}
                  />
                );
              })}
            </div>
          );
        }

        grid[r].push(
          <div
            key={`${r}-${c}`}
            className={`aspect-square rounded-[2px] flex items-center justify-center transition-all text-[8px] ${cellBg}`}
          >
            {cellContent}
          </div>
        );
      }
    }
    return grid;
  };

  const DiceIcon = dice > 0 ? DiceIcons[dice - 1] : Dice1;

  if (mode === 'menu') {
    return (
      <div className="space-y-4">
        {progress && <GameLevelBadge level={progress.level} xp={progress.xp} gamesPlayed={progress.games_played} gamesWon={progress.games_won} />}
        <Card className="max-w-md mx-auto shadow-card">
          <CardHeader><CardTitle className="font-display text-center">🎲 Ludo</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-center text-muted-foreground font-semibold">AI Difficulty</p>
            <div className="flex gap-2">
              {(['easy', 'medium', 'hard'] as AILevel[]).map(lvl => (
                <Button key={lvl} variant={aiLevel === lvl ? 'default' : 'outline'} className="flex-1 capitalize" size="sm"
                  onClick={() => setAiLevel(lvl)}>
                  {lvl === 'easy' ? '😊' : lvl === 'medium' ? '🤔' : '😈'} {lvl}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
        <GameLobby gameName="ludo" gameLabel="Ludo" onStartLocal={startLocal} onStartAI={startAI} onStartOnline={startOnline} />
      </div>
    );
  }

  return (
    <>
      {lastReward && <GameRewards reward={lastReward} onDismiss={() => setLastReward(null)} />}
      {onlineRoom && <MultiplayerChat roomId={onlineRoom.id} />}
      <Card className="max-w-xl mx-auto shadow-card">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="font-display text-lg">
              {winner !== null ? `${COLOR_NAMES[winner]} Wins! 🎉` : `${COLOR_NAMES[currentPlayer]}'s Turn`}
            </CardTitle>
            <div className="flex items-center gap-1">
              {mode === 'ai' && <span className="text-[10px] bg-secondary px-2 py-0.5 rounded-full text-muted-foreground capitalize">AI: {aiLevel}</span>}
              <Button size="icon" variant="ghost" className="w-7 h-7" onClick={() => setShowLeaderboard(!showLeaderboard)}>
                <Trophy className="w-4 h-4" />
              </Button>
            </div>
          </div>
          {/* Turn indicators */}
          <div className="flex gap-1.5 mt-1">
            {COLOR_NAMES.map((name, i) => (
              <div key={i} className={`flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold transition-all ${
                currentPlayer === i ? 'ring-2 ring-primary shadow-sm scale-105' : 'opacity-60'
              }`} style={{ backgroundColor: COLORS[i] + '30', color: COLORS[i] }}>
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                {name} {mode === 'ai' && i > 0 ? '🤖' : ''}
                <span className="ml-0.5">{tokens[i].filter(t => t.finished).length}/4</span>
              </div>
            ))}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {showLeaderboard ? (
            <GameLeaderboard gameName="ludo" onClose={() => setShowLeaderboard(false)} />
          ) : (
            <>
              {/* Realistic Board */}
              <div className="border-2 border-border rounded-xl p-1 bg-amber-50 dark:bg-amber-950/20 shadow-inner">
                <div className="grid grid-cols-15 gap-[1px]" style={{ gridTemplateColumns: 'repeat(15, 1fr)' }}>
                  {renderBoard().flat()}
                </div>
              </div>

              {/* Message */}
              {message && (
                <p className="text-xs text-center font-medium text-primary animate-fade-in">{message}</p>
              )}

              {/* Dice */}
              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={rollDice}
                  disabled={rolled || winner !== null || (mode === 'ai' && currentPlayer !== 0)}
                  className={`w-16 h-16 rounded-2xl border-2 border-border flex items-center justify-center transition-all ${
                    rolling ? 'animate-bounce shadow-xl bg-primary/10' : 'bg-secondary hover:bg-muted'
                  } ${rolled || winner !== null || (mode === 'ai' && currentPlayer !== 0) ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer hover:scale-110 hover:shadow-glow active:scale-95'}`}
                >
                  <DiceIcon className={`w-10 h-10 text-foreground ${rolling ? 'animate-spin' : ''}`} />
                </button>
                <div className="text-center">
                  {dice > 0 && <p className="text-2xl font-bold text-foreground">{dice}</p>}
                  <p className="text-[10px] text-muted-foreground">
                    {mode === 'ai' && currentPlayer !== 0 ? `${COLOR_NAMES[currentPlayer]} thinking...` :
                      rolled ? 'Pick a token' : winner ? '' : 'Tap to roll'}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <Button onClick={reset} variant="outline" className="flex-1" size="sm">Restart</Button>
                <Button onClick={() => { reset(); setMode('menu'); }} variant="outline" className="flex-1" size="sm">Menu</Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
};

export default Ludo;
