import React, { useState } from 'react';
import { useParams, Navigate, Link } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';
import GameLobby from '@/components/games/GameLobby';
import MultiplayerChat from '@/components/games/MultiplayerChat';
import TicTacToe from '@/components/games/TicTacToe';
import MathChallenge from '@/components/games/MathChallenge';
import Sudoku from '@/components/games/Sudoku';
import MemoryMatch from '@/components/games/MemoryMatch';
import SnakeGame from '@/components/games/SnakeGame';
import Game2048 from '@/components/games/Game2048';
import QuizGame from '@/components/games/QuizGame';
import Ludo from '@/components/games/Ludo';
import Connect4 from '@/components/games/Connect4';
import Checkers from '@/components/games/Checkers';
import CarRacing from '@/components/games/CarRacing';
import SlidingPuzzle from '@/components/games/SlidingPuzzle';
import Hangman from '@/components/games/Hangman';
import RockPaperScissors from '@/components/games/RockPaperScissors';
import Minesweeper from '@/components/games/Minesweeper';
import FlappyBird from '@/components/games/FlappyBird';
import PingPong from '@/components/games/PingPong';
import WordScramble from '@/components/games/WordScramble';
import ColorMatch from '@/components/games/ColorMatch';
import WhackAMole from '@/components/games/WhackAMole';
import BrickBreaker from '@/components/games/BrickBreaker';
import TreasureHunt from '@/components/games/TreasureHunt';
import ReactionSpeed from '@/components/games/ReactionSpeed';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { type GameRoom } from '@/hooks/useMultiplayer';

const gameRegistry: Record<string, { component: React.FC<any>; label: string }> = {
  'tic-tac-toe': { component: TicTacToe, label: 'Tic Tac Toe' },
  'math-challenge': { component: MathChallenge, label: 'Math Challenge' },
  'sudoku': { component: Sudoku, label: 'Sudoku' },
  'memory-match': { component: MemoryMatch, label: 'Memory Match' },
  'snake': { component: SnakeGame, label: 'Snake' },
  '2048': { component: Game2048, label: '2048' },
  'quiz': { component: QuizGame, label: 'Quiz Game' },
  'ludo': { component: Ludo, label: 'Ludo' },
  'connect-4': { component: Connect4, label: 'Connect 4' },
  'checkers': { component: Checkers, label: 'Checkers' },
  'car-racing': { component: CarRacing, label: 'Car Racing' },
  'sliding-puzzle': { component: SlidingPuzzle, label: 'Sliding Puzzle' },
  'hangman': { component: Hangman, label: 'Hangman' },
  'rps': { component: RockPaperScissors, label: 'Rock Paper Scissors' },
  'minesweeper': { component: Minesweeper, label: 'Minesweeper' },
  'flappy-bird': { component: FlappyBird, label: 'Flappy Bird' },
  'ping-pong': { component: PingPong, label: 'Ping Pong' },
  'word-scramble': { component: WordScramble, label: 'Word Scramble' },
  'color-match': { component: ColorMatch, label: 'Color Match' },
  'whack-a-mole': { component: WhackAMole, label: 'Whack a Mole' },
  'brick-breaker': { component: BrickBreaker, label: 'Brick Breaker' },
  'treasure-hunt': { component: TreasureHunt, label: 'Treasure Hunt' },
  'reaction-speed': { component: ReactionSpeed, label: 'Reaction Speed' },
};

type PlayMode = 'lobby' | 'local' | 'ai' | 'online';

const GamePage = () => {
  const { gameId } = useParams();
  const [mode, setMode] = useState<PlayMode>('lobby');
  const [onlineRoom, setOnlineRoom] = useState<GameRoom | null>(null);

  if (!gameId || !gameRegistry[gameId]) return <Navigate to="/games" />;

  const { component: GameComponent, label } = gameRegistry[gameId];

  const handleBackToLobby = () => {
    setMode('lobby');
    setOnlineRoom(null);
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-4">
          {mode === 'lobby' ? (
            <Link to="/games" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm">
              <ArrowLeft className="w-4 h-4" /> Back to Games
            </Link>
          ) : (
            <button onClick={handleBackToLobby} className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm">
              <ArrowLeft className="w-4 h-4" /> Back to Lobby
            </button>
          )}
        </div>

        {mode === 'lobby' ? (
          <GameLobby
            gameName={gameId}
            gameLabel={label}
            onStartLocal={() => setMode('local')}
            onStartAI={() => setMode('ai')}
            onStartOnline={(room) => { setOnlineRoom(room); setMode('online'); }}
          />
        ) : (
          <div>
            <GameComponent />
            {/* Show multiplayer chat when in online mode */}
            {mode === 'online' && onlineRoom && (
              <MultiplayerChat roomId={onlineRoom.id} />
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default GamePage;
