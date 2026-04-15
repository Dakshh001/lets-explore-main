import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useGameLevel } from '@/hooks/useGameLevel';
import GameLevelBadge from './GameLevelBadge';
import GameRewards from './GameRewards';
import { Trophy } from 'lucide-react';

const W = 280, H = 180, PADDLE_H = 45, PADDLE_W = 10, BALL_SIZE = 10;

interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; }

const PingPong = () => {
  const { user } = useAuth();
  const { progress, currentLevel, difficulty, submitScore, lastReward, setLastReward } = useGameLevel('ping-pong');
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [scores, setScores] = useState([0, 0]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const gameRef = useRef({
    ball: { x: W / 2, y: H / 2, vx: 3, vy: 2 },
    paddles: [H / 2 - PADDLE_H / 2, H / 2 - PADDLE_H / 2],
    scores: [0, 0], trail: [] as { x: number; y: number }[],
    particles: [] as Particle[], frame: 0,
  });

  const start = () => {
    const sp = 3 + (currentLevel - 1) * 0.3;
    gameRef.current = {
      ball: { x: W / 2, y: H / 2, vx: (Math.random() > 0.5 ? 1 : -1) * sp, vy: (Math.random() - 0.5) * 4 },
      paddles: [H / 2 - PADDLE_H / 2, H / 2 - PADDLE_H / 2],
      scores: [0, 0], trail: [], particles: [], frame: 0,
    };
    setScores([0, 0]); setRunning(true); setGameOver(false);
  };

  useEffect(() => {
    if (!running) return;
    const handleKey = (e: KeyboardEvent) => {
      const g = gameRef.current;
      if (e.key === 'ArrowUp') g.paddles[0] = Math.max(0, g.paddles[0] - 15);
      if (e.key === 'ArrowDown') g.paddles[0] = Math.min(H - PADDLE_H, g.paddles[0] + 15);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const aiSpeed = 0.06 + (currentLevel - 1) * 0.015;
    const winScore = 7;

    const loop = setInterval(() => {
      const g = gameRef.current;
      g.frame++;

      // AI
      const aiTarget = g.ball.y - PADDLE_H / 2 + (Math.sin(g.frame * 0.05) * 10);
      g.paddles[1] += (aiTarget - g.paddles[1]) * aiSpeed;
      g.paddles[1] = Math.max(0, Math.min(H - PADDLE_H, g.paddles[1]));

      // Ball trail
      g.trail.push({ x: g.ball.x, y: g.ball.y });
      if (g.trail.length > 12) g.trail.shift();

      g.ball.x += g.ball.vx;
      g.ball.y += g.ball.vy;

      if (g.ball.y <= BALL_SIZE / 2 || g.ball.y >= H - BALL_SIZE / 2) {
        g.ball.vy *= -1;
        // Spark on wall hit
        for (let i = 0; i < 4; i++) {
          g.particles.push({ x: g.ball.x, y: g.ball.y, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, life: 10, color: '#60a5fa' });
        }
      }

      // Paddle collision (left)
      if (g.ball.x <= PADDLE_W + 14 && g.ball.y + BALL_SIZE / 2 >= g.paddles[0] && g.ball.y - BALL_SIZE / 2 <= g.paddles[0] + PADDLE_H && g.ball.vx < 0) {
        g.ball.vx = Math.abs(g.ball.vx) * 1.05;
        const hitPos = (g.ball.y - g.paddles[0]) / PADDLE_H - 0.5;
        g.ball.vy = hitPos * 6;
        for (let i = 0; i < 6; i++) g.particles.push({ x: g.ball.x, y: g.ball.y, vx: 1 + Math.random() * 3, vy: (Math.random() - 0.5) * 4, life: 12, color: '#3b82f6' });
      }

      // Paddle collision (right)
      if (g.ball.x >= W - PADDLE_W - 14 && g.ball.y + BALL_SIZE / 2 >= g.paddles[1] && g.ball.y - BALL_SIZE / 2 <= g.paddles[1] + PADDLE_H && g.ball.vx > 0) {
        g.ball.vx = -Math.abs(g.ball.vx) * 1.05;
        const hitPos = (g.ball.y - g.paddles[1]) / PADDLE_H - 0.5;
        g.ball.vy = hitPos * 6;
        for (let i = 0; i < 6; i++) g.particles.push({ x: g.ball.x, y: g.ball.y, vx: -1 - Math.random() * 3, vy: (Math.random() - 0.5) * 4, life: 12, color: '#ef4444' });
      }

      // Score
      if (g.ball.x < 0) {
        g.scores[1]++;
        g.ball = { x: W / 2, y: H / 2, vx: 3 + (currentLevel - 1) * 0.3, vy: (Math.random() - 0.5) * 4 };
        g.trail = [];
      }
      if (g.ball.x > W) {
        g.scores[0]++;
        g.ball = { x: W / 2, y: H / 2, vx: -(3 + (currentLevel - 1) * 0.3), vy: (Math.random() - 0.5) * 4 };
        g.trail = [];
      }

      setScores([...g.scores]);
      if (g.scores[0] >= winScore || g.scores[1] >= winScore) {
        setRunning(false); setGameOver(true);
        const won = g.scores[0] >= winScore;
        submitScore(Math.round((won ? g.scores[0] * 10 : g.scores[0] * 3) * difficulty.scoreMultiplier), won);
      }

      // Particles
      g.particles = g.particles.filter(p => { p.x += p.vx; p.y += p.vy; p.life--; return p.life > 0; });

      // === RENDER ===
      // Dark background
      ctx.fillStyle = '#0c0c1d';
      ctx.fillRect(0, 0, W, H);

      // Grid lines
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      for (let i = 0; i < W; i += 20) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, H); ctx.stroke(); }
      for (let i = 0; i < H; i += 20) { ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(W, i); ctx.stroke(); }

      // Center line
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
      ctx.setLineDash([]);

      // Center circle
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath(); ctx.arc(W / 2, H / 2, 30, 0, Math.PI * 2); ctx.stroke();

      // Ball trail
      g.trail.forEach((t, i) => {
        const alpha = i / g.trail.length * 0.3;
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.beginPath(); ctx.arc(t.x, t.y, BALL_SIZE / 2 * (i / g.trail.length), 0, Math.PI * 2); ctx.fill();
      });

      // Ball with glow
      ctx.shadowColor = '#fff';
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(g.ball.x, g.ball.y, BALL_SIZE / 2, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;

      // Paddles with glow
      ctx.shadowColor = '#3b82f6';
      ctx.shadowBlur = 10;
      const leftGrad = ctx.createLinearGradient(10, g.paddles[0], 10 + PADDLE_W, g.paddles[0]);
      leftGrad.addColorStop(0, '#2563eb');
      leftGrad.addColorStop(1, '#3b82f6');
      ctx.fillStyle = leftGrad;
      ctx.beginPath(); ctx.roundRect(10, g.paddles[0], PADDLE_W, PADDLE_H, 4); ctx.fill();

      ctx.shadowColor = '#ef4444';
      const rightGrad = ctx.createLinearGradient(W - 10 - PADDLE_W, g.paddles[1], W - 10, g.paddles[1]);
      rightGrad.addColorStop(0, '#ef4444');
      rightGrad.addColorStop(1, '#dc2626');
      ctx.fillStyle = rightGrad;
      ctx.beginPath(); ctx.roundRect(W - 10 - PADDLE_W, g.paddles[1], PADDLE_W, PADDLE_H, 4); ctx.fill();
      ctx.shadowBlur = 0;

      // Particles
      g.particles.forEach(p => {
        ctx.globalAlpha = p.life / 12;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Scores
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.font = 'bold 48px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(g.scores[0]), W / 4, H / 2 + 16);
      ctx.fillText(String(g.scores[1]), (W * 3) / 4, H / 2 + 16);
    }, 16);

    return () => clearInterval(loop);
  }, [running, currentLevel, difficulty.scoreMultiplier, submitScore]);

  return (
    <>
      {lastReward && <GameRewards reward={lastReward} onDismiss={() => setLastReward(null)} />}
      <Card className="max-w-sm mx-auto shadow-card">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="font-display text-sm">Ping Pong 🏓</CardTitle>
            <Button size="icon" variant="ghost" className="w-7 h-7" onClick={() => setShowLeaderboard(!showLeaderboard)}>
              <Trophy className="w-4 h-4" />
            </Button>
          </div>
          {progress && <GameLevelBadge level={progress.level} xp={progress.xp} gamesPlayed={progress.games_played} gamesWon={progress.games_won} />}
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-around text-lg font-bold text-foreground">
            <span className="text-blue-400">{scores[0]}</span>
            <span className="text-[10px] text-muted-foreground self-center">First to 7</span>
            <span className="text-red-400">{scores[1]}</span>
          </div>
          <canvas ref={canvasRef} width={W} height={H} className="mx-auto rounded-xl border border-border block" />
          {!running && !gameOver && <Button onClick={start} className="w-full gradient-primary text-primary-foreground">🏓 Start Game</Button>}
          {gameOver && (
            <div className="text-center space-y-2">
              <p className={`font-bold text-sm ${scores[0] >= 7 ? 'text-green-500' : 'text-destructive'}`}>
                {scores[0] >= 7 ? '🎉 You Win!' : '😢 AI Wins!'}
              </p>
              <Button onClick={start} className="w-full">Play Again</Button>
            </div>
          )}
          {running && (
            <div className="flex gap-2 justify-center">
              <Button size="sm" variant="outline" onClick={() => { gameRef.current.paddles[0] = Math.max(0, gameRef.current.paddles[0] - 18); }}>↑</Button>
              <Button size="sm" variant="outline" onClick={() => { gameRef.current.paddles[0] = Math.min(H - PADDLE_H, gameRef.current.paddles[0] + 18); }}>↓</Button>
            </div>
          )}
          <p className="text-[9px] text-center text-muted-foreground">Arrow keys or buttons</p>
        </CardContent>
      </Card>
    </>
  );
};

export default PingPong;
