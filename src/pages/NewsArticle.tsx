import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';
import { fetchNewsArticle, fetchNewsArticles, fetchNewsComments, addNewsComment, toggleNewsLike, checkNewsLiked, type NewsArticle, type NewsComment } from '@/lib/news-api';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, ArrowLeft, Heart, MessageSquare, Eye, ExternalLink, Clock, Share2, Send, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { formatDistanceToNow, format } from 'date-fns';
import { toast } from 'sonner';

const NewsArticlePage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [article, setArticle] = useState<NewsArticle | null>(null);
  const [related, setRelated] = useState<NewsArticle[]>([]);
  const [comments, setComments] = useState<NewsComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [liked, setLiked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      fetchNewsArticle(id),
      user ? checkNewsLiked(id, user.id) : Promise.resolve(false),
      fetchNewsComments(id),
    ]).then(([art, isLiked, cmts]) => {
      setArticle(art);
      setLiked(isLiked);
      setComments(cmts);
      setLoading(false);
      if (art) {
        fetchNewsArticles({ category: art.category, limit: 6 }).then(({ articles }) => {
          setRelated(articles.filter(a => a.id !== id).slice(0, 4));
        });
      }
    });
  }, [id, user]);

  const handleLike = async () => {
    if (!user || !id) return toast.error('Login to like');
    const result = await toggleNewsLike(id, user.id);
    setLiked(result);
    setArticle(prev => prev ? { ...prev, like_count: prev.like_count + (result ? 1 : -1) } : prev);
  };

  const handleComment = async () => {
    if (!user || !id || !newComment.trim()) return;
    setSubmitting(true);
    try {
      await addNewsComment(id, user.id, newComment.trim());
      const cmts = await fetchNewsComments(id);
      setComments(cmts);
      setNewComment('');
      setArticle(prev => prev ? { ...prev, comment_count: prev.comment_count + 1 } : prev);
    } catch { toast.error('Failed to comment'); }
    setSubmitting(false);
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Link copied!');
  };

  if (loading) {
    return <AppLayout><div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div></AppLayout>;
  }

  if (!article) {
    return <AppLayout><div className="text-center py-20 text-muted-foreground">Article not found.</div></AppLayout>;
  }

  // Split content into paragraphs for better reading
  const contentParagraphs = (article.content || '').split(/\n\n|\n/).filter(p => p.trim());

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto">
        <Button variant="ghost" size="sm" onClick={() => navigate('/news')} className="mb-4 text-muted-foreground">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to News
        </Button>

        <article className="space-y-5">
          {/* Category & date */}
          <div className="flex items-center gap-3 text-sm flex-wrap">
            <span className="px-3 py-1 rounded-full bg-primary/10 text-primary font-medium capitalize">{article.category}</span>
            {article.is_breaking && <span className="px-3 py-1 rounded-full bg-destructive/20 text-destructive font-bold text-xs">🔴 BREAKING</span>}
            <span className="text-muted-foreground flex items-center gap-1 text-xs">
              <Clock className="w-3 h-3" />
              {format(new Date(article.published_at), 'MMMM d, yyyy • h:mm a')}
            </span>
          </div>

          {/* Title */}
          <h1 className="text-xl sm:text-3xl font-display font-bold leading-tight">{article.title}</h1>

          {/* Author & meta */}
          <div className="flex items-center justify-between border-y border-border py-3 flex-wrap gap-2">
            <div className="flex items-center gap-3">
              <Avatar className="w-9 h-9 border border-primary/30">
                <AvatarFallback className="bg-secondary text-foreground font-semibold text-xs">
                  {article.source_name?.[0]?.toUpperCase() || 'N'}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">{article.author || article.source_name || 'Unknown'}</p>
                <p className="text-[10px] text-muted-foreground">{article.source_name} • {formatDistanceToNow(new Date(article.published_at), { addSuffix: true })}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-muted-foreground text-xs">
              <span className="flex items-center gap-1"><Eye className="w-4 h-4" />{article.view_count}</span>
              <button onClick={handleLike} className={`flex items-center gap-1 transition-colors ${liked ? 'text-destructive' : 'hover:text-destructive'}`}>
                <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />{article.like_count}
              </button>
              <span className="flex items-center gap-1"><MessageSquare className="w-4 h-4" />{article.comment_count}</span>
              <button onClick={handleShare} className="hover:text-primary"><Share2 className="w-4 h-4" /></button>
            </div>
          </div>

          {/* Cover image */}
          {article.image_url && (
            <div className="rounded-xl overflow-hidden">
              <img src={article.image_url} alt={article.title} className="w-full h-auto max-h-[500px] object-cover" />
            </div>
          )}

          {/* Description as lead */}
          {article.description && (
            <p className="text-base text-muted-foreground font-medium leading-relaxed italic border-l-4 border-primary pl-4">
              {article.description}
            </p>
          )}

          {/* Full Article Content */}
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-primary font-medium mb-3">
              <BookOpen className="w-4 h-4" />
              Full Article
            </div>

            {contentParagraphs.length > 0 ? (
              <div className="space-y-4">
                {contentParagraphs.map((paragraph, idx) => (
                  <p key={idx} className="text-sm sm:text-base leading-relaxed text-foreground/90">
                    {paragraph.trim()}
                  </p>
                ))}
              </div>
            ) : (
              <div className="bg-secondary/50 rounded-xl p-5 text-center space-y-3">
                <p className="text-sm text-muted-foreground">Full article content is available at the source.</p>
                <a href={article.url} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-primary hover:underline font-medium">
                  Read complete article at {article.source_name} <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>

          {/* Source link */}
          <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Source</p>
              <p className="text-sm font-medium">{article.source_name}</p>
            </div>
            <a href={article.url} target="_blank" rel="noopener noreferrer">
              <Button size="sm" variant="outline" className="text-xs">
                Visit Source <ExternalLink className="w-3 h-3 ml-1" />
              </Button>
            </a>
          </div>

          {/* Comments */}
          <div className="border-t border-border pt-5 space-y-4">
            <h3 className="font-display font-bold text-base">💬 Comments ({comments.length})</h3>
            
            {user && (
              <div className="flex gap-2">
                <Input value={newComment} onChange={e => setNewComment(e.target.value)}
                  placeholder="Share your thoughts..." onKeyDown={e => e.key === 'Enter' && handleComment()} />
                <Button size="icon" onClick={handleComment} disabled={submitting || !newComment.trim()} className="gradient-primary text-primary-foreground">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
            )}

            <div className="space-y-3">
              {comments.map(c => (
                <div key={c.id} className="flex gap-3 p-3 rounded-lg bg-secondary/50">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-card text-foreground text-xs">
                      {c.profile?.username?.[0]?.toUpperCase() || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-medium">{c.profile?.username || 'Unknown'}</span>
                      <span className="text-muted-foreground">{formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</span>
                    </div>
                    <p className="text-sm mt-1">{c.content}</p>
                  </div>
                </div>
              ))}
              {comments.length === 0 && <p className="text-sm text-muted-foreground">No comments yet. Be the first!</p>}
            </div>
          </div>

          {/* Related articles */}
          {related.length > 0 && (
            <div className="border-t border-border pt-5 space-y-4">
              <h3 className="font-display font-bold text-base">📰 Related Articles</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {related.map(r => (
                  <button key={r.id} onClick={() => navigate(`/news/${r.id}`)}
                    className="group text-left rounded-xl border border-border bg-card overflow-hidden hover:shadow-glow transition-all flex">
                    {r.image_url && (
                      <img src={r.image_url} alt={r.title} className="w-24 h-24 object-cover flex-shrink-0 group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                    )}
                    <div className="p-3 flex-1 min-w-0">
                      <p className="text-xs font-medium line-clamp-2 group-hover:text-primary transition-colors">{r.title}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">{r.source_name}</p>
                      <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">{r.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </article>
      </div>
    </AppLayout>
  );
};

export default NewsArticlePage;
