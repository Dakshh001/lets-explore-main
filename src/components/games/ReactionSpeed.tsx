import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useGameLevel } from '@/hooks/useGameLevel';
import GameLevelBadge from './GameLevelBadge';
import GameRewards from './GameRewards';
import GameLeaderboard from './GameLeaderboard';
import { Trophy, Zap, Clock, Target, XCircle } from 'lucide-react';

type TargetType = 'normal' | 'golden' | 'trap';

interface GameTarget {
  id: string;
  x: number;
  y: number;
  type: TargetType;
  expiresAt: number;
  size: number;
}

const ReactionSpeed = () => {
  const { user } = useAuth();
  const { progress, currentLevel, difficulty, submitScore, lastReward, setLastReward } = useGameLevel('reaction-speed');
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'over'>('menu');
  const [targets, setTargets] = useState<GameTarget[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(30);
  const [level, setLevel] = useState(1);
  const [tapped, setTapped] = useState(0);
  const [missed, setMissed] = useState(0);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; x: number; y: number } | null>(null);
  const spawnRef = useRef<NodeJS.Timeout>();
  const tickRef = useRef<NodeJS.Timeout>();
  const idCounter = useRef(0);

  const ARENA_W = 300;
  const ARENA_H = 350;
  const baseSpeed = Math.max(600, 1200 - (currentLevel - 1) * 80);
  const baseLifespan = Math.max(800, 2000 - (currentLevel - 1) * 100);

  const start = () => {
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setLives(3);
    setTimeLeft(30);
    setLevel(1);
    setTapped(0);
    setMissed(0);
    setTargets([]);
    setGameState('playing');
    idCounter.current = 0;
  };

  // Spawn targets
  useEffect(() => {
    if (gameState !== 'playing') return;
    const spawnInterval = Math.max(300, baseSpeed - level * 50);
    spawnRef.current = setInterval(() => {
      const now = Date.now();
      const lifespan = Math.max(500, baseLifespan - level * 80);
      const rand = Math.random();
      const type: TargetType = rand < 0.1 ? 'golden' : rand < 0.25 ? 'trap' : 'normal';
      const size = type === 'golden' ? 36 : type === 'trap' ? 32 : Math.max(24, 38 - level * 2);

      const target: GameTarget = {
        id: `t-${idCounter.current++}`,
        x: Math.random() * (ARENA_W - size),
        y: Math.random() * (ARENA_H - size),
        type,
        expiresAt: now + lifespan,
        size,
      };
      setTargets(prev => [...prev, target]);
    }, spawnInterval);
    return () => { if (spawnRef.current) clearInterval(spawnRef.current); };
  }, [gameState, level, baseSpeed, baseLifespan]);

  // Game tick - remove expired targets, update time
  useEffect(() => {
    if (gameState !== 'playing') return;
    tickRef.current = setInterval(() => {
      const now = Date.now();
      setTargets(prev => {
        const expired = prev.filter(t => t.expiresAt <= now && t.type === 'normal');
        if (expired.length > 0) {
          setMissed(m => m + expired.length);
          setCombo(0);
          setLives(l => {
            const newLives = l - expired.length;
            if (newLives <= 0) setGameState('over');
            return Math.max(0, newLives);
          });
        }
        return prev.filter(t => t.expiresAt > now);
      });

      setTimeLeft(t => {
        if (t <= 0) {
          setLevel(l => l + 1);
          return 30;
        }
        return t - 1;
      });
    }, 1000);
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [gameState]);

  // End game handler
  useEffect(() => {
    if (gameState === 'over' && score > 0) {
      submitScore(Math.round(score * difficulty.scoreMultiplier), tapped >= 20);
    }
  }, [gameState]);

  const handleTap = (target: GameTarget, e: React.MouseEvent) => {
    e.stopPropagation();
    if (gameState !== 'playing') return;

    if (target.type === 'trap') {
      setLives(l => {
        const newLives = l - 1;
        if (newLives <= 0) setGameState('over');
        return Math.max(0, newLives);
      });
      setCombo(0);
      setFeedback({ text: '💥 -1 Life!', x: target.x, y: target.y });
    } else {
      const points = target.type === 'golden' ? 50 : 10;
      const comboBonus = Math.floor(combo / 5) * 5;
      const total = points + comboBonus;
      setScore(s => s + total);
      setTapped(t => t + 1);
      setCombo(c => {
        const newCombo = c + 1;
        setMaxCombo(m => Math.max(m, newCombo));
        return newCombo;
      });
      setFeedback({ text: `+${total}${comboBonus > 0 ? ' 🔥' : ''}`, x: target.x, y: target.y });
    }

    setTargets(prev => prev.filter(t => t.id !== target.id));
    setTimeout(() => setFeedback(null), 600);
  };

  if (gameState === 'menu' || showLeaderboard) {
    return (
      <Card className="max-w-sm mx-auto shadow-card">
        <CardHeader>
          <CardTitle className="font-display text-center">⚡ Reaction Speed</CardTitle>
          {progress && <GameLevelBadge level={progress.level} xp={progress.xp} gamesPlayed={progress.games_played} gamesWon={progress.games_won} />}
        </CardHeader>
        <CardContent className="space-y-3">
          {showLeaderboard ? (
            <GameLeaderboard gameName="reaction-speed" onClose={() => setShowLeaderboard(false)} />
          ) : (
            <>
              <div className="text-center space-y-1">
                <p className="text-xs text-muted-foreground">Tap targets fast! Avoid traps! Build combos!</p>
                <div className="flex justify-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Target className="w-3 h-3 text-primary" /> Normal +10</span>
                  <span className="flex items-center gap-1">⭐ Golden +50</span>
                  <span className="flex items-center gap-1"><XCircle className="w-3 h-3 text-destructive" /> Trap -1❤️</span>
                </div>
              </div>
              <Button onClick={start} className="w-full gradient-primary text-primary-foreground">
                <Zap className="w-4 h-4 mr-1" /> Start Challenge
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => setShowLeaderboard(true)}>
                <Trophy className="w-4 h-4 mr-1" /> Leaderboard
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {lastReward && <GameRewards reward={lastReward} onDismiss={() => setLastReward(null)} />}
      <Card className="max-w-sm mx-auto shadow-card">
        <CardHeader className="pb-2">
          <div className="flex justify-between items-center text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-foreground text-base">{score}</span>
              {combo >= 3 && <span className="text-primary font-bold animate-pulse">🔥 x{combo}</span>}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground flex items-center gap-0.5"><Zap className="w-3 h-3" /> Lv.{level}</span>
              <span className="flex gap-0.5">{Array.from({ length: 3 }, (_, i) => (
                <span key={i} className={`text-sm ${i < lives ? '' : 'opacity-20'}`}>❤️</span>
              ))}</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Arena */}
          <div
            className="relative bg-secondary/30 rounded-xl border border-border overflow-hidden cursor-crosshair mx-auto"
            style={{ width: ARENA_W, height: ARENA_H }}
          >
            {targets.map(target => {
              const timeRemaining = target.expiresAt - Date.now();
              const opacity = Math.max(0.3, timeRemaining / (baseLifespan - level * 80));
              return (
                <button
                  key={target.id}
                  onClick={(e) => handleTap(target, e)}
                  className={`absolute rounded-full flex items-center justify-center transition-all duration-100 ${
                    target.type === 'golden' ? 'bg-yellow-400/90 shadow-lg shadow-yellow-500/30 animate-pulse' :
                    target.type === 'trap' ? 'bg-destructive/80 shadow-lg shadow-red-500/20' :
                    'bg-primary/80 hover:bg-primary shadow-md'
                  }`}
                  style={{
                    left: target.x,
                    top: target.y,
                    width: target.size,
                    height: target.size,
                    opacity,
                    transform: `scale(${opacity})`,
                  }}
                >
                  {target.type === 'golden' ? '⭐' :
                   target.type === 'trap' ? '💀' :
                   <Target className="w-3 h-3 text-primary-foreground" />}
                </button>
              );
            })}

            {/* Feedback popup */}
            {feedback && (
              <div
                className="absolute text-sm font-bold text-primary pointer-events-none animate-fade-in"
                style={{ left: feedback.x, top: feedback.y - 20 }}
              >
                {feedback.text}
              </div>
            )}

            {gameState === 'over' && (
              <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-2 animate-fade-in">
                <p className="text-2xl font-bold text-white">Game Over!</p>
                <p className="text-sm text-white/80">Score: {score} • Max Combo: {maxCombo}x</p>
                <p className="text-xs text-white/60">Tapped: {tapped} • Missed: {missed}</p>
                <Button onClick={start} size="sm">Play Again</Button>
              </div>
            )}
          </div>

          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>Tapped: {tapped}</span>
            <span>Max Combo: {maxCombo}x</span>
            <span>Missed: {missed}</span>
          </div>
        </CardContent>
      </Card>
    </>
  );
};

export default ReactionSpeed;
