import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useGameLevel } from '@/hooks/useGameLevel';
import GameLevelBadge from './GameLevelBadge';
import GameRewards from './GameRewards';
import GameLeaderboard from './GameLeaderboard';
import { Trophy } from 'lucide-react';

const W = 280, H = 360, PADDLE_W = 55, PADDLE_H = 12, BALL_R = 6;
const COLS = 9, BRICK_H = 14;

interface Brick { x: number; y: number; alive: boolean; color: string; hits: number; maxHits: number; }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; }
interface PowerUp { x: number; y: number; type: 'wide' | 'multi' | 'fire'; vy: number; }

const BrickBreaker = () => {
  const { user } = useAuth();
  const { progress, currentLevel, difficulty, submitScore, lastReward, setLastReward } = useGameLevel('brick-breaker');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const brickRows = Math.min(8, 5 + Math.floor((currentLevel - 1) / 2));
  const BRICK_W = W / COLS - 2;

  const gameRef = useRef({
    paddleX: W / 2 - PADDLE_W / 2, paddleW: PADDLE_W,
    balls: [{ x: W / 2, y: H - 40, vx: 2.5, vy: -2.5 }],
    bricks: [] as Brick[], score: 0, lives: 3,
    particles: [] as Particle[], powerUps: [] as PowerUp[],
    frame: 0, fireMode: false,
  });

  const initBricks = (rows: number) => {
    const bricks: Brick[] = [];
    const colors = [
      ['#ef4444', '#dc2626'], ['#f97316', '#ea580c'], ['#eab308', '#ca8a04'],
      ['#22c55e', '#16a34a'], ['#3b82f6', '#2563eb'], ['#8b5cf6', '#7c3aed'],
      ['#ec4899', '#db2777'], ['#14b8a6', '#0d9488'],
    ];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < COLS; c++) {
        const maxHits = r < 2 && currentLevel >= 3 ? 2 : 1;
        bricks.push({
          x: c * (BRICK_W + 2) + 1, y: r * (BRICK_H + 2) + 30,
          alive: true, color: colors[r % colors.length][0],
          hits: 0, maxHits,
        });
      }
    }
    return bricks;
  };

  const start = () => {
    const sp = 2.5 + (currentLevel - 1) * 0.2;
    gameRef.current = {
      paddleX: W / 2 - PADDLE_W / 2, paddleW: PADDLE_W,
      balls: [{ x: W / 2, y: H - 40, vx: sp * (Math.random() > 0.5 ? 1 : -1), vy: -sp }],
      bricks: initBricks(brickRows), score: 0, lives: 3,
      particles: [], powerUps: [], frame: 0, fireMode: false,
    };
    setScore(0); setLives(3); setRunning(true); setGameOver(false); setWon(false);
  };

  useEffect(() => {
    if (!running) return;
    const handleKey = (e: KeyboardEvent) => {
      const g = gameRef.current;
      if (e.key === 'ArrowLeft') g.paddleX = Math.max(0, g.paddleX - 18);
      if (e.key === 'ArrowRight') g.paddleX = Math.min(W - g.paddleW, g.paddleX + 18);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [running]);

  // Touch drag
  const handleTouchMove = (e: React.TouchEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.touches[0].clientX - rect.left;
    gameRef.current.paddleX = Math.max(0, Math.min(W - gameRef.current.paddleW, x - gameRef.current.paddleW / 2));
  };

  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const loop = setInterval(() => {
      const g = gameRef.current;
      g.frame++;

      // Move balls
      g.balls = g.balls.filter(b => {
        b.x += b.vx; b.y += b.vy;
        if (b.x <= BALL_R || b.x >= W - BALL_R) b.vx *= -1;
        if (b.y <= BALL_R) b.vy *= -1;

        // Paddle collision
        if (b.y >= H - PADDLE_H - 18 && b.y <= H - 18 && b.x >= g.paddleX && b.x <= g.paddleX + g.paddleW) {
          b.vy = -Math.abs(b.vy);
          b.vx += (b.x - (g.paddleX + g.paddleW / 2)) * 0.12;
          for (let i = 0; i < 4; i++) g.particles.push({ x: b.x, y: b.y, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2, life: 10, color: '#60a5fa' });
        }

        if (b.y > H + 10) return false;

        // Brick collision
        g.bricks.forEach(brick => {
          if (!brick.alive) return;
          if (b.x >= brick.x && b.x <= brick.x + BRICK_W && b.y >= brick.y && b.y <= brick.y + BRICK_H) {
            brick.hits++;
            if (brick.hits >= brick.maxHits) {
              brick.alive = false;
              g.score += 10 * brick.maxHits;
              // Particles
              for (let i = 0; i < 8; i++) {
                g.particles.push({ x: brick.x + BRICK_W / 2, y: brick.y + BRICK_H / 2, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, life: 15, color: brick.color });
              }
              // Power-up chance
              if (Math.random() < 0.1) {
                const types: PowerUp['type'][] = ['wide', 'multi', 'fire'];
                g.powerUps.push({ x: brick.x + BRICK_W / 2, y: brick.y, type: types[Math.floor(Math.random() * 3)], vy: 2 });
              }
            } else {
              brick.color = '#94a3b8'; // Damaged color
            }
            if (!g.fireMode) b.vy *= -1;
          }
        });

        return true;
      });

      // No balls left
      if (g.balls.length === 0) {
        g.lives--;
        setLives(g.lives);
        if (g.lives <= 0) {
          setRunning(false); setGameOver(true);
          submitScore(Math.round(g.score * difficulty.scoreMultiplier), false);
        } else {
          const sp = 2.5 + (currentLevel - 1) * 0.2;
          g.balls = [{ x: g.paddleX + g.paddleW / 2, y: H - 40, vx: sp, vy: -sp }];
        }
      }

      // Power-ups
      g.powerUps = g.powerUps.filter(p => {
        p.y += p.vy;
        if (p.y >= H - PADDLE_H - 18 && p.y <= H - 10 && p.x >= g.paddleX && p.x <= g.paddleX + g.paddleW) {
          if (p.type === 'wide') { g.paddleW = Math.min(100, g.paddleW + 20); setTimeout(() => { g.paddleW = PADDLE_W; }, 8000); }
          if (p.type === 'multi') {
            const newBalls = g.balls.flatMap(b => [
              { ...b, vx: b.vx + 1, vy: b.vy },
              { ...b, vx: b.vx - 1, vy: b.vy },
            ]);
            g.balls.push(...newBalls);
          }
          if (p.type === 'fire') { g.fireMode = true; setTimeout(() => { g.fireMode = false; }, 5000); }
          for (let i = 0; i < 8; i++) g.particles.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, life: 12, color: '#fbbf24' });
          return false;
        }
        return p.y < H + 10;
      });

      // All cleared
      if (g.bricks.every(br => !br.alive)) {
        setRunning(false); setWon(true);
        submitScore(Math.round((g.score + 100) * difficulty.scoreMultiplier), true);
      }

      setScore(g.score);

      // Particles
      g.particles = g.particles.filter(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.1; p.life--; return p.life > 0; });

      // === RENDER ===
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#1e293b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Bricks
      g.bricks.forEach(brick => {
        if (!brick.alive) return;
        const grad = ctx.createLinearGradient(brick.x, brick.y, brick.x, brick.y + BRICK_H);
        grad.addColorStop(0, brick.color);
        grad.addColorStop(1, adjustBrightness(brick.color, -20));
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.roundRect(brick.x, brick.y, BRICK_W, BRICK_H, 2); ctx.fill();
        // Shine
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fillRect(brick.x + 2, brick.y + 1, BRICK_W - 4, 3);
        // Multi-hit indicator
        if (brick.maxHits > 1 && brick.hits < brick.maxHits) {
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(String(brick.maxHits - brick.hits), brick.x + BRICK_W / 2, brick.y + BRICK_H / 2 + 3);
        }
      });

      // Power-ups
      g.powerUps.forEach(p => {
        const colors: Record<string, string> = { wide: '#22c55e', multi: '#3b82f6', fire: '#ef4444' };
        const labels: Record<string, string> = { wide: '⟷', multi: '×3', fire: '🔥' };
        ctx.fillStyle = colors[p.type];
        ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(labels[p.type], p.x, p.y + 3);
      });

      // Paddle
      const padGrad = ctx.createLinearGradient(g.paddleX, H - PADDLE_H - 12, g.paddleX, H - 12);
      padGrad.addColorStop(0, '#60a5fa');
      padGrad.addColorStop(1, '#2563eb');
      ctx.fillStyle = padGrad;
      ctx.shadowColor = '#3b82f6';
      ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.roundRect(g.paddleX, H - PADDLE_H - 12, g.paddleW, PADDLE_H, 6); ctx.fill();
      ctx.shadowBlur = 0;

      // Balls
      g.balls.forEach(b => {
        ctx.shadowColor = g.fireMode ? '#ef4444' : '#fff';
        ctx.shadowBlur = 10;
        ctx.fillStyle = g.fireMode ? '#ef4444' : '#fff';
        ctx.beginPath(); ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Particles
      g.particles.forEach(p => {
        ctx.globalAlpha = p.life / 15;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Lives
      ctx.fillStyle = '#ef4444';
      for (let i = 0; i < g.lives; i++) {
        ctx.beginPath(); ctx.arc(15 + i * 16, H - 5, 4, 0, Math.PI * 2); ctx.fill();
      }
    }, 16);

    return () => clearInterval(loop);
  }, [running, difficulty.scoreMultiplier, submitScore, brickRows, currentLevel]);

  return (
    <>
      {lastReward && <GameRewards reward={lastReward} onDismiss={() => setLastReward(null)} />}
      <Card className="max-w-sm mx-auto shadow-card">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="font-display text-sm">Brick Breaker 🧱</CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-xs text-foreground font-bold">Score: {score}</span>
              <Button size="icon" variant="ghost" className="w-7 h-7" onClick={() => setShowLeaderboard(!showLeaderboard)}>
                <Trophy className="w-4 h-4" />
              </Button>
            </div>
          </div>
          {progress && <GameLevelBadge level={progress.level} xp={progress.xp} gamesPlayed={progress.games_played} gamesWon={progress.games_won} />}
        </CardHeader>
        <CardContent className="space-y-2">
          {showLeaderboard ? (
            <GameLeaderboard gameName="brick-breaker" onClose={() => setShowLeaderboard(false)} />
          ) : (
            <>
              <canvas ref={canvasRef} width={W} height={H}
                className="mx-auto rounded-xl border border-border block"
                onTouchMove={handleTouchMove}
              />
              {!running && !gameOver && !won && <Button onClick={start} className="w-full gradient-primary text-primary-foreground">🧱 Start</Button>}
              {(gameOver || won) && (
                <div className="text-center space-y-2">
                  <p className={`font-bold text-sm ${won ? 'text-green-500' : 'text-destructive'}`}>
                    {won ? '🎉 All Cleared!' : `💥 Game Over! Score: ${score}`}
                  </p>
                  <Button onClick={start} className="w-full">Play Again</Button>
                </div>
              )}
              {running && (
                <div className="flex gap-2 justify-center">
                  <Button size="sm" variant="outline" onClick={() => { gameRef.current.paddleX = Math.max(0, gameRef.current.paddleX - 22); }}>←</Button>
                  <Button size="sm" variant="outline" onClick={() => { gameRef.current.paddleX = Math.min(W - gameRef.current.paddleW, gameRef.current.paddleX + 22); }}>→</Button>
                </div>
              )}
              <p className="text-[9px] text-center text-muted-foreground">Arrow keys, buttons, or touch drag</p>
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
};

function adjustBrightness(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `rgb(${r},${g},${b})`;
}

export default BrickBreaker;
