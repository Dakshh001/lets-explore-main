import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useGameLevel } from '@/hooks/useGameLevel';
import GameLevelBadge from './GameLevelBadge';
import GameRewards from './GameRewards';
import GameLeaderboard from './GameLeaderboard';
import { Trophy, Star, Zap, Gauge } from 'lucide-react';

const W = 320, H = 480;
const ROAD_LEFT = 40, ROAD_RIGHT = W - 40, ROAD_W = ROAD_RIGHT - ROAD_LEFT;
const LANE_COUNT = 4;
const LANE_W = ROAD_W / LANE_COUNT;
const CAR_W = 36, CAR_H = 60;

interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number; }
interface ObstacleObj { x: number; y: number; lane: number; type: 'car' | 'truck' | 'bike' | 'cone'; speed: number; color: string; }
interface Collectible { x: number; y: number; type: 'coin' | 'boost' | 'shield'; }

const CAR_COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899'];
const OBSTACLE_COLORS = ['#94a3b8', '#64748b', '#475569', '#dc2626', '#ea580c', '#059669'];
const ENVIRONMENTS = [
  { name: 'City Drive', sky: ['#87CEEB', '#5BA3D9'], road: '#333', stripe: '#fbbf24', grass: '#22c55e', trees: true },
  { name: 'Highway', sky: ['#6BB5E0', '#4A90C0'], road: '#2a2a2a', stripe: '#fff', grass: '#16a34a', trees: false },
  { name: 'Night Race', sky: ['#0f172a', '#1e293b'], road: '#111', stripe: '#f59e0b', grass: '#064e3b', trees: true },
  { name: 'Desert', sky: ['#fbbf24', '#f97316'], road: '#4a3728', stripe: '#fff', grass: '#d4a574', trees: false },
  { name: 'Storm', sky: ['#374151', '#1f2937'], road: '#222', stripe: '#60a5fa', grass: '#1e3a2f', trees: true },
  { name: 'Neon', sky: ['#1a0533', '#2d1b69'], road: '#0a0a1a', stripe: '#e879f9', grass: '#1a0533', trees: false },
];

