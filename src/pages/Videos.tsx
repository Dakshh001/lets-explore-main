import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchPosts, type Post } from '@/lib/api';
import AppLayout from '@/components/AppLayout';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Eye, Clock, Play, SlidersHorizontal, ArrowLeft } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';

const Videos = () => {
  const navigate = useNavigate();
  const [videos, setVideos] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'latest' | 'views'>('latest');

  useEffect(() => {
    fetchPosts('video', 100).then(data => {
      setVideos(data);
      setLoading(false);
    });
  }, []);

  const filtered = videos
    .filter(v => !search || v.caption?.toLowerCase().includes(search.toLowerCase()) || v.content?.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => sort === 'views' ? b.view_count - a.view_count : new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-2 text-muted-foreground hover:text-foreground mb-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search videos..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-10 bg-secondary border-border"
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="shrink-0">
                <SlidersHorizontal className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setSort('latest')} className={sort === 'latest' ? 'bg-secondary' : ''}>
                <Clock className="w-4 h-4 mr-2" /> Latest
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSort('views')} className={sort === 'views' ? 'bg-secondary' : ''}>
                <Eye className="w-4 h-4 mr-2" /> Most Views
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-video rounded-xl" />
                <div className="flex gap-3">
                  <Skeleton className="w-9 h-9 rounded-full shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <Play className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground text-lg">No videos found</p>
            <p className="text-muted-foreground text-sm mt-1">Upload long-form content to see it here</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map(video => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

const VideoCard: React.FC<{ video: Post }> = ({ video }) => (
  <Link to={`/video/${video.id}`} className="group block space-y-3 animate-fade-in">
    {/* Thumbnail */}
    <div className="relative aspect-video rounded-xl overflow-hidden bg-secondary">
      {video.thumbnail_url || video.media_url ? (
        <img
          src={video.thumbnail_url || video.media_url!}
          alt={video.caption || 'Video'}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <Play className="w-10 h-10 text-muted-foreground" />
        </div>
      )}
      {/* Play overlay */}
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
        <div className="w-12 h-12 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center">
          <Play className="w-6 h-6 text-white ml-0.5" />
        </div>
      </div>
      {/* Duration badge placeholder */}
      <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[10px] font-semibold">
        Video
      </div>
    </div>

    {/* Info */}
    <div className="flex gap-3">
      <Avatar className="w-9 h-9 shrink-0 ring-1 ring-border">
        {video.profile?.avatar_url ? (
          <img src={video.profile.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
        ) : (
          <AvatarFallback className="bg-secondary text-foreground text-xs font-bold">
            {video.profile?.username?.[0]?.toUpperCase() || 'U'}
          </AvatarFallback>
        )}
      </Avatar>
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-semibold text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
          {video.caption || video.content || 'Untitled Video'}
        </h3>
        <p className="text-xs text-muted-foreground mt-1">{video.profile?.username || 'Unknown'}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
          <span>{video.view_count} views</span>
          <span>•</span>
          <span>{formatDistanceToNow(new Date(video.created_at), { addSuffix: true })}</span>
        </div>
      </div>
    </div>
  </Link>
);

export default Videos;
