import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

// Vertical 9:16 short-form videos only (portrait orientation)
const VIRAL_VIDEOS = [
  {
    title: "✨ Mesmerizing paint mixing in slow motion",
    video_url: "https://videos.pexels.com/video-files/5532771/5532771-uhd_1440_2560_25fps.mp4",
    thumbnail: "https://images.pexels.com/videos/5532771/pexels-photo-5532771.jpeg?auto=compress&cs=tinysrgb&w=400",
    source: "satisfying",
  },
  {
    title: "🌊 Waves crashing on shore - vertical view",
    video_url: "https://videos.pexels.com/video-files/4763824/4763824-uhd_1440_2560_24fps.mp4",
    thumbnail: "https://images.pexels.com/videos/4763824/pexels-photo-4763824.jpeg?auto=compress&cs=tinysrgb&w=400",
    source: "nature",
  },
  {
    title: "🌸 Beautiful flowers blooming timelapse",
    video_url: "https://videos.pexels.com/video-files/3194277/3194277-uhd_1440_2560_30fps.mp4",
    thumbnail: "https://images.pexels.com/videos/3194277/pexels-photo-3194277.jpeg?auto=compress&cs=tinysrgb&w=400",
    source: "nature",
  },
  {
    title: "☕ Perfect latte art being poured",
    video_url: "https://videos.pexels.com/video-files/4790441/4790441-uhd_1440_2560_25fps.mp4",
    thumbnail: "https://images.pexels.com/videos/4790441/pexels-photo-4790441.jpeg?auto=compress&cs=tinysrgb&w=400",
    source: "food",
  },
  {
    title: "🌅 Stunning golden hour sunset portrait",
    video_url: "https://videos.pexels.com/video-files/4424000/4424000-uhd_1440_2560_24fps.mp4",
    thumbnail: "https://images.pexels.com/videos/4424000/pexels-photo-4424000.jpeg?auto=compress&cs=tinysrgb&w=400",
    source: "travel",
  },
  {
    title: "💃 Street dance performance vibes",
    video_url: "https://videos.pexels.com/video-files/4536092/4536092-uhd_1440_2560_25fps.mp4",
    thumbnail: "https://images.pexels.com/videos/4536092/pexels-photo-4536092.jpeg?auto=compress&cs=tinysrgb&w=400",
    source: "dance",
  },
  {
    title: "🍕 Making pizza from scratch - so satisfying",
    video_url: "https://videos.pexels.com/video-files/3298572/3298572-uhd_1440_2560_25fps.mp4",
    thumbnail: "https://images.pexels.com/videos/3298572/pexels-photo-3298572.jpeg?auto=compress&cs=tinysrgb&w=400",
    source: "food",
  },
  {
    title: "🌿 Rain drops on leaves in macro",
    video_url: "https://videos.pexels.com/video-files/4065924/4065924-uhd_1440_2560_24fps.mp4",
    thumbnail: "https://images.pexels.com/videos/4065924/pexels-photo-4065924.jpeg?auto=compress&cs=tinysrgb&w=400",
    source: "nature",
  },
  {
    title: "🎨 Digital art speed drawing process",
    video_url: "https://videos.pexels.com/video-files/5549629/5549629-uhd_1440_2560_30fps.mp4",
    thumbnail: "https://images.pexels.com/videos/5549629/pexels-photo-5549629.jpeg?auto=compress&cs=tinysrgb&w=400",
    source: "art",
  },
  {
    title: "🏙️ City lights at night - vertical cinematic",
    video_url: "https://videos.pexels.com/video-files/3129671/3129671-uhd_1440_2560_30fps.mp4",
    thumbnail: "https://images.pexels.com/videos/3129671/pexels-photo-3129671.jpeg?auto=compress&cs=tinysrgb&w=400",
    source: "urban",
  },
];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Delete old landscape viral reels first
    await supabase
      .from('posts')
      .delete()
      .eq('user_id', '00000000-0000-0000-0000-000000000000')
      .eq('post_type', 'reel');

    let inserted = 0;
    for (const video of VIRAL_VIDEOS) {
      const { error } = await supabase.from('posts').insert({
        user_id: '00000000-0000-0000-0000-000000000000',
        post_type: 'reel',
        caption: video.title,
        media_url: video.video_url,
        thumbnail_url: video.thumbnail,
        tags: ['viral', 'trending', video.source],
        content: `🔥 Viral ${video.source} content`,
      });

      if (!error) inserted++;
      else console.error('Insert error:', error.message);
    }

    console.log(`Inserted ${inserted} vertical viral reels`);

    return new Response(JSON.stringify({ success: true, inserted }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
