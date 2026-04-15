import { supabase } from '@/integrations/supabase/client';

export interface NewsArticle {
  id: string;
  title: string;
  description: string | null;
  content: string | null;
  url: string;
  image_url: string | null;
  source_name: string | null;
  source_url: string | null;
  author: string | null;
  category: string;
  country: string;
  published_at: string;
  fetched_at: string;
  view_count: number;
  like_count: number;
  comment_count: number;
  is_breaking: boolean;
}

export interface NewsComment {
  id: string;
  article_id: string;
  user_id: string;
  content: string;
  created_at: string;
  profile?: { username: string; avatar_url: string | null };
}

const CATEGORIES = [
  { label: '🔥 Top Stories', value: 'general', icon: '🔥' },
  { label: '🇮🇳 India', value: 'india', icon: '🇮🇳' },
  { label: '🇺🇸 USA', value: 'usa', icon: '🇺🇸' },
  { label: '🌍 World', value: 'world', icon: '🌍' },
  { label: '⚔️ War & Conflict', value: 'war', icon: '⚔️' },
  { label: '🕌 Middle East', value: 'middle-east', icon: '🕌' },
  { label: '🏛️ Politics', value: 'politics', icon: '🏛️' },
  { label: '🌏 Asia', value: 'asia', icon: '🌏' },
  { label: '🇪🇺 Europe', value: 'europe', icon: '🇪🇺' },
  { label: '💼 Business', value: 'business', icon: '💼' },
  { label: '📈 Economy', value: 'economy', icon: '📈' },
  { label: '⚽ Sports', value: 'sports', icon: '⚽' },
  { label: '💻 Technology', value: 'technology', icon: '💻' },
  { label: '🎬 Entertainment', value: 'entertainment', icon: '🎬' },
  { label: '🔬 Science', value: 'science', icon: '🔬' },
  { label: '❤️ Health', value: 'health', icon: '❤️' },
  { label: '🚨 Crime', value: 'crime', icon: '🚨' },
  { label: '🌡️ Climate', value: 'climate', icon: '🌡️' },
];

// Video news sources - curated video news from YouTube/other sources
export interface VideoNews {
  id: string;
  title: string;
  thumbnail: string;
  videoUrl: string;
  source: string;
  duration: string;
  category: string;
  publishedAt: string;
}

export { CATEGORIES };

// Trigger a fetch from the edge function
export const triggerNewsFetch = async (category = 'general', country = '') => {
  try {
    const { data, error } = await supabase.functions.invoke('fetch-news', {
      body: { category, country },
    });
    if (error) console.warn('News fetch warning:', error);
    return data;
  } catch (e) {
    console.warn('News fetch failed, using cached:', e);
    return null;
  }
};

// Fetch articles from database
export const fetchNewsArticles = async (opts: {
  category?: string;
  country?: string;
  limit?: number;
  offset?: number;
  search?: string;
  breaking?: boolean;
}): Promise<{ articles: NewsArticle[]; count: number }> => {
  let query = supabase
    .from('news_articles')
    .select('*', { count: 'exact' })
    .order('published_at', { ascending: false });

  if (opts.category && opts.category !== 'all') {
    query = query.eq('category', opts.category);
  }
  if (opts.country) {
    query = query.eq('country', opts.country);
  }
  if (opts.breaking) {
    query = query.eq('is_breaking', true);
  }
  if (opts.search) {
    query = query.or(`title.ilike.%${opts.search}%,description.ilike.%${opts.search}%,content.ilike.%${opts.search}%`);
  }

  const limit = opts.limit || 20;
  const offset = opts.offset || 0;
  query = query.range(offset, offset + limit - 1);

  const { data, error, count } = await query;
  if (error) throw error;
  return { articles: (data as NewsArticle[]) || [], count: count || 0 };
};

// Fetch single article
export const fetchNewsArticle = async (id: string): Promise<NewsArticle | null> => {
  const { data, error } = await supabase
    .from('news_articles')
    .select('*')
    .eq('id', id)
    .single();
  if (error) return null;

  // Increment view count
  await supabase
    .from('news_articles')
    .update({ view_count: (data.view_count || 0) + 1 })
    .eq('id', id);

  return data as NewsArticle;
};

// Search suggestions
export const searchNewsSuggestions = async (query: string): Promise<string[]> => {
  if (query.length < 2) return [];
  const { data } = await supabase
    .from('news_articles')
    .select('title')
    .ilike('title', `%${query}%`)
    .limit(5);
  return data?.map(d => d.title) || [];
};

// Like/unlike
export const toggleNewsLike = async (articleId: string, userId: string) => {
  const { data: existing } = await supabase
    .from('news_likes')
    .select('id')
    .eq('article_id', articleId)
    .eq('user_id', userId)
    .maybeSingle();
  if (existing) {
    await supabase.from('news_likes').delete().eq('id', existing.id);
    return false;
  } else {
    await supabase.from('news_likes').insert({ article_id: articleId, user_id: userId });
    return true;
  }
};

export const checkNewsLiked = async (articleId: string, userId: string) => {
  const { data } = await supabase
    .from('news_likes')
    .select('id')
    .eq('article_id', articleId)
    .eq('user_id', userId)
    .maybeSingle();
  return !!data;
};

