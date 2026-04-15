import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('GNEWS_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'GNEWS_API_KEY not configured' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const body = await req.json().catch(() => ({}));
    const category = body.category || 'general';
    const country = body.country || '';
    const lang = body.lang || 'en';

    // Map custom categories to GNews API params
    let apiCategory = category;
    let apiCountry = country;
    let searchQuery = '';

    // Extended category mappings for more comprehensive news
    const categoryMap: Record<string, { category: string; country: string; search: string }> = {
      'india': { category: 'general', country: 'in', search: '' },
      'world': { category: 'general', country: '', search: '' },
      'politics': { category: 'general', country: '', search: 'politics government election parliament' },
      'war': { category: 'general', country: '', search: 'war conflict military attack defense ukraine russia iran israel' },
      'usa': { category: 'general', country: 'us', search: '' },
      'middle-east': { category: 'general', country: '', search: 'Iran Iraq Syria Lebanon Israel Palestine Middle East' },
      'asia': { category: 'general', country: '', search: 'China Japan Korea India Pakistan Asia' },
      'europe': { category: 'general', country: '', search: 'Europe EU Germany France UK Britain' },
      'crime': { category: 'general', country: '', search: 'crime murder arrest police investigation' },
      'economy': { category: 'business', country: '', search: 'economy GDP inflation market stocks recession' },
      'climate': { category: 'science', country: '', search: 'climate change global warming environment disaster' },
    };

    if (categoryMap[category]) {
      const mapped = categoryMap[category];
      apiCategory = mapped.category;
      apiCountry = mapped.country;
      searchQuery = mapped.search;
    }

    // Build GNews API URL - fetch max articles
    let url: string;
    if (searchQuery) {
      url = `https://gnews.io/api/v4/search?q=${encodeURIComponent(searchQuery)}&lang=${lang}&max=10&apikey=${apiKey}&expand=content`;
      if (apiCountry) url += `&country=${apiCountry}`;
    } else {
      url = `https://gnews.io/api/v4/top-headlines?category=${apiCategory}&lang=${lang}&max=10&apikey=${apiKey}&expand=content`;
      if (apiCountry) url += `&country=${apiCountry}`;
    }

    console.log(`Fetching news: category=${category}, country=${apiCountry}, search=${searchQuery}`);

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok || !data.articles) {
      console.error('GNews API error:', data);
      return new Response(JSON.stringify({ error: data.errors?.[0] || 'Failed to fetch news', cached: true }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    let inserted = 0;
    for (const article of data.articles) {
      // Get full content - use content field which has expanded text
      const fullContent = article.content || article.description || '';
      
      const { error } = await supabase.from('news_articles').upsert({
        title: article.title,
        description: article.description,
        content: fullContent,
        url: article.url,
        image_url: article.image,
        source_name: article.source?.name,
        source_url: article.source?.url,
        author: article.source?.name,
        category,
        country: apiCountry || 'global',
        published_at: article.publishedAt,
        is_breaking: inserted === 0 && (category === 'general' || category === 'war'),
      }, { onConflict: 'url', ignoreDuplicates: true });

      if (!error) inserted++;
    }

    console.log(`Inserted ${inserted} new articles for ${category}`);

    return new Response(JSON.stringify({ success: true, inserted, total: data.articles.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
