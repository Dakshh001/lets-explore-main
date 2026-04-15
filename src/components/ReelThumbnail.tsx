import React, { useRef, useEffect, useState } from 'react';
import { Film, Play, Eye } from 'lucide-react';

interface ReelThumbnailProps {
  thumbnailUrl?: string | null;
  mediaUrl?: string | null;
  viewCount: number;
  likeCount: number;
  onClick: () => void;
  compact?: boolean;
}

const ReelThumbnail: React.FC<ReelThumbnailProps> = ({ thumbnailUrl, mediaUrl, viewCount, likeCount, onClick, compact = false }) => {
  const [generatedThumb, setGeneratedThumb] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (thumbnailUrl || !mediaUrl) return;

    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.preload = 'metadata';
    video.playsInline = true;
    video.src = mediaUrl;

    const onLoaded = () => { video.currentTime = 1; };
    const onSeeked = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 270;
        canvas.height = video.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
          if (dataUrl && dataUrl !== 'data:,') {
            setGeneratedThumb(dataUrl);
          } else {
            setFailed(true);
          }
        }
      } catch {
        setFailed(true);
      }
      video.remove();
    };
    const onError = () => { setFailed(true); video.remove(); };

    video.addEventListener('loadeddata', onLoaded);
    video.addEventListener('seeked', onSeeked);
    video.addEventListener('error', onError);

    // Timeout fallback
    const timeout = setTimeout(() => { setFailed(true); video.remove(); }, 5000);
    return () => clearTimeout(timeout);
  }, [thumbnailUrl, mediaUrl]);

  const thumbSrc = thumbnailUrl || generatedThumb;
  const aspect = compact ? 'aspect-square' : 'aspect-[9/16]';

  return (
    <button
      onClick={onClick}
      className={`${aspect} bg-muted rounded-xl overflow-hidden relative group cursor-pointer w-full`}
    >
      {thumbSrc ? (
        <img
          src={thumbSrc}
          alt=""
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
      ) : !failed && mediaUrl ? (
        // Use a hidden video to show first frame as poster
        <video
          src={`${mediaUrl}#t=1`}
          className="w-full h-full object-cover pointer-events-none"
          muted
          preload="metadata"
          playsInline
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-secondary">
          <Film className="w-6 h-6 text-muted-foreground" />
        </div>
      )}

      {/* Play icon overlay */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className={`${compact ? 'w-7 h-7' : 'w-9 h-9'} rounded-full bg-background/40 backdrop-blur-sm flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity`}>
          <Play className={`${compact ? 'w-3 h-3' : 'w-4 h-4'} text-foreground ml-0.5`} />
        </div>
      </div>

      {/* Bottom gradient */}
      <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-background/60 to-transparent pointer-events-none" />

      {/* View count */}
      <div className="absolute bottom-1 left-1.5 flex items-center gap-0.5 text-foreground text-[9px] font-semibold drop-shadow-md">
        <Eye className="w-2.5 h-2.5" />
        <span>{viewCount >= 1000 ? `${(viewCount / 1000).toFixed(1)}k` : viewCount}</span>
      </div>

      {/* Reel icon badge */}
      <div className="absolute top-1 right-1">
        <Film className="w-3 h-3 text-foreground drop-shadow-md" />
      </div>
    </button>
  );
};

export default ReelThumbnail;
