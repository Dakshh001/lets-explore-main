import React from 'react';
import { Heart, Eye, MessageSquare, Film, PlayCircle, Grid3X3, Bookmark } from 'lucide-react';
import type { Post } from '@/lib/api';

interface ContentThumbnailProps {
  post: Post;
  type: 'post' | 'reel' | 'video';
  onClick: () => void;
  showHeart?: boolean;
  showBookmark?: boolean;
}

const ContentThumbnail: React.FC<ContentThumbnailProps> = ({ post, type, onClick, showHeart, showBookmark }) => {
  const isReel = type === 'reel';
  const isVideo = type === 'video';
  const TypeIcon = isReel ? Film : isVideo ? PlayCircle : Grid3X3;

  return (
    <button
      onClick={onClick}
      className={`${isReel ? 'aspect-[9/16]' : 'aspect-square'} bg-secondary rounded-xl overflow-hidden relative group cursor-pointer w-full`}
    >
      {/* Media */}
      {post.media_url ? (
        <img
          src={post.thumbnail_url || post.media_url}
          alt=""
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center p-2 bg-secondary">
          {post.caption || post.content ? (
            <p className="text-[10px] text-muted-foreground text-center line-clamp-4">{post.caption || post.content}</p>
          ) : (
            <TypeIcon className="w-6 h-6 text-muted-foreground" />
          )}
        </div>
      )}

      {/* Type badge */}
      {(isReel || isVideo) && (
        <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-md bg-background/60 backdrop-blur-sm flex items-center justify-center">
          <TypeIcon className="w-3 h-3 text-foreground" />
        </div>
      )}

      {/* Bookmark badge */}
      {showBookmark && (
        <div className="absolute top-1.5 left-1.5">
          <Bookmark className="w-3.5 h-3.5 text-primary fill-primary drop-shadow" />
        </div>
      )}

      {/* Bottom gradient */}
      <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-background/60 to-transparent pointer-events-none" />

      {/* Stats on hover */}
      <div className="absolute inset-0 bg-background/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 text-foreground text-xs font-semibold">
        <span className="flex items-center gap-1"><Heart className={`w-3.5 h-3.5 ${showHeart ? 'fill-destructive text-destructive' : ''}`} /> {post.like_count}</span>
        <span className="flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> {post.comment_count}</span>
      </div>

      {/* View count for videos/reels */}
      {(isReel || isVideo) && (
        <div className="absolute bottom-1.5 left-2 flex items-center gap-1 text-foreground text-[10px] font-semibold drop-shadow-md z-10">
          <Eye className="w-3 h-3" />
          <span>{post.view_count >= 1000 ? `${(post.view_count / 1000).toFixed(1)}k` : post.view_count}</span>
        </div>
      )}
    </button>
  );
};

export default ContentThumbnail;
