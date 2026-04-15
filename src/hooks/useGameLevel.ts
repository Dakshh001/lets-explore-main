import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface GameProgress {
  level: number;
  xp: number;
  games_played: number;
  games_won: number;
  best_score: number;
}

export interface GameReward {
  xp_earned: number;
  coins_earned: number;
  new_level: number;
  level_up: boolean;
  total_xp: number;
  best_score: number;
}

// XP needed for each level
export const xpForLevel = (level: number) => level * 100;
export const xpProgress = (xp: number, level: number) => {
  const currentLevelXp = (level - 1) * 100;
  const nextLevelXp = level * 100;
  return ((xp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100;
};

// Difficulty multiplier based on level
export const getDifficultyConfig = (level: number) => ({
  speedMultiplier: 1 + (level - 1) * 0.15,
  obstacleMultiplier: 1 + (level - 1) * 0.2,
  timeMultiplier: Math.max(0.5, 1 - (level - 1) * 0.05),
  scoreMultiplier: 1 + (level - 1) * 0.1,
  label: level <= 3 ? 'Easy' : level <= 6 ? 'Medium' : level <= 9 ? 'Hard' : 'Expert',
});

export const useGameLevel = (gameName: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [progress, setProgress] = useState<GameProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastReward, setLastReward] = useState<GameReward | null>(null);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    const fetch = async () => {
      const { data } = await supabase
        .from('game_progress')
        .select('level, xp, games_played, games_won, best_score')
        .eq('user_id', user.id)
        .eq('game_name', gameName)
        .maybeSingle();
      setProgress(data as GameProgress | null);
      setLoading(false);
    };
    fetch();
  }, [user, gameName]);

  const submitScore = useCallback(async (score: number, won = false) => {
    if (!user) return null;
    try {
      const { data, error } = await supabase.rpc('update_game_progress', {
        p_user_id: user.id,
        p_game_name: gameName,
        p_score: score,
        p_won: won,
      });
      if (error) throw error;
      const reward = data as unknown as GameReward;
      setLastReward(reward);
      setProgress(prev => ({
        level: reward.new_level,
        xp: reward.total_xp,
        games_played: (prev?.games_played || 0) + 1,
        games_won: (prev?.games_won || 0) + (won ? 1 : 0),
        best_score: reward.best_score,
      }));
      if (reward.level_up) {
        toast({ title: `🎉 Level Up!`, description: `You reached Level ${reward.new_level} in ${gameName}!` });
      }
      return reward;
    } catch (err) {
      console.error('Failed to submit score:', err);
      return null;
    }
  }, [user, gameName, toast]);

  const currentLevel = progress?.level || 1;
  const difficulty = getDifficultyConfig(currentLevel);

  return { progress, loading, submitScore, lastReward, setLastReward, currentLevel, difficulty };
};
