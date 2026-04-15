import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { GameReward, xpProgress } from '@/hooks/useGameLevel';
import { Trophy, Coins, Star, TrendingUp } from 'lucide-react';

interface GameRewardsProps {
  reward: GameReward;
  onDismiss: () => void;
}

const GameRewards: React.FC<GameRewardsProps> = ({ reward, onDismiss }) => {
  const progress = xpProgress(reward.total_xp, reward.new_level);

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in">
      <Card className="w-full max-w-sm border-primary/50 shadow-glow">
        <CardContent className="p-6 space-y-4 text-center">
          {reward.level_up ? (
            <>
              <div className="text-5xl animate-bounce">🎉</div>
              <h2 className="text-2xl font-display font-bold text-primary">Level Up!</h2>
              <p className="text-muted-foreground">You reached <span className="text-primary font-bold">Level {reward.new_level}</span></p>
            </>
          ) : (
            <>
              <div className="text-4xl">🏆</div>
              <h2 className="text-xl font-display font-bold text-foreground">Game Complete!</h2>
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-secondary rounded-xl p-3">
              <Star className="w-5 h-5 text-yellow-500 mx-auto mb-1" />
              <p className="text-lg font-bold text-foreground">+{reward.xp_earned}</p>
              <p className="text-[10px] text-muted-foreground">XP Earned</p>
            </div>
            <div className="bg-secondary rounded-xl p-3">
              <Coins className="w-5 h-5 text-amber-500 mx-auto mb-1" />
              <p className="text-lg font-bold text-foreground">+{reward.coins_earned}</p>
              <p className="text-[10px] text-muted-foreground">Coins Earned</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Level {reward.new_level}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {reward.best_score > 0 && (
            <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              Best Score: <span className="font-bold text-foreground">{reward.best_score}</span>
            </div>
          )}

          <Button onClick={onDismiss} className="w-full gradient-primary text-primary-foreground">
            Continue
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default GameRewards;