const CarRacing = () => {
  const { user } = useAuth();
  const { progress, currentLevel, difficulty, submitScore, lastReward, setLastReward } = useGameLevel('car-racing');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [running, setRunning] = useState(false);
  const [boosted, setBoosted] = useState(false);
  const [shielded, setShielded] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [envIndex, setEnvIndex] = useState(0);
  const [combo, setCombo] = useState(0);
  const [carColor] = useState(() => CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)]);

  const gameRef = useRef({
    playerX: W / 2, playerLane: 1.5, targetLane: 1.5,
    obstacles: [] as ObstacleObj[], collectibles: [] as Collectible[], particles: [] as Particle[],
    speed: 3, maxSpeed: 8, score: 0, coins: 0, combo: 0,
    roadOffset: 0, frame: 0, boosted: false, shielded: false,
    lastObstacle: 0, envIndex: 0, shake: 0,
  });

  const start = useCallback(() => {
    const g = gameRef.current;
    g.playerX = W / 2; g.playerLane = 1.5; g.targetLane = 1.5;
    g.obstacles = []; g.collectibles = []; g.particles = [];
    g.speed = 3 + (currentLevel - 1) * 0.3; g.maxSpeed = 8 + currentLevel * 0.5;
    g.score = 0; g.coins = 0; g.combo = 0;
    g.roadOffset = 0; g.frame = 0; g.boosted = false; g.shielded = false;
    g.lastObstacle = 0; g.envIndex = 0; g.shake = 0;
    setScore(0); setCoins(0); setGameOver(false); setRunning(true);
    setBoosted(false); setShielded(false); setSpeed(0); setEnvIndex(0); setCombo(0);
  }, [currentLevel]);

  // Controls
  useEffect(() => {
    if (!running || gameOver) return;
    const handleKey = (e: KeyboardEvent) => {
      const g = gameRef.current;
      if (e.key === 'ArrowLeft') g.targetLane = Math.max(0, g.targetLane - 1);
      if (e.key === 'ArrowRight') g.targetLane = Math.min(LANE_COUNT - 1, g.targetLane + 1);
      if (e.key === 'ArrowUp') g.speed = Math.min(g.maxSpeed, g.speed + 0.5);
      if (e.key === 'ArrowDown') g.speed = Math.max(2, g.speed - 0.5);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [running, gameOver]);

  // Touch controls
  const touchRef = useRef<number | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => { touchRef.current = e.touches[0].clientX; };
  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchRef.current === null) return;
    const diff = e.touches[0].clientX - touchRef.current;
    if (Math.abs(diff) > 30) {
      const g = gameRef.current;
      if (diff > 0) g.targetLane = Math.min(LANE_COUNT - 1, g.targetLane + 1);
      else g.targetLane = Math.max(0, g.targetLane - 1);
      touchRef.current = e.touches[0].clientX;
    }
  };

  // Spawn particles
  const spawnParticles = (x: number, y: number, count: number, color: string) => {
    const g = gameRef.current;
    for (let i = 0; i < count; i++) {
      g.particles.push({
        x, y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6,
        life: 20 + Math.random() * 20, color, size: 2 + Math.random() * 3,
      });
    }
  };

  // Game loop
  useEffect(() => {
    if (!running || gameOver) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const loop = setInterval(() => {
      const g = gameRef.current;
      g.frame++;

      // Smooth lane movement
      g.playerLane += (g.targetLane - g.playerLane) * 0.15;
      g.playerX = ROAD_LEFT + LANE_W * g.playerLane + LANE_W / 2;

      // Speed up over time
      g.speed = Math.min(g.maxSpeed, g.speed + 0.001);
      const effectiveSpeed = g.boosted ? g.speed * 1.8 : g.speed;
      g.roadOffset = (g.roadOffset + effectiveSpeed * 3) % 40;

      // Environment change
      const newEnv = Math.min(ENVIRONMENTS.length - 1, Math.floor(g.score / 200));
      if (newEnv !== g.envIndex) { g.envIndex = newEnv; setEnvIndex(newEnv); }

      // Spawn obstacles
      g.lastObstacle++;
      const spawnRate = Math.max(30, 80 - g.score / 10);
      if (g.lastObstacle > spawnRate) {
        g.lastObstacle = 0;
        const lane = Math.floor(Math.random() * LANE_COUNT);
        const types: ObstacleObj['type'][] = g.score > 300 ? ['car', 'truck', 'bike', 'cone'] : g.score > 100 ? ['car', 'truck', 'cone'] : ['car', 'cone'];
        const type = types[Math.floor(Math.random() * types.length)];
        const obsSpeed = type === 'bike' ? effectiveSpeed * 0.3 : type === 'truck' ? effectiveSpeed * 0.5 : effectiveSpeed * 0.6;
        g.obstacles.push({
          x: ROAD_LEFT + LANE_W * lane + LANE_W / 2,
          y: -80, lane, type, speed: obsSpeed,
          color: OBSTACLE_COLORS[Math.floor(Math.random() * OBSTACLE_COLORS.length)],
        });
      }

      // Spawn collectibles
      if (g.frame % 60 === 0 && Math.random() < 0.5) {
        const lane = Math.floor(Math.random() * LANE_COUNT);
        const type = Math.random() < 0.6 ? 'coin' : Math.random() < 0.7 ? 'boost' : 'shield';
        g.collectibles.push({
          x: ROAD_LEFT + LANE_W * lane + LANE_W / 2, y: -30, type,
        });
      }

      // Move obstacles
      g.obstacles = g.obstacles.filter(o => {
        o.y += effectiveSpeed - o.speed + 2;
        return o.y < H + 80;
      });

      // Move collectibles
      g.collectibles = g.collectibles.filter(c => {
        c.y += effectiveSpeed;
        return c.y < H + 30;
      });

      // Update particles
      g.particles = g.particles.filter(p => {
        p.x += p.vx; p.y += p.vy; p.life--;
        p.vy += 0.1;
        return p.life > 0;
      });

      // Shake decay
      if (g.shake > 0) g.shake *= 0.9;

      const playerY = H - 90;
      const playerRect = { x: g.playerX - CAR_W / 2, y: playerY, w: CAR_W, h: CAR_H };

      // Collision with obstacles
      for (const o of g.obstacles) {
        const ow = o.type === 'truck' ? 40 : o.type === 'bike' ? 20 : o.type === 'cone' ? 15 : 34;
        const oh = o.type === 'truck' ? 70 : o.type === 'bike' ? 40 : o.type === 'cone' ? 20 : 55;
        const oRect = { x: o.x - ow / 2, y: o.y - oh / 2, w: ow, h: oh };

        if (playerRect.x < oRect.x + oRect.w && playerRect.x + playerRect.w > oRect.x &&
            playerRect.y < oRect.y + oRect.h && playerRect.y + playerRect.h > oRect.y) {
          if (g.shielded) {
            g.shielded = false; setShielded(false);
            spawnParticles(o.x, o.y, 15, '#60a5fa');
            g.obstacles = g.obstacles.filter(ob => ob !== o);
            g.shake = 5;
          } else {
            spawnParticles(g.playerX, playerY, 30, '#ef4444');
            spawnParticles(g.playerX, playerY, 20, '#f97316');
            g.shake = 15;
            setGameOver(true); setRunning(false);
            const finalScore = Math.round((g.score + g.coins * 5) * difficulty.scoreMultiplier);
            submitScore(finalScore, g.score >= 150);
            return;
          }
        }
      }

      // Collectible pickup
      g.collectibles = g.collectibles.filter(c => {
        const dist = Math.sqrt((c.x - g.playerX) ** 2 + (c.y - playerY) ** 2);
        if (dist < 25) {
          if (c.type === 'coin') {
            g.coins++; g.combo++;
            spawnParticles(c.x, c.y, 8, '#fbbf24');
          } else if (c.type === 'boost') {
            g.boosted = true; setBoosted(true);
            spawnParticles(c.x, c.y, 12, '#3b82f6');
            setTimeout(() => { g.boosted = false; setBoosted(false); }, 4000);
          } else if (c.type === 'shield') {
            g.shielded = true; setShielded(true);
            spawnParticles(c.x, c.y, 12, '#60a5fa');
          }
          return false;
        }
        return true;
      });

      // Score
      g.score++;
      if (g.frame % 5 === 0) {
        setScore(g.score); setCoins(g.coins); setSpeed(Math.round(effectiveSpeed * 20));
        setCombo(g.combo);
      }

      // === RENDER ===
      const env = ENVIRONMENTS[g.envIndex];
      const shakeX = g.shake > 0.5 ? (Math.random() - 0.5) * g.shake : 0;
      const shakeY = g.shake > 0.5 ? (Math.random() - 0.5) * g.shake : 0;
      ctx.save();
      ctx.translate(shakeX, shakeY);

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.35);
      skyGrad.addColorStop(0, env.sky[0]);
      skyGrad.addColorStop(1, env.sky[1]);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H * 0.35);

      // Grass/side area
      ctx.fillStyle = env.grass;
      ctx.fillRect(0, H * 0.35, W, H * 0.65);

      // Road
      const roadGrad = ctx.createLinearGradient(0, H * 0.35, 0, H);
      roadGrad.addColorStop(0, env.road);
      roadGrad.addColorStop(1, '#1a1a1a');
      ctx.fillStyle = roadGrad;
      ctx.fillRect(ROAD_LEFT, H * 0.35, ROAD_W, H * 0.65);

      // Road edge lines
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ROAD_LEFT, H * 0.35); ctx.lineTo(ROAD_LEFT, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ROAD_RIGHT, H * 0.35); ctx.lineTo(ROAD_RIGHT, H); ctx.stroke();

      // Lane dashes
      ctx.strokeStyle = env.stripe;
      ctx.lineWidth = 2;
      ctx.setLineDash([20, 15]);
      ctx.lineDashOffset = -g.roadOffset;
      for (let i = 1; i < LANE_COUNT; i++) {
        const lx = ROAD_LEFT + LANE_W * i;
        ctx.beginPath(); ctx.moveTo(lx, H * 0.35); ctx.lineTo(lx, H); ctx.stroke();
      }
      ctx.setLineDash([]);

      // Speed lines when boosted
      if (g.boosted) {
        ctx.globalAlpha = 0.3;
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 1;
        for (let i = 0; i < 8; i++) {
          const sx = ROAD_LEFT + Math.random() * ROAD_W;
          const sy = H * 0.4 + Math.random() * H * 0.5;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy + 30 + Math.random() * 20); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Night mode headlights
      if (g.envIndex === 2 || g.envIndex === 5) {
        const headGrad = ctx.createRadialGradient(g.playerX, playerY - 20, 5, g.playerX, playerY - 100, 80);
        headGrad.addColorStop(0, 'rgba(255,255,200,0.3)');
        headGrad.addColorStop(1, 'rgba(255,255,200,0)');
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.moveTo(g.playerX - 20, playerY);
        ctx.lineTo(g.playerX - 50, playerY - 150);
        ctx.lineTo(g.playerX + 50, playerY - 150);
        ctx.lineTo(g.playerX + 20, playerY);
        ctx.fill();
      }

      // Draw obstacles
      for (const o of g.obstacles) {
        drawVehicle(ctx, o.x, o.y, o.type, o.color, g.envIndex);
      }

      // Draw collectibles
      for (const c of g.collectibles) {
        const pulse = Math.sin(g.frame * 0.1) * 2;
        if (c.type === 'coin') {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath(); ctx.arc(c.x, c.y, 10 + pulse, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#a16207';
          ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('$', c.x, c.y + 4);
        } else if (c.type === 'boost') {
          ctx.fillStyle = '#3b82f6';
          ctx.beginPath(); ctx.arc(c.x, c.y, 10 + pulse, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('⚡', c.x, c.y + 5);
        } else {
          ctx.fillStyle = '#60a5fa';
          ctx.beginPath(); ctx.arc(c.x, c.y, 10 + pulse, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('🛡', c.x, c.y + 5);
        }
      }

      // Draw player car
      drawPlayerCar(ctx, g.playerX, playerY, carColor, g.boosted, g.shielded, g.frame);

      // Exhaust particles from player
      if (g.frame % 3 === 0) {
        g.particles.push({
          x: g.playerX + (Math.random() - 0.5) * 10,
          y: playerY + CAR_H / 2,
          vx: (Math.random() - 0.5) * 1,
          vy: 1 + Math.random() * 2,
          life: 15 + Math.random() * 10,
          color: g.boosted ? '#3b82f6' : '#666',
          size: 2 + Math.random() * 3,
        });
      }

      // Draw particles
      for (const p of g.particles) {
        ctx.globalAlpha = p.life / 30;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // HUD overlay
      if (g.envIndex === 2 || g.envIndex === 5) {
        // Slight vignette for night
        const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.7);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(0,0,0,0.4)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      }

      // Rain for storm
      if (g.envIndex === 4) {
        ctx.strokeStyle = 'rgba(150,200,255,0.3)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 20; i++) {
          const rx = Math.random() * W;
          const ry = Math.random() * H;
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 2, ry + 10); ctx.stroke();
        }
      }

      // Neon glow for neon env
      if (g.envIndex === 5) {
        ctx.shadowColor = '#e879f9';
        ctx.shadowBlur = 8;
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(ROAD_LEFT, H * 0.35); ctx.lineTo(ROAD_LEFT, H); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ROAD_RIGHT, H * 0.35); ctx.lineTo(ROAD_RIGHT, H); ctx.stroke();
        ctx.shadowBlur = 0;
      }

      ctx.restore();
    }, 16);

    return () => clearInterval(loop);
  }, [running, gameOver, carColor, currentLevel, difficulty.scoreMultiplier, submitScore]);

  return (
    <>
      {lastReward && <GameRewards reward={lastReward} onDismiss={() => setLastReward(null)} />}
      <Card className="max-w-sm mx-auto shadow-card">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="font-display text-sm">Car Racing 🏎️</CardTitle>
            <Button size="icon" variant="ghost" className="w-7 h-7" onClick={() => setShowLeaderboard(!showLeaderboard)}>
              <Trophy className="w-4 h-4" />
            </Button>
          </div>
          {progress && <GameLevelBadge level={progress.level} xp={progress.xp} gamesPlayed={progress.games_played} gamesWon={progress.games_won} />}
        </CardHeader>
        <CardContent className="space-y-2">
          {showLeaderboard ? (
            <GameLeaderboard gameName="car-racing" onClose={() => setShowLeaderboard(false)} />
          ) : (
            <>
              {/* Stats bar */}
              <div className="flex items-center justify-between text-[10px] gap-1">
                <span className="flex items-center gap-0.5 bg-secondary px-2 py-1 rounded-full font-bold">
                  <Gauge className="w-3 h-3 text-primary" />{speed} km/h
                </span>
                <span className="flex items-center gap-0.5 bg-secondary px-2 py-1 rounded-full font-bold text-foreground">
                  Score: {score}
                </span>
                <span className="flex items-center gap-0.5 text-yellow-500 bg-secondary px-2 py-1 rounded-full font-bold">
                  <Star className="w-3 h-3" />{coins}
                </span>
                {boosted && <span className="text-primary animate-pulse flex items-center gap-0.5 bg-primary/10 px-2 py-1 rounded-full font-bold"><Zap className="w-3 h-3" />Boost</span>}
                {shielded && <span className="text-blue-400 animate-pulse bg-blue-400/10 px-2 py-1 rounded-full font-bold">🛡️</span>}
              </div>

              {/* Environment indicator */}
              <div className="text-center">
                <span className="text-[9px] bg-secondary px-2 py-0.5 rounded-full text-muted-foreground">
                  {ENVIRONMENTS[envIndex].name} {combo > 5 && `• 🔥 ${combo}x combo`}
                </span>
              </div>

              {/* Canvas */}
              <canvas
                ref={canvasRef} width={W} height={H}
                className="mx-auto rounded-xl border border-border block"
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
              />

              {!running && !gameOver && (
                <Button onClick={start} className="w-full gradient-primary text-primary-foreground">
                  🏁 Start Race
                </Button>
              )}
              {gameOver && (
                <div className="text-center space-y-2">
                  <p className="text-destructive font-bold text-sm">💥 Crashed!</p>
                  <div className="flex justify-center gap-4 text-xs text-muted-foreground">
                    <span>Score: {score}</span><span>Coins: {coins}</span><span>Speed: {speed} km/h</span>
                  </div>
                  <Button onClick={start} className="w-full">Race Again</Button>
                </div>
              )}
              {running && (
                <div className="flex gap-2 justify-center">
                  <Button size="lg" variant="outline" onClick={() => { gameRef.current.targetLane = Math.max(0, gameRef.current.targetLane - 1); }}>←</Button>
                  <Button size="sm" variant="outline" onClick={() => { gameRef.current.speed = Math.min(gameRef.current.maxSpeed, gameRef.current.speed + 0.5); }}>▲</Button>
                  <Button size="sm" variant="outline" onClick={() => { gameRef.current.speed = Math.max(2, gameRef.current.speed - 0.5); }}>▼</Button>
                  <Button size="lg" variant="outline" onClick={() => { gameRef.current.targetLane = Math.min(LANE_COUNT - 1, gameRef.current.targetLane + 1); }}>→</Button>
                </div>
              )}
              <p className="text-[9px] text-center text-muted-foreground">Arrow keys / swipe • Collect coins & power-ups</p>
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
};

function drawPlayerCar(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, boosted: boolean, shielded: boolean, frame: number) {
  ctx.save();
  ctx.translate(x, y);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, CAR_H / 2 + 5, CAR_W / 2 + 2, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Car body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-CAR_W / 2, -CAR_H / 2, CAR_W, CAR_H, 6);
  ctx.fill();

  // Windshield
  const windGrad = ctx.createLinearGradient(0, -CAR_H / 2 + 8, 0, -CAR_H / 2 + 25);
  windGrad.addColorStop(0, 'rgba(100,180,255,0.6)');
  windGrad.addColorStop(1, 'rgba(100,180,255,0.2)');
  ctx.fillStyle = windGrad;
  ctx.beginPath();
  ctx.roundRect(-CAR_W / 2 + 4, -CAR_H / 2 + 8, CAR_W - 8, 18, 3);
  ctx.fill();

  // Rear windshield
  ctx.fillStyle = 'rgba(100,180,255,0.3)';
  ctx.beginPath();
  ctx.roundRect(-CAR_W / 2 + 4, CAR_H / 2 - 16, CAR_W - 8, 10, 2);
  ctx.fill();

  // Headlights
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-CAR_W / 2 + 6, -CAR_H / 2 + 4, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(CAR_W / 2 - 6, -CAR_H / 2 + 4, 3, 0, Math.PI * 2); ctx.fill();

  // Tail lights
  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(-CAR_W / 2 + 6, CAR_H / 2 - 4, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(CAR_W / 2 - 6, CAR_H / 2 - 4, 3, 0, Math.PI * 2); ctx.fill();

  // Racing stripe
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -CAR_H / 2); ctx.lineTo(0, CAR_H / 2); ctx.stroke();

  // Shield glow
  if (shielded) {
    ctx.strokeStyle = `rgba(96,165,250,${0.4 + Math.sin(frame * 0.1) * 0.2})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, CAR_W / 2 + 6, CAR_H / 2 + 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Boost flames
  if (boosted) {
    const flameH = 10 + Math.random() * 8;
    const flameGrad = ctx.createLinearGradient(0, CAR_H / 2, 0, CAR_H / 2 + flameH);
    flameGrad.addColorStop(0, '#3b82f6');
    flameGrad.addColorStop(0.5, '#60a5fa');
    flameGrad.addColorStop(1, 'rgba(59,130,246,0)');
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.moveTo(-8, CAR_H / 2);
    ctx.lineTo(0, CAR_H / 2 + flameH);
    ctx.lineTo(8, CAR_H / 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawVehicle(ctx: CanvasRenderingContext2D, x: number, y: number, type: ObstacleObj['type'], color: string, envIndex: number) {
  ctx.save();
  ctx.translate(x, y);

  if (type === 'cone') {
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(0, -10); ctx.lineTo(-8, 10); ctx.lineTo(8, 10);
    ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(4, 2); ctx.stroke();
  } else {
    const w = type === 'truck' ? 40 : type === 'bike' ? 20 : 34;
    const h = type === 'truck' ? 70 : type === 'bike' ? 40 : 55;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(0, h / 2 + 3, w / 2, 4, 0, 0, Math.PI * 2); ctx.fill();

    // Body
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 4); ctx.fill();

    // Windows
    ctx.fillStyle = 'rgba(100,180,255,0.4)';
    ctx.beginPath(); ctx.roundRect(-w / 2 + 3, -h / 2 + 6, w - 6, h * 0.25, 2); ctx.fill();

    // Headlights (from player perspective these are tail lights facing us)
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(-w / 2 + 5, h / 2 - 4, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w / 2 - 5, h / 2 - 4, 2.5, 0, Math.PI * 2); ctx.fill();

    // Night glow
    if (envIndex === 2 || envIndex === 5) {
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.arc(-w / 2 + 5, h / 2 - 4, 2, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  ctx.restore();
}

export default CarRacing;
