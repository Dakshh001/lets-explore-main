import React from 'react';
import { getActiveTheme } from '@/lib/theme-engine';
import { Sparkles } from 'lucide-react';

const FestivalBanner: React.FC = () => {
  const { festivalBanner } = getActiveTheme();

  if (!festivalBanner) return null;

  return (
    <div className="w-full py-1.5 px-4 bg-gradient-to-r from-primary/20 via-accent/20 to-primary/20 border-b border-primary/20 flex items-center justify-center gap-2">
      <Sparkles className="w-3.5 h-3.5 text-primary animate-pulse" />
      <p className="text-[11px] font-semibold text-foreground tracking-wide">{festivalBanner}</p>
      <Sparkles className="w-3.5 h-3.5 text-primary animate-pulse" />
    </div>
  );
};

export default FestivalBanner;
