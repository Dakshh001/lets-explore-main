import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useGameLevel } from '@/hooks/useGameLevel';
import GameLevelBadge from './GameLevelBadge';
import GameRewards from './GameRewards';
import GameLeaderboard from './GameLeaderboard';
import { Trophy } from 'lucide-react';

type Dir = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type Point = { x: number; y: number };

const GRID = 20;
const CELL = 18;
const W = GRID * CELL;
const H = GRID * CELL;

interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; }

const SnakeGame = () => {
  const { user } = useAuth();
  const { progress, currentLevel, difficulty, submitScore, lastReward, setLastReward } = useGameLevel('snake');
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Point>({ x: 15, y: 15 });
  const [powerUp, setPowerUp] = useState<Point | null>(null);
  const [dir, setDir] = useState<Dir>('RIGHT');
  const [playing, setPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(150);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [isPowered, setIsPowered] = useState(false);
  const dirRef = useRef<Dir>('RIGHT');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const frameRef = useRef(0);

  const placeFood = useCallback((s: Point[]) => {
    let p: Point;
    do {
      p = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
    } while (s.some(seg => seg.x === p.x && seg.y === p.y));
    return p;
  }, []);

  const startGame = () => {
    const initial = [{ x: 10, y: 10 }];
    setSnake(initial);
    setFood(placeFood(initial));
    setPowerUp(null);
    dirRef.current = 'RIGHT';
    setDir('RIGHT');
    setScore(0);
    setSpeed(Math.max(80, 150 - (currentLevel - 1) * 10));
    setGameOver(false);
    setPlaying(true);
    setIsPowered(false);
    particlesRef.current = [];
  };

  const spawnParticles = (x: number, y: number, color: string, count = 6) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x: x * CELL + CELL / 2, y: y * CELL + CELL / 2,
        vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4,
        life: 15 + Math.random() * 10, color,
      });
    }
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const map: Record<string, Dir> = { ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', w: 'UP', s: 'DOWN', a: 'LEFT', d: 'RIGHT' };
      const newDir = map[e.key];
      if (!newDir) return;
      e.preventDefault();
      const opposite: Record<Dir, Dir> = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' };
      if (opposite[newDir] !== dirRef.current) {
        dirRef.current = newDir;
        setDir(newDir);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    if (!playing || gameOver) return;
    const interval = setInterval(() => {
      setSnake(prev => {
        const head = { ...prev[0] };
        switch (dirRef.current) {
          case 'UP': head.y--; break;
          case 'DOWN': head.y++; break;
          case 'LEFT': head.x--; break;
          case 'RIGHT': head.x++; break;
        }

        // Wall wrap or death based on level
        if (currentLevel >= 5) {
          // Wrap around at higher levels
          if (head.x < 0) head.x = GRID - 1;
          if (head.x >= GRID) head.x = 0;
          if (head.y < 0) head.y = GRID - 1;
          if (head.y >= GRID) head.y = 0;
        } else {
          if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID) {
            setGameOver(true); setPlaying(false);
            spawnParticles(prev[0].x, prev[0].y, '#ef4444', 15);
            submitScore(Math.round(score * difficulty.scoreMultiplier), score >= 100);
            return prev;
          }
        }

        if (!isPowered && prev.some(s => s.x === head.x && s.y === head.y)) {
          setGameOver(true); setPlaying(false);
          spawnParticles(prev[0].x, prev[0].y, '#ef4444', 15);
          submitScore(Math.round(score * difficulty.scoreMultiplier), score >= 100);
          return prev;
        }

        const newSnake = [head, ...prev];
        if (head.x === food.x && head.y === food.y) {
          setScore(s => s + 10);
          setFood(placeFood(newSnake));
          spawnParticles(food.x, food.y, '#22c55e', 8);
          setSpeed(s => Math.max(s - 3, 50));
          // Spawn power-up occasionally
          if (Math.random() < 0.15 && !powerUp) {
            setPowerUp(placeFood(newSnake));
          }
        } else {
          newSnake.pop();
        }

        // Power-up collection
        if (powerUp && head.x === powerUp.x && head.y === powerUp.y) {
          setPowerUp(null);
          setIsPowered(true);
          setScore(s => s + 25);
          spawnParticles(powerUp.x, powerUp.y, '#a855f7', 12);
          setTimeout(() => setIsPowered(false), 5000);
        }

        return newSnake;
      });
    }, speed);
    return () => clearInterval(interval);
  }, [playing, gameOver, food, speed, score, difficulty.scoreMultiplier, submitScore, placeFood, currentLevel, isPowered, powerUp]);

  // Render with canvas
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    frameRef.current++;

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, 'hsl(225, 22%, 10%)');
    bgGrad.addColorStop(1, 'hsl(225, 22%, 14%)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Grid with subtle dots
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let x = 0; x < GRID; x++) {
      for (let y = 0; y < GRID; y++) {
        ctx.beginPath();
        ctx.arc(x * CELL + CELL / 2, y * CELL + CELL / 2, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Snake body with gradient
    snake.forEach((seg, i) => {
      const t = i / snake.length;
      const hue = isPowered ? 270 + Math.sin(frameRef.current * 0.1 + i * 0.3) * 30 : 187;
      const light = isPowered ? 55 : 45 - t * 10;
      ctx.fillStyle = `hsl(${hue}, ${isPowered ? 70 : 80}%, ${light}%)`;
      
      // Rounded segments
      const r = CELL / 2 - 1;
      ctx.beginPath();
      ctx.roundRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2, i === 0 ? 5 : 3);
      ctx.fill();

      // Eye on head
      if (i === 0) {
        ctx.fillStyle = '#fff';
        const eyeOffX = dirRef.current === 'LEFT' ? -3 : dirRef.current === 'RIGHT' ? 3 : 0;
        const eyeOffY = dirRef.current === 'UP' ? -3 : dirRef.current === 'DOWN' ? 3 : 0;
        ctx.beginPath();
        ctx.arc(seg.x * CELL + CELL / 2 - 3 + eyeOffX * 0.5, seg.y * CELL + CELL / 2 - 2 + eyeOffY * 0.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(seg.x * CELL + CELL / 2 + 3 + eyeOffX * 0.5, seg.y * CELL + CELL / 2 - 2 + eyeOffY * 0.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        // Pupils
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(seg.x * CELL + CELL / 2 - 3 + eyeOffX, seg.y * CELL + CELL / 2 - 2 + eyeOffY, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(seg.x * CELL + CELL / 2 + 3 + eyeOffX, seg.y * CELL + CELL / 2 - 2 + eyeOffY, 1.2, 0, Math.PI * 2);
        ctx.fill();

        // Glow behind head
        if (isPowered) {
          ctx.shadowColor = '#a855f7';
          ctx.shadowBlur = 10;
          ctx.fillStyle = 'rgba(168,85,247,0.3)';
          ctx.beginPath(); ctx.arc(seg.x * CELL + CELL / 2, seg.y * CELL + CELL / 2, CELL, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
    });

    // Food with glow
    const pulse = Math.sin(frameRef.current * 0.15) * 2;
    ctx.shadowColor = 'hsl(0, 80%, 65%)';
    ctx.shadowBlur = 8 + pulse;
    ctx.fillStyle = 'hsl(0, 80%, 65%)';
    ctx.beginPath();
    ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL / 2 - 1 + pulse * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Power-up
    if (powerUp) {
      const pPulse = Math.sin(frameRef.current * 0.2) * 3;
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 12 + pPulse;
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(powerUp.x * CELL + CELL / 2, powerUp.y * CELL + CELL / 2, CELL / 2 + pPulse * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚡', powerUp.x * CELL + CELL / 2, powerUp.y * CELL + CELL / 2 + 4);
      ctx.shadowBlur = 0;
    }

    // Particles
    particlesRef.current = particlesRef.current.filter(p => {
      p.x += p.vx; p.y += p.vy; p.life--;
      ctx.globalAlpha = p.life / 25;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill();
      return p.life > 0;
    });
    ctx.globalAlpha = 1;

    // Score overlay on canvas
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Length: ${snake.length}`, 6, 14);
  }, [snake, food, powerUp, isPowered]);

  return (
    <>
      {lastReward && <GameRewards reward={lastReward} onDismiss={() => setLastReward(null)} />}
      <Card className="max-w-md mx-auto shadow-card">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="font-display text-sm">Snake 🐍</CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Score: <span className="text-primary font-bold">{score}</span></span>
              {isPowered && <span className="text-xs text-purple-400 animate-pulse font-bold">⚡ Ghost!</span>}
              <Button size="icon" variant="ghost" className="w-7 h-7" onClick={() => setShowLeaderboard(!showLeaderboard)}>
                <Trophy className="w-4 h-4" />
              </Button>
            </div>
          </div>
          {progress && <GameLevelBadge level={progress.level} xp={progress.xp} gamesPlayed={progress.games_played} gamesWon={progress.games_won} />}
        </CardHeader>
        <CardContent className="space-y-3">
          {showLeaderboard ? (
            <GameLeaderboard gameName="snake" onClose={() => setShowLeaderboard(false)} />
          ) : (
            <>
              <canvas ref={canvasRef} width={W} height={H} className="rounded-lg mx-auto block border border-border" />
              {gameOver && <p className="text-center text-accent font-bold text-sm">💀 Game Over! Score: {score}</p>}
              <Button onClick={startGame} className="w-full gradient-primary text-primary-foreground">
                {gameOver ? 'Play Again' : playing ? 'Restart' : '🎮 Start'}
              </Button>
              <div className="grid grid-cols-3 gap-1 max-w-[160px] mx-auto md:hidden">
                <div />
                <Button size="sm" variant="outline" onClick={() => { if (dirRef.current !== 'DOWN') dirRef.current = 'UP'; }}>↑</Button>
                <div />
                <Button size="sm" variant="outline" onClick={() => { if (dirRef.current !== 'RIGHT') dirRef.current = 'LEFT'; }}>←</Button>
                <Button size="sm" variant="outline" onClick={() => { if (dirRef.current !== 'UP') dirRef.current = 'DOWN'; }}>↓</Button>
                <Button size="sm" variant="outline" onClick={() => { if (dirRef.current !== 'LEFT') dirRef.current = 'RIGHT'; }}>→</Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
};

export default SnakeGame;
