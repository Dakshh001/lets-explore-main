import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { getFollowerCount } from '@/lib/social-api';
import { Shield, Lock, Check, Coins, Eye, Sparkles, Crown, Zap, Star, Award, Gem, Trophy, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

interface Level {
  name: string;
  followers: number;
  icon: React.FC<any>;
  color: string;
  gradient: string;
  benefits: { icon: React.FC<any>; text: string }[];
  coinReward: number;
}

const LEVELS: Level[] = [
  {
    name: 'Bronze', followers: 0, icon: Shield, color: 'text-orange-400', gradient: 'from-orange-500 to-amber-600',
    coinReward: 100,
    benefits: [
      { icon: Coins, text: '100 welcome coins' },
      { icon: Eye, text: 'Basic feed visibility' },
      { icon: Shield, text: 'Bronze profile badge' },
    ],
  },
  {
    name: 'Silver', followers: 1000, icon: Star, color: 'text-gray-300', gradient: 'from-gray-300 to-gray-500',
    coinReward: 500,
    benefits: [
      { icon: Coins, text: '500 bonus coins' },
      { icon: Eye, text: '2x feed visibility boost' },
      { icon: Star, text: 'Silver profile badge' },
      { icon: Sparkles, text: 'Access to post boosting' },
    ],
  },
  {
    name: 'Gold', followers: 10000, icon: Crown, color: 'text-yellow-400', gradient: 'from-yellow-400 to-amber-500',
    coinReward: 2000,
    benefits: [
      { icon: Coins, text: '2,000 bonus coins' },
      { icon: Eye, text: '5x feed visibility boost' },
      { icon: Crown, text: 'Gold profile badge with glow' },
      { icon: Sparkles, text: 'Priority in search results' },
      { icon: Zap, text: 'Early access to new features' },
    ],
  },
  {
    name: 'Platinum', followers: 20000, icon: Award, color: 'text-cyan-300', gradient: 'from-cyan-400 to-blue-500',
    coinReward: 5000,
    benefits: [
      { icon: Coins, text: '5,000 bonus coins' },
      { icon: Eye, text: '10x feed visibility boost' },
      { icon: Award, text: 'Platinum animated badge' },
      { icon: Sparkles, text: 'Featured creator spotlight' },
      { icon: Zap, text: 'Priority support' },
      { icon: Crown, text: 'Exclusive coupon deals' },
    ],
  },
  {
    name: 'Diamond', followers: 35000, icon: Gem, color: 'text-violet-400', gradient: 'from-violet-400 to-purple-600',
    coinReward: 10000,
    benefits: [
      { icon: Coins, text: '10,000 bonus coins' },
      { icon: Eye, text: '20x feed visibility boost' },
      { icon: Gem, text: 'Diamond holographic badge' },
      { icon: Sparkles, text: 'Top of Explore & Trending' },
      { icon: Zap, text: 'Custom profile themes' },
      { icon: Crown, text: 'Revenue sharing eligibility' },
    ],
  },
  {
    name: 'Legend', followers: 50000, icon: Trophy, color: 'text-rose-400', gradient: 'from-rose-500 to-pink-600',
    coinReward: 25000,
    benefits: [
      { icon: Coins, text: '25,000 bonus coins' },
      { icon: Eye, text: 'Maximum feed visibility' },
      { icon: Trophy, text: 'Legendary animated badge' },
      { icon: Sparkles, text: 'Verified creator status' },
      { icon: Zap, text: 'Dedicated account manager' },
      { icon: Crown, text: 'Exclusive monetization tools' },
      { icon: Star, text: 'Beta access to all features' },
    ],
  },
];

const getCurrentLevel = (followers: number): number => {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (followers >= LEVELS[i].followers) return i;
  }
  return 0;
};

