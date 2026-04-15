import React from 'react';
import { Progress } from '@/components/ui/progress';
import { xpProgress, getDifficultyConfig } from '@/hooks/useGameLevel';
import { Star, TrendingUp } from 'lucide-react';

interface GameLevelBadgeProps {
  level: number;
  xp: number;
  gamesPlayed?: number;
  gamesWon?: number;
}

const GameLevelBadge: React.FC<GameLevelBadgeProps> = ({ level, xp, gamesPlayed, gamesWon }) => {
  const progress = xpProgress(xp, level);
  const diff = getDifficultyConfig(level);

  return (
    <div className="flex items-center gap-3 bg-secondary/50 rounded-xl px-3 py-2">
      <div className="flex items-center gap-1.5">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-primary-foreground ${
          level >= 10 ? 'bg-gradient-to-br from-amber-500 to-yellow-600' :
          level >= 7 ? 'bg-gradient-to-br from-purple-500 to-violet-600' :
          level >= 4 ? 'bg-gradient-to-br from-blue-500 to-cyan-600' :
          'bg-gradient-to-br from-green-500 to-emerald-600'
        }`}>
          {level}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <span className="text-xs font-semibold text-foreground">Level {level}</span>
            <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium ${
              diff.label === 'Expert' ? 'bg-red-500/20 text-red-400' :
              diff.label === 'Hard' ? 'bg-purple-500/20 text-purple-400' :
              diff.label === 'Medium' ? 'bg-blue-500/20 text-blue-400' :
              'bg-green-500/20 text-green-400'
            }`}>
              {diff.label}
            </span>
          </div>
          <Progress value={progress} className="h-1.5 w-20" />
        </div>
      </div>
      {gamesPlayed !== undefined && (
        <div className="ml-auto flex gap-3 text-[10px] text-muted-foreground">
          <span>{gamesPlayed} played</span>
          <span>{gamesWon} won</span>
        </div>
      )}
    </div>
  );
};

export default GameLevelBadge;
