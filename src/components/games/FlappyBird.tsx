import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useGameLevel } from '@/hooks/useGameLevel';
import GameLevelBadge from './GameLevelBadge';
import GameRewards from './GameRewards';
import { Trophy } from 'lucide-react';

const W = 240, H = 400, BIRD_SIZE = 18, PIPE_W = 36, GRAVITY = 0.45, JUMP = -7;

interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; }

const FlappyBird = () => {
  const { user } = useAuth();
  const { progress, currentLevel, difficulty, submitScore, lastReward, setLastReward } = useGameLevel('flappy-bird');
  const GAP = Math.max(65, 90 - (currentLevel - 1) * 3);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [bestScore, setBestScore] = useState(0);

  const gameRef = useRef({
    birdY: H / 2, velocity: 0, rotation: 0,
    pipes: [] as { x: number; topH: number; scored: boolean }[],
    score: 0, running: false, gap: GAP, frame: 0,
    particles: [] as Particle[], cloudX: [50, 150, 250],
  });

  const start = () => {
    gameRef.current = {
      birdY: H / 2, velocity: 0, rotation: 0,
      pipes: [], score: 0, running: true, gap: GAP, frame: 0,
      particles: [], cloudX: [50, 150, 250],
    };
    setScore(0); setRunning(true); setGameOver(false);
  };

  const jump = useCallback(() => {
    if (!gameRef.current.running) return;
    gameRef.current.velocity = JUMP;
    // Wing flap particles
    const g = gameRef.current;
    for (let i = 0; i < 3; i++) {
      g.particles.push({
        x: 50, y: g.birdY + BIRD_SIZE / 2,
        vx: -1 - Math.random() * 2, vy: 1 + Math.random(),
        life: 10, color: 'rgba(255,255,255,0.5)',
      });
    }
  }, []);

  useEffect(() => {
    if (!running) return;
    const handle = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); jump(); } };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [running, jump]);

  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const pipeSpeed = 2.2 + (currentLevel - 1) * 0.25;

    const loop = setInterval(() => {
      const g = gameRef.current;
      g.frame++;
      g.velocity += GRAVITY;
      g.birdY += g.velocity;
      g.rotation = Math.min(Math.max(g.velocity * 3, -30), 70);

      // Pipes
      g.pipes = g.pipes.map(p => ({ ...p, x: p.x - pipeSpeed })).filter(p => p.x > -PIPE_W);
      if (g.pipes.length === 0 || g.pipes[g.pipes.length - 1].x < W - 120) {
        g.pipes.push({ x: W + 20, topH: 60 + Math.random() * (H - g.gap - 120), scored: false });
      }

      // Scoring
      g.pipes.forEach(p => {
        if (!p.scored && p.x + PIPE_W < 50) { p.scored = true; g.score++; }
      });

      // Collision
      const dead = g.birdY < 0 || g.birdY > H - BIRD_SIZE - 40 || g.pipes.some(p =>
        50 + BIRD_SIZE > p.x && 50 < p.x + PIPE_W && (g.birdY < p.topH || g.birdY + BIRD_SIZE > p.topH + g.gap)
      );

      if (dead) {
        g.running = false;
        setRunning(false); setGameOver(true);
        setBestScore(prev => Math.max(prev, g.score));
        submitScore(Math.round(g.score * difficulty.scoreMultiplier), g.score >= 15);
        // Explosion
        for (let i = 0; i < 20; i++) {
          g.particles.push({
            x: 50, y: g.birdY,
            vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8,
            life: 20, color: Math.random() > 0.5 ? '#fbbf24' : '#ef4444',
          });
        }
      }

      setScore(g.score);

      // === RENDER ===
      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, H - 40);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(0.6, '#7dd3fc');
      sky.addColorStop(1, '#bae6fd');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H - 40);

      // Clouds
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      g.cloudX = g.cloudX.map(cx => {
        const nx = cx - 0.3;
        ctx.beginPath();
        ctx.arc(nx, 50, 18, 0, Math.PI * 2); ctx.fill();
        ctx.arc(nx + 15, 45, 14, 0, Math.PI * 2); ctx.fill();
        ctx.arc(nx - 12, 48, 12, 0, Math.PI * 2); ctx.fill();
        return nx < -30 ? W + 30 : nx;
      });

      // Ground
      const groundGrad = ctx.createLinearGradient(0, H - 40, 0, H);
      groundGrad.addColorStop(0, '#65a30d');
      groundGrad.addColorStop(0.3, '#4d7c0f');
      groundGrad.addColorStop(1, '#3f6212');
      ctx.fillStyle = groundGrad;
      ctx.fillRect(0, H - 40, W, 40);

      // Ground stripe
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(0, H - 40, W, 3);

      // Pipes with gradient & cap
      g.pipes.forEach(p => {
        // Top pipe
        const topGrad = ctx.createLinearGradient(p.x, 0, p.x + PIPE_W, 0);
        topGrad.addColorStop(0, '#16a34a');
        topGrad.addColorStop(0.5, '#22c55e');
        topGrad.addColorStop(1, '#15803d');
        ctx.fillStyle = topGrad;
        ctx.fillRect(p.x, 0, PIPE_W, p.topH);
        // Top pipe cap
        ctx.fillStyle = '#15803d';
        ctx.fillRect(p.x - 3, p.topH - 15, PIPE_W + 6, 15);
        ctx.strokeStyle = '#166534';
        ctx.lineWidth = 1;
        ctx.strokeRect(p.x - 3, p.topH - 15, PIPE_W + 6, 15);

        // Bottom pipe
        const btmY = p.topH + g.gap;
        ctx.fillStyle = topGrad;
        ctx.fillRect(p.x, btmY, PIPE_W, H - btmY - 40);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(p.x - 3, btmY, PIPE_W + 6, 15);
        ctx.strokeRect(p.x - 3, btmY, PIPE_W + 6, 15);

        // Pipe shine
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(p.x + 4, 0, 5, p.topH);
        ctx.fillRect(p.x + 4, btmY, 5, H - btmY);
      });

      // Bird
      ctx.save();
      ctx.translate(50 + BIRD_SIZE / 2, g.birdY + BIRD_SIZE / 2);
      ctx.rotate((g.rotation * Math.PI) / 180);

      // Body
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.ellipse(0, 0, BIRD_SIZE / 2 + 2, BIRD_SIZE / 2, 0, 0, Math.PI * 2); ctx.fill();

      // Belly
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.ellipse(2, 3, BIRD_SIZE / 3, BIRD_SIZE / 3, 0, 0, Math.PI * 2); ctx.fill();

      // Wing
      const wingY = Math.sin(g.frame * 0.3) * 3;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.ellipse(-4, wingY, 7, 4, -0.3, 0, Math.PI * 2); ctx.fill();

      // Eye
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(6, -3, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(7, -3, 2, 0, Math.PI * 2); ctx.fill();

      // Beak
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(BIRD_SIZE / 2, -1);
      ctx.lineTo(BIRD_SIZE / 2 + 7, 2);
      ctx.lineTo(BIRD_SIZE / 2, 5);
      ctx.fill();

      ctx.restore();

      // Particles
      g.particles = g.particles.filter(p => {
        p.x += p.vx; p.y += p.vy; p.life--;
        ctx.globalAlpha = p.life / 20;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
        return p.life > 0;
      });
      ctx.globalAlpha = 1;

      // Score display
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 3;
      ctx.font = 'bold 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText(String(g.score), W / 2, 50);
      ctx.fillText(String(g.score), W / 2, 50);

    }, 16);

    return () => clearInterval(loop);
  }, [running, currentLevel, difficulty.scoreMultiplier, submitScore, GAP]);

  return (
    <>
      {lastReward && <GameRewards reward={lastReward} onDismiss={() => setLastReward(null)} />}
      <Card className="max-w-xs mx-auto shadow-card">
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-center text-sm">Flappy Bird 🐦</CardTitle>
          {progress && <GameLevelBadge level={progress.level} xp={progress.xp} gamesPlayed={progress.games_played} gamesWon={progress.games_won} />}
        </CardHeader>
        <CardContent className="space-y-2">
          {bestScore > 0 && <p className="text-center text-[10px] text-muted-foreground">Best: {bestScore}</p>}
          <div onClick={jump} className="relative mx-auto cursor-pointer">
            <canvas ref={canvasRef} width={W} height={H} className="rounded-xl border border-border block mx-auto" />
            {!running && !gameOver && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-xl">
                <Button onClick={start}>🐦 Start</Button>
              </div>
            )}
            {gameOver && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 rounded-xl gap-2">
                <p className="text-white font-bold text-lg">Score: {score}</p>
                <Button onClick={start}>Retry</Button>
              </div>
            )}
          </div>
          <p className="text-[9px] text-center text-muted-foreground">Tap or Space to flap</p>
        </CardContent>
      </Card>
    </>
  );
};

export default FlappyBird;