const CreatorLevels = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [followers, setFollowers] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    getFollowerCount(user.id).then(count => {
      setFollowers(count);
      setLoading(false);
    });
  }, [user]);

  const currentLevelIdx = getCurrentLevel(followers);
  const currentLevel = LEVELS[currentLevelIdx];
  const nextLevel = LEVELS[currentLevelIdx + 1];
  const progressToNext = nextLevel
    ? Math.min(((followers - currentLevel.followers) / (nextLevel.followers - currentLevel.followers)) * 100, 100)
    : 100;

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-20">
          <div className="animate-pulse-glow w-12 h-12 rounded-full gradient-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="w-8 h-8" onClick={() => navigate('/profile')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-display font-bold text-foreground">Creator Levels</h1>
        </div>

        {/* Current Level Hero */}
        <Card className="border-border overflow-hidden">
          <div className={`bg-gradient-to-r ${currentLevel.gradient} p-6 text-white`}>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <currentLevel.icon className="w-8 h-8" />
              </div>
              <div className="flex-1">
                <p className="text-sm opacity-80">Your Current Level</p>
                <h2 className="text-2xl font-display font-bold">{currentLevel.name}</h2>
                <p className="text-sm opacity-80 mt-0.5">{followers.toLocaleString()} followers</p>
              </div>
            </div>

            {nextLevel && (
              <div className="mt-5">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="opacity-80">Progress to {nextLevel.name}</span>
                  <span className="font-semibold">{followers.toLocaleString()} / {nextLevel.followers.toLocaleString()}</span>
                </div>
                <div className="h-2.5 bg-white/20 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-white rounded-full transition-all duration-700"
                    style={{ width: `${progressToNext}%` }}
                  />
                </div>
                <p className="text-xs opacity-70 mt-1.5">
                  {(nextLevel.followers - followers).toLocaleString()} more followers needed
                </p>
              </div>
            )}
            {!nextLevel && (
              <p className="mt-4 text-sm opacity-90 font-semibold">🎉 You've reached the highest level!</p>
            )}
          </div>
        </Card>

        {/* All Levels */}
        <div className="space-y-3">
          {LEVELS.map((level, idx) => {
            const isUnlocked = idx <= currentLevelIdx;
            const isCurrent = idx === currentLevelIdx;
            const isNext = idx === currentLevelIdx + 1;
            const LevelIcon = level.icon;

            return (
              <Card
                key={level.name}
                className={`border transition-all ${
                  isCurrent ? 'border-primary ring-1 ring-primary/30' : isUnlocked ? 'border-border' : 'border-border opacity-60'
                }`}
              >
                <CardContent className="p-4">
                  {/* Level Header */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${level.gradient} flex items-center justify-center shrink-0`}>
                      {isUnlocked ? (
                        <LevelIcon className="w-5 h-5 text-white" />
                      ) : (
                        <Lock className="w-4 h-4 text-white/70" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className={`font-display font-bold ${level.color}`}>{level.name}</h3>
                        {isCurrent && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/20 text-primary font-semibold">CURRENT</span>
                        )}
                        {isNext && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-secondary text-muted-foreground font-semibold">NEXT</span>
                        )}
                        {isUnlocked && !isCurrent && (
                          <Check className="w-4 h-4 text-green-500" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {level.followers === 0 ? 'Starting level' : `${level.followers.toLocaleString()} followers required`}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="flex items-center gap-1 text-yellow-500 text-sm font-bold">
                        <Coins className="w-3.5 h-3.5" />
                        +{level.coinReward.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Benefits */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {level.benefits.map((benefit, bi) => {
                      const BenefitIcon = benefit.icon;
                      return (
                        <div key={bi} className="flex items-center gap-2 py-1">
                          <BenefitIcon className={`w-3.5 h-3.5 shrink-0 ${isUnlocked ? level.color : 'text-muted-foreground'}`} />
                          <span className={`text-xs ${isUnlocked ? 'text-foreground' : 'text-muted-foreground'}`}>{benefit.text}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Progress for next level */}
                  {isNext && (
                    <div className="mt-3 pt-3 border-t border-border">
                      <div className="flex justify-between text-[11px] text-muted-foreground mb-1">
                        <span>Progress</span>
                        <span>{Math.round(progressToNext)}%</span>
                      </div>
                      <Progress value={progressToNext} className="h-1.5" />
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
};

export default CreatorLevels;
