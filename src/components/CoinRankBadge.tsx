import React from 'react';
import { Shield } from 'lucide-react';

type Rank = 'Bronze' | 'Silver' | 'Gold' | 'Diamond';

const getRank = (balance: number, totalLikes: number): { rank: Rank; color: string; bgColor: string } => {
  const score = balance + totalLikes * 5;
  if (score >= 2000) return { rank: 'Diamond', color: 'text-cyan-400', bgColor: 'bg-cyan-400/10' };
  if (score >= 1000) return { rank: 'Gold', color: 'text-yellow-400', bgColor: 'bg-yellow-400/10' };
  if (score >= 500) return { rank: 'Silver', color: 'text-gray-300', bgColor: 'bg-gray-300/10' };
  return { rank: 'Bronze', color: 'text-orange-400', bgColor: 'bg-orange-400/10' };
};

interface CoinRankBadgeProps {
  balance: number;
  totalLikes: number;
  size?: 'sm' | 'md';
}

const CoinRankBadge: React.FC<CoinRankBadgeProps> = ({ balance, totalLikes, size = 'md' }) => {
  const { rank, color, bgColor } = getRank(balance, totalLikes);
  const isSmall = size === 'sm';

  return (
    <span className={`inline-flex items-center gap-1 ${isSmall ? 'px-1.5 py-0.5' : 'px-2.5 py-1'} rounded-full ${bgColor} ${color} font-semibold ${isSmall ? 'text-[10px]' : 'text-xs'}`}>
      <Shield className={`${isSmall ? 'w-3 h-3' : 'w-3.5 h-3.5'}`} />
      {rank}
    </span>
  );
};

export default CoinRankBadge;
export { getRank };