// Comments
export const fetchNewsComments = async (articleId: string): Promise<NewsComment[]> => {
  const { data: comments, error } = await supabase
    .from('news_comments')
    .select('*')
    .eq('article_id', articleId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  if (!comments?.length) return [];

  const userIds = [...new Set(comments.map(c => c.user_id))];
  const { data: profiles } = await supabase
    .from('profiles')
    .select('user_id, username, avatar_url')
    .in('user_id', userIds);
  const profileMap = new Map(profiles?.map(p => [p.user_id, p]) ?? []);

  return comments.map(c => ({
    ...c,
    profile: profileMap.get(c.user_id) as { username: string; avatar_url: string | null } | undefined,
  }));
};

export const addNewsComment = async (articleId: string, userId: string, content: string) => {
  const { data, error } = await supabase
    .from('news_comments')
    .insert({ article_id: articleId, user_id: userId, content })
    .select()
    .single();
  if (error) throw error;
  return data;
};

// Fetch video news from YouTube search (curated links)
export const getVideoNewsForCategory = (category: string): VideoNews[] => {
  // Curated video news - these are search URLs that will open YouTube
  const videosByCategory: Record<string, VideoNews[]> = {
    general: [
      { id: 'v1', title: 'World News Today - Latest Headlines', thumbnail: 'https://images.unsplash.com/photo-1504711434969-e33886168d6c?w=400&h=225&fit=crop', videoUrl: 'https://www.youtube.com/results?search_query=world+news+today+live', source: 'Global News', duration: 'LIVE', category: 'general', publishedAt: new Date().toISOString() },
      { id: 'v2', title: 'Breaking News - Top Stories Right Now', thumbnail: 'https://images.unsplash.com/photo-1495020689067-958852a7765e?w=400&h=225&fit=crop', videoUrl: 'https://www.youtube.com/results?search_query=breaking+news+today+live', source: 'News Live', duration: 'LIVE', category: 'general', publishedAt: new Date().toISOString() },
    ],
    india: [
      { id: 'vi1', title: 'India News Today - Latest Updates', thumbnail: 'https://images.unsplash.com/photo-1532375810709-75b1da00537c?w=400&h=225&fit=crop', videoUrl: 'https://www.youtube.com/results?search_query=india+news+today+live+hindi', source: 'India Today', duration: 'LIVE', category: 'india', publishedAt: new Date().toISOString() },
      { id: 'vi2', title: 'Indian Politics & Parliament Updates', thumbnail: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=400&h=225&fit=crop', videoUrl: 'https://www.youtube.com/results?search_query=india+parliament+news+today', source: 'NDTV', duration: '15:30', category: 'india', publishedAt: new Date().toISOString() },
    ],
    usa: [
      { id: 'vu1', title: 'US News & Politics Today', thumbnail: 'https://images.unsplash.com/photo-1501466044931-62695aada8e9?w=400&h=225&fit=crop', videoUrl: 'https://www.youtube.com/results?search_query=us+news+today+live', source: 'CNN', duration: 'LIVE', category: 'usa', publishedAt: new Date().toISOString() },
      { id: 'vu2', title: 'White House Press Briefing', thumbnail: 'https://images.unsplash.com/photo-1585399058947-f68f7c708fdf?w=400&h=225&fit=crop', videoUrl: 'https://www.youtube.com/results?search_query=white+house+press+briefing+today', source: 'CBS News', duration: '45:00', category: 'usa', publishedAt: new Date().toISOString() },
    ],
    war: [
      { id: 'vw1', title: 'War Updates - Latest Conflict News', thumbnail: 'https://images.unsplash.com/photo-1580752300992-559f8e0734e0?w=400&h=225&fit=crop', videoUrl: 'https://www.youtube.com/results?search_query=war+news+today+live+update', source: 'Al Jazeera', duration: 'LIVE', category: 'war', publishedAt: new Date().toISOString() },
      { id: 'vw2', title: 'Ukraine-Russia Conflict Analysis', thumbnail: 'https://images.unsplash.com/photo-1569025690315-52f33f0b0e11?w=400&h=225&fit=crop', videoUrl: 'https://www.youtube.com/results?search_query=ukraine+russia+war+news+today', source: 'BBC News', duration: '22:15', category: 'war', publishedAt: new Date().toISOString() },
      { id: 'vw3', title: 'Middle East Crisis - Latest Updates', thumbnail: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=400&h=225&fit=crop', videoUrl: 'https://www.youtube.com/results?search_query=iran+israel+news+today+live', source: 'Reuters', duration: '18:45', category: 'war', publishedAt: new Date().toISOString() },
    ],
    'middle-east': [
      { id: 'vm1', title: 'Middle East News Today', thumbnail: 'https://images.unsplash.com/photo-1466442929976-97f336a657be?w=400&h=225&fit=crop', videoUrl: 'https://www.youtube.com/results?search_query=middle+east+news+today+live', source: 'Al Jazeera', duration: 'LIVE', category: 'middle-east', publishedAt: new Date().toISOString() },
      { id: 'vm2', title: 'Iran Nuclear Deal & Sanctions Update', thumbnail: 'https://images.unsplash.com/photo-1565967511849-76a60a516170?w=400&h=225&fit=crop', videoUrl: 'https://www.youtube.com/results?search_query=iran+news+today', source: 'France 24', duration: '12:30', category: 'middle-east', publishedAt: new Date().toISOString() },
    ],
    technology: [
      { id: 'vt1', title: 'Tech News Today - Latest in AI & Tech', thumbnail: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&h=225&fit=crop', videoUrl: 'https://www.youtube.com/results?search_query=tech+news+today+AI', source: 'TechCrunch', duration: '10:20', category: 'technology', publishedAt: new Date().toISOString() },
    ],
    sports: [
      { id: 'vs1', title: 'Sports News & Highlights Today', thumbnail: 'https://images.unsplash.com/photo-1461896836934-bd45ea8c3ddb?w=400&h=225&fit=crop', videoUrl: 'https://www.youtube.com/results?search_query=sports+news+today+highlights', source: 'ESPN', duration: 'LIVE', category: 'sports', publishedAt: new Date().toISOString() },
    ],
  };

  return videosByCategory[category] || videosByCategory.general || [];
};
