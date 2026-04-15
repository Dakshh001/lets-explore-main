import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import GameLeaderboard from '@/components/games/GameLeaderboard';
import { Grid3X3, Calculator, Grid2X2, Brain, Bug, ArrowUpDown, HelpCircle, Dices, Circle, Crown, Car, Puzzle, Type, Hand, Bomb, Bird, Gamepad2, Palette, Hammer, Columns2, Users, Trophy, MapPin, Zap } from 'lucide-react';

const games = [
  { id: 'tic-tac-toe', name: 'Tic Tac Toe', icon: Grid3X3, desc: 'Classic X & O', color: 'from-blue-500 to-cyan-500', multiplayer: true },
  { id: 'ludo', name: 'Ludo', icon: Dices, desc: 'Roll & race home', color: 'from-red-500 to-orange-500', multiplayer: true },
  { id: 'connect-4', name: 'Connect 4', icon: Circle, desc: 'Four in a row', color: 'from-yellow-500 to-red-500', multiplayer: true },
  { id: 'checkers', name: 'Checkers', icon: Crown, desc: 'Classic board game', color: 'from-amber-600 to-amber-800', multiplayer: true },
  { id: 'snake', name: 'Snake', icon: Bug, desc: 'Eat & grow', color: 'from-lime-500 to-green-500', multiplayer: false },
  { id: 'car-racing', name: 'Car Racing', icon: Car, desc: '5 lane racing', color: 'from-sky-500 to-blue-600', multiplayer: false },
  { id: 'memory-match', name: 'Memory Match', icon: Brain, desc: 'Flip & match', color: 'from-orange-500 to-amber-500', multiplayer: false },
  { id: '2048', name: '2048', icon: ArrowUpDown, desc: 'Merge tiles', color: 'from-rose-500 to-pink-500', multiplayer: false },
  { id: 'math-challenge', name: 'Math Challenge', icon: Calculator, desc: 'Beat the clock', color: 'from-green-500 to-emerald-500', multiplayer: false },
  { id: 'sudoku', name: 'Sudoku', icon: Grid2X2, desc: 'Number puzzles', color: 'from-purple-500 to-violet-500', multiplayer: false },
  { id: 'quiz', name: 'Quiz Game', icon: HelpCircle, desc: 'Test knowledge', color: 'from-indigo-500 to-blue-500', multiplayer: false },
  { id: 'sliding-puzzle', name: 'Sliding Puzzle', icon: Puzzle, desc: 'Slide to solve', color: 'from-teal-500 to-cyan-500', multiplayer: false },
  { id: 'hangman', name: 'Hangman', icon: Type, desc: 'Guess the word', color: 'from-fuchsia-500 to-pink-500', multiplayer: false },
  { id: 'rps', name: 'Rock Paper Scissors', icon: Hand, desc: 'Classic showdown', color: 'from-violet-500 to-purple-600', multiplayer: true },
  { id: 'minesweeper', name: 'Minesweeper', icon: Bomb, desc: 'Find the mines', color: 'from-gray-500 to-slate-600', multiplayer: false },
  { id: 'flappy-bird', name: 'Flappy Bird', icon: Bird, desc: 'Tap to fly', color: 'from-sky-400 to-green-400', multiplayer: false },
  { id: 'ping-pong', name: 'Ping Pong', icon: Gamepad2, desc: 'Paddle battle', color: 'from-blue-600 to-indigo-600', multiplayer: false },
  { id: 'word-scramble', name: 'Word Scramble', icon: Type, desc: 'Unscramble words', color: 'from-emerald-500 to-teal-600', multiplayer: false },
  { id: 'color-match', name: 'Color Match', icon: Palette, desc: 'Match the colors', color: 'from-pink-500 to-rose-600', multiplayer: false },
  { id: 'whack-a-mole', name: 'Whack-a-Mole', icon: Hammer, desc: 'Smash the moles', color: 'from-amber-500 to-yellow-600', multiplayer: false },
  { id: 'brick-breaker', name: 'Brick Breaker', icon: Columns2, desc: 'Break all bricks', color: 'from-red-600 to-orange-500', multiplayer: false },
  { id: 'treasure-hunt', name: 'Treasure Hunt', icon: MapPin, desc: 'Find hidden treasures', color: 'from-amber-500 to-emerald-500', multiplayer: false },
  { id: 'reaction-speed', name: 'Reaction Speed', icon: Zap, desc: 'Tap fast targets', color: 'from-cyan-500 to-blue-600', multiplayer: false },
];

const Games = () => {
  const [tab, setTab] = useState('games');
  const [leaderboardGame, setLeaderboardGame] = useState('snake');

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-display font-bold text-foreground">Games Arcade</h1>
          <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded-full">{games.length} games</span>
        </div>

        <Tabs value={tab} onValueChange={setTab} className="mb-6">
          <TabsList className="w-full">
            <TabsTrigger value="games" className="flex-1 gap-1"><Gamepad2 className="w-3.5 h-3.5" /> Games</TabsTrigger>
            <TabsTrigger value="leaderboard" className="flex-1 gap-1"><Trophy className="w-3.5 h-3.5" /> Leaderboards</TabsTrigger>
          </TabsList>

          <TabsContent value="leaderboard" className="mt-4 space-y-4">
            <div className="flex flex-wrap gap-1.5 mb-3">
              {games.slice(0, 10).map(g => (
                <Button key={g.id} size="sm" variant={leaderboardGame === g.id ? 'default' : 'outline'} className="text-xs h-7"
                  onClick={() => setLeaderboardGame(g.id)}>
                  {g.name}
                </Button>
              ))}
            </div>
            <GameLeaderboard gameName={leaderboardGame} />
          </TabsContent>

          <TabsContent value="games" className="mt-4">
            {/* Multiplayer Section */}
            <div className="mb-6">
              <h2 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-1.5">
                <Users className="w-4 h-4" /> Multiplayer Games
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {games.filter(g => g.multiplayer).map(game => (
                  <Link key={game.id} to={`/games/${game.id}`}>
                    <Card className="border-border hover:shadow-glow transition-all duration-300 cursor-pointer group overflow-hidden relative">
                      <div className="absolute top-2 right-2 bg-primary/90 text-primary-foreground text-[9px] px-1.5 py-0.5 rounded-full font-semibold flex items-center gap-0.5">
                        <Users className="w-2.5 h-2.5" /> Online
                      </div>
                      <CardContent className="p-4 text-center">
                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${game.color} flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform`}>
                          <game.icon className="w-6 h-6 text-white" />
                        </div>
                        <h3 className="font-display font-semibold text-sm text-foreground">{game.name}</h3>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{game.desc}</p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>

            {/* All Games */}
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground mb-3">🎮 All Games</h2>
              <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {games.filter(g => !g.multiplayer).map(game => (
                  <Link key={game.id} to={`/games/${game.id}`}>
                    <Card className="border-border hover:shadow-glow transition-all duration-300 cursor-pointer group overflow-hidden">
                      <CardContent className="p-3 text-center">
                        <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${game.color} flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform`}>
                          <game.icon className="w-5 h-5 text-white" />
                        </div>
                        <h3 className="font-display font-semibold text-xs text-foreground leading-tight">{game.name}</h3>
                        <p className="text-[9px] text-muted-foreground mt-0.5">{game.desc}</p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
};

export default Games;
