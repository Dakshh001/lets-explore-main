import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { createPost, uploadMedia } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, X, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import AppLayout from '@/components/AppLayout';

const CreatePost = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [postType, setPostType] = useState('text');
  const [caption, setCaption] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    if (f.type.startsWith('image/')) {
      setPreview(URL.createObjectURL(f));
    } else if (f.type.startsWith('video/')) {
      setPreview(URL.createObjectURL(f));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setUploading(true);

    try {
      let mediaUrl: string | undefined;
      if (file) {
        mediaUrl = await uploadMedia(file, user.id);
      }

      const tagList = tags.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean);

      await createPost({
        user_id: user.id,
        post_type: postType,
        caption: caption || undefined,
        content: content || undefined,
        media_url: mediaUrl,
        tags: tagList.length > 0 ? tagList : undefined,
      });

      toast({ title: 'Post created!' });
      navigate('/');
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setUploading(false);
  };

  const needsMedia = ['image', 'meme', 'reel', 'news'].includes(postType);
  const needsContent = ['text', 'news', 'study'].includes(postType);

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto">
        <Card className="shadow-card border-border">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Create Post</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label>Post Type</Label>
                <Select value={postType} onValueChange={setPostType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Text Post</SelectItem>
                    <SelectItem value="image">Image Post</SelectItem>
                    <SelectItem value="meme">Meme</SelectItem>
                    <SelectItem value="news">News Article</SelectItem>
                    <SelectItem value="study">Study Content</SelectItem>
                    <SelectItem value="reel">Reel (Video)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{postType === 'news' ? 'Headline' : 'Caption'}</Label>
                <Input value={caption} onChange={e => setCaption(e.target.value)} placeholder={postType === 'news' ? 'Article headline...' : 'Write a caption...'} />
              </div>

              {needsContent && (
                <div className="space-y-2">
                  <Label>{postType === 'news' ? 'Article Body' : postType === 'study' ? 'Study Notes' : 'Content'}</Label>
                  <Textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Write your content..." rows={6} />
                </div>
              )}

              {needsMedia && (
                <div className="space-y-2">
                  <Label>{postType === 'reel' ? 'Video' : 'Image'}</Label>
                  <div
                    onClick={() => fileRef.current?.click()}
                    className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary transition-colors"
                  >
                    {preview ? (
                      <div className="relative">
                        {postType === 'reel' ? (
                          <video src={preview} className="max-h-64 mx-auto rounded-lg" controls />
                        ) : (
                          <img src={preview} className="max-h-64 mx-auto rounded-lg" alt="Preview" />
                        )}
                        <button type="button" onClick={e => { e.stopPropagation(); setFile(null); setPreview(null); }} className="absolute top-2 right-2 bg-card rounded-full p-1">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <Upload className="w-8 h-8" />
                        <p className="text-sm">Click to upload {postType === 'reel' ? 'video' : 'image'}</p>
                      </div>
                    )}
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    className="hidden"
                    accept={postType === 'reel' ? 'video/*' : 'image/*'}
                    onChange={handleFileChange}
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label>Tags (comma-separated)</Label>
                <Input value={tags} onChange={e => setTags(e.target.value)} placeholder="news, tech, meme" />
              </div>

              <Button type="submit" className="w-full gradient-primary text-primary-foreground font-semibold" disabled={uploading}>
                {uploading ? <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Uploading...</> : 'Publish Post'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default CreatePost;
