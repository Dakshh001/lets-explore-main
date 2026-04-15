import { supabase } from '@/integrations/supabase/client';

const viewedContent = new Set<string>();

export const trackView = async (contentType: 'post' | 'reel' | 'news' | 'video', contentId: string, userId?: string) => {
  const key = `${contentType}:${contentId}`;
  if (viewedContent.has(key)) return;
  viewedContent.add(key);

  // Don't count self-views: check if the viewer is the content owner
  if (userId && (contentType === 'post' || contentType === 'reel' || contentType === 'video')) {
    const { data: post } = await supabase.from('posts').select('user_id').eq('id', contentId).single();
    if (post && post.user_id === userId) {
      // Still record the view entry for history but don't increment count
      const sessionId = getSessionId();
      try {
        await supabase.from('content_views').insert({
          content_type: contentType,
          content_id: contentId,
          user_id: userId,
          session_id: sessionId,
        });
      } catch {}
      return;
    }
  }

  const sessionId = getSessionId();

  try {
    await supabase.from('content_views').insert({
      content_type: contentType,
      content_id: contentId,
      user_id: userId || null,
      session_id: sessionId,
    });

    // Update view count on source table (only for non-self views)
    if (contentType === 'post' || contentType === 'reel' || contentType === 'video') {
      const { data } = await supabase.from('posts').select('view_count').eq('id', contentId).single();
      if (data) {
        await supabase.from('posts').update({ view_count: (data.view_count || 0) + 1 }).eq('id', contentId);
      }
    }
  } catch {
    // Duplicate view - ignore
  }
};

export const updateWatchProgress = async (contentId: string, progress: number, userId?: string) => {
  if (!userId) return;
  await supabase.from('content_views')
    .update({ watch_progress: progress } as any)
    .eq('content_id', contentId)
    .eq('user_id', userId);
};

function getSessionId(): string {
  let sid = sessionStorage.getItem('fusion_session_id');
  if (!sid) {
    sid = crypto.randomUUID();
    sessionStorage.setItem('fusion_session_id', sid);
  }
  return sid;
}
