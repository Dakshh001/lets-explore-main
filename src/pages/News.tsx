import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';
import { fetchNewsArticles, triggerNewsFetch, searchNewsSuggestions, getVideoNewsForCategory, CATEGORIES, type NewsArticle, type VideoNews } from '@/lib/news-api';
import { Loader2, Search, TrendingUp, Globe, Clock, ChevronRight, Eye, Heart, MessageSquare, X, Play, Video, ExternalLink, Flame, Radio, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';

const News = () => {
  const navigate = useNavigate();
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [breakingNews, setBreakingNews] = useState<NewsArticle | null>(null);
  const [trendingArticles, setTrendingArticles] = useState<NewsArticle[]>([]);
  const [videoNews, setVideoNews] = useState<VideoNews[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [category, setCategory] = useState('general');
  const [search, setSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [offset, setOffset] = useState(0);
  const [lastFetch, setLastFetch] = useState<Record<string, number>>({});
  const searchRef = useRef<HTMLDivElement>(null);
  const LIMIT = 20;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const loadArticles = useCallback(async (cat: string, searchQ: string, off = 0, append = false) => {
    if (!append) setLoading(true);
    else setLoadingMore(true);
    try {
      const { articles: data, count } = await fetchNewsArticles({
        category: cat === 'all' ? undefined : cat,
        search: searchQ || undefined,
        limit: LIMIT,
        offset: off,
      });
      if (append) {
        setArticles(prev => [...prev, ...data]);
      } else {
        setArticles(data);
      }
      setTotalCount(count);
    } catch (e) {
      console.error('Failed to load articles:', e);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  const loadHighlights = useCallback(async () => {
    try {
      const { articles: breaking } = await fetchNewsArticles({ breaking: true, limit: 1 });
      setBreakingNews(breaking[0] || null);
      const { articles: trending } = await fetchNewsArticles({ limit: 5 });
      setTrendingArticles(trending.slice(0, 5));
    } catch (e) {
      console.error(e);
    }
  }, []);

  const fetchFromAPI = useCallback(async (cat: string) => {
    const now = Date.now();
    if (lastFetch[cat] && now - lastFetch[cat] < 5 * 60 * 1000) return;
    setLastFetch(prev => ({ ...prev, [cat]: now }));
    await triggerNewsFetch(cat);
  }, [lastFetch]);

  useEffect(() => {
    fetchFromAPI(category).then(() => {
      loadArticles(category, searchQuery);
      loadHighlights();
    });
    setVideoNews(getVideoNewsForCategory(category));
  }, [category]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchFromAPI(category).then(() => loadArticles(category, searchQuery));
    }, 60000);
    return () => clearInterval(interval);
  }, [category, searchQuery, fetchFromAPI]);

  useEffect(() => {
    if (search.length >= 2) {
      searchNewsSuggestions(search).then(setSuggestions);
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [search]);

  const handleSearch = () => {
    setSearchQuery(search);
    setOffset(0);
    setShowSuggestions(false);
    loadArticles(category, search, 0);
  };

  const clearSearch = () => {
    setSearch('');
    setSearchQuery('');
    setOffset(0);
    loadArticles(category, '', 0);
  };

  const loadMore = () => {
    const newOffset = offset + LIMIT;
    setOffset(newOffset);
    loadArticles(category, searchQuery, newOffset, true);
  };

  const openArticle = (id: string) => navigate(`/news/${id}`);

  const timeAgo = (date: string) => {
    try { return formatDistanceToNow(new Date(date), { addSuffix: true }); }
    catch { return date; }
  };

  const currentCat = CATEGORIES.find(c => c.value === category);

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-2 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-4 h-4" /> Back
            </Button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-display font-bold">
                <span className="text-gradient">📰 Lets Explore News</span>
              </h1>
              <p className="text-xs text-muted-foreground mt-1">Live • Auto-updating • {totalCount} articles</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/live-news')} className="gap-2 border-destructive/30 text-destructive hover:bg-destructive/10">
              <Radio className="w-4 h-4 animate-pulse" /> Live TV
            </Button>
          </div>

          <div ref={searchRef} className="relative w-full sm:w-80">
            <div className="flex gap-1">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search India, USA, Iran, War..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                  className="pl-9 pr-8"
                />
                {search && (
                  <button onClick={clearSearch} className="absolute right-2 top-1/2 -translate-y-1/2">
                    <X className="w-4 h-4 text-muted-foreground" />
                  </button>
                )}
              </div>
              <Button size="sm" onClick={handleSearch} className="gradient-primary text-primary-foreground">Go</Button>
            </div>
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute z-50 top-full mt-1 w-full bg-card border border-border rounded-lg shadow-card overflow-hidden">
                {suggestions.map((s, i) => (
                  <button key={i} onClick={() => { setSearch(s); setSearchQuery(s); setShowSuggestions(false); loadArticles(category, s, 0); }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-secondary transition-colors truncate">
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Category bar - scrollable */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1 -mx-1 px-1">
          {CATEGORIES.map(c => (
            <button key={c.value} onClick={() => { setCategory(c.value); setOffset(0); }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                category === c.value
                  ? 'gradient-primary text-primary-foreground shadow-glow scale-105'
                  : 'bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary/80'
              }`}>
              {c.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : (
          <>
            {/* Breaking news banner */}
            {breakingNews && !searchQuery && category === 'general' && (
              <button onClick={() => openArticle(breakingNews.id)}
                className="w-full group relative rounded-xl overflow-hidden border border-destructive/30 shadow-card animate-scale-in">
                <div className="relative h-56 sm:h-72">
                  {breakingNews.image_url ? (
                    <img src={breakingNews.image_url} alt={breakingNews.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full bg-secondary" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-5">
                    <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-destructive text-destructive-foreground mb-3 animate-pulse">
                      🔴 BREAKING NEWS
                    </span>
                    <h2 className="text-lg sm:text-2xl font-display font-bold leading-tight mb-2">{breakingNews.title}</h2>
                    <p className="text-sm text-muted-foreground line-clamp-2">{breakingNews.description}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                      <span>{breakingNews.source_name}</span>
                      <span>•</span>
                      <span>{timeAgo(breakingNews.published_at)}</span>
                    </div>
                  </div>
                </div>
              </button>
            )}

            {/* Video News Section */}
            {videoNews.length > 0 && !searchQuery && (
              <div className="space-y-3">
                <h2 className="font-display font-bold text-sm flex items-center gap-2">
                  <Video className="w-4 h-4 text-primary" />
                  📺 Video News {currentCat ? `- ${currentCat.label}` : ''}
                </h2>
                <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
                  {videoNews.map(v => (
                    <a key={v.id} href={v.videoUrl} target="_blank" rel="noopener noreferrer"
                      className="flex-shrink-0 w-56 group">
                      <div className="relative rounded-lg overflow-hidden aspect-video bg-secondary">
                        <img src={v.thumbnail} alt={v.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                        <div className="absolute inset-0 bg-background/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="w-10 h-10 rounded-full bg-destructive/90 flex items-center justify-center">
                            <Play className="w-5 h-5 text-destructive-foreground fill-current" />
                          </div>
                        </div>
                        <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-background/80 text-[10px] font-bold text-destructive">
                          {v.duration}
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-background to-transparent p-2">
                          <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Play className="w-3 h-3" /> {v.source}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs font-medium mt-1.5 line-clamp-2 group-hover:text-primary transition-colors">{v.title}</p>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Main content */}
              <div className="lg:col-span-2 space-y-4">
                {searchQuery && (
                  <div className="text-sm text-muted-foreground">
                    Showing results for "<span className="text-foreground font-medium">{searchQuery}</span>" — {totalCount} found
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {articles.map((article, i) => (
                    <button key={article.id} onClick={() => openArticle(article.id)}
                      className={`group text-left rounded-xl border border-border bg-card overflow-hidden hover:shadow-glow transition-all duration-300 ${
                        i === 0 && !searchQuery ? 'sm:col-span-2' : ''
                      }`}>
                      {article.image_url && (
                        <div className={`overflow-hidden ${i === 0 && !searchQuery ? 'h-48 sm:h-60' : 'h-36'}`}>
                          <img src={article.image_url} alt={article.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                        </div>
                      )}
                      <div className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium capitalize">{article.category}</span>
                          <span className="text-[10px] text-muted-foreground">{timeAgo(article.published_at)}</span>
                          {article.is_breaking && <span className="text-[10px] px-1.5 py-0.5 rounded bg-destructive/20 text-destructive font-bold">BREAKING</span>}
                        </div>
                        <h3 className={`font-display font-semibold leading-tight mb-2 group-hover:text-primary transition-colors ${
                          i === 0 && !searchQuery ? 'text-base sm:text-lg' : 'text-sm'
                        }`}>{article.title}</h3>
                        {/* Show more description content */}
                        {article.description && (
                          <p className={`text-xs text-muted-foreground ${i === 0 && !searchQuery ? 'line-clamp-4' : 'line-clamp-3'}`}>
                            {article.description}
                          </p>
                        )}
                        {/* Show preview of full content */}
                        {article.content && i === 0 && !searchQuery && (
                          <p className="text-xs text-foreground/70 mt-2 line-clamp-3 border-l-2 border-primary/30 pl-2">
                            {article.content.substring(0, 300)}...
                          </p>
                        )}
                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            {article.source_name && <span className="font-medium">{article.source_name}</span>}
                            <div className="flex items-center gap-1"><Eye className="w-3 h-3" />{article.view_count}</div>
                            <div className="flex items-center gap-1"><Heart className="w-3 h-3" />{article.like_count}</div>
                            <div className="flex items-center gap-1"><MessageSquare className="w-3 h-3" />{article.comment_count}</div>
                          </div>
                          <span className="text-[10px] text-primary font-medium flex items-center gap-1">
                            Read Full <ChevronRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                {articles.length === 0 && (
                  <div className="text-center py-16 text-muted-foreground space-y-2">
                    <p className="text-lg">No articles found</p>
                    <p className="text-sm">Try a different category or search term</p>
                  </div>
                )}

                {articles.length < totalCount && (
                  <div className="flex justify-center pt-4">
                    <Button variant="outline" onClick={loadMore} disabled={loadingMore} className="rounded-full">
                      {loadingMore ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                      Load More Articles ({totalCount - articles.length} remaining)
                    </Button>
                  </div>
                )}
              </div>

              {/* Sidebar */}
              <div className="space-y-5">
                {/* Trending */}
                <div className="rounded-xl border border-border bg-card p-4">
                  <h3 className="font-display font-bold text-sm flex items-center gap-2 mb-4">
                    <Flame className="w-4 h-4 text-destructive" /> Trending Now
                  </h3>
                  <div className="space-y-3">
                    {trendingArticles.map((a, i) => (
                      <button key={a.id} onClick={() => openArticle(a.id)}
                        className="flex gap-3 w-full text-left group">
                        <span className="text-xl font-display font-bold text-primary/30">{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium leading-snug line-clamp-2 group-hover:text-primary transition-colors">{a.title}</p>
                          <p className="text-[10px] text-muted-foreground mt-1">{a.source_name} • {timeAgo(a.published_at)}</p>
                        </div>
                        {a.image_url && (
                          <img src={a.image_url} alt="" className="w-12 h-12 rounded-lg object-cover flex-shrink-0" loading="lazy" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Browse Topics */}
                <div className="rounded-xl border border-border bg-card p-4">
                  <h3 className="font-display font-bold text-sm flex items-center gap-2 mb-3">
                    <Globe className="w-4 h-4 text-primary" /> Browse Topics
                  </h3>
                  <div className="space-y-0.5 max-h-64 overflow-y-auto scrollbar-hide">
                    {CATEGORIES.map(c => (
                      <button key={c.value} onClick={() => { setCategory(c.value); setOffset(0); }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors ${
                          category === c.value ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                        }`}>
                        {c.label}
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live indicator */}
                <div className="rounded-xl border border-border bg-card p-4">
                  <h3 className="font-display font-bold text-sm flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-primary" /> Auto-Updating
                  </h3>
                  <p className="text-[10px] text-muted-foreground">News from India, USA, Middle East, Europe & more — refreshes every 60 seconds with full articles.</p>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-[10px] text-green-500 font-medium">Live</span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
};

export default News;
