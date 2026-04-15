import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { createPost, uploadMedia } from '@/lib/api';
import { createStory } from '@/lib/stories-api';
import { getBusinessProfile, ACTION_OPTIONS } from '@/lib/business-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Upload, X, Loader2, Image, Film, Video, Laugh, BookOpen, Newspaper, ArrowLeft, Camera, SwitchCamera, Circle, Square, Megaphone, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface CreateModalProps {
  open: boolean;
  onClose: () => void;
}

const contentTypes = [
  { id: 'image', label: 'Post', icon: Image, color: 'from-blue-500 to-cyan-500', accept: 'image/*' },
  { id: 'reel', label: 'Reel', icon: Film, color: 'from-pink-500 to-rose-500', accept: 'video/*' },
  { id: 'video', label: 'Video', icon: Video, color: 'from-purple-500 to-indigo-500', accept: 'video/*' },
  { id: 'meme', label: 'Meme', icon: Laugh, color: 'from-yellow-500 to-orange-500', accept: 'image/*' },
  { id: 'story', label: 'Story', icon: BookOpen, color: 'from-green-500 to-emerald-500', accept: 'image/*,video/*' },
  { id: 'news', label: 'News', icon: Newspaper, color: 'from-red-500 to-pink-500', accept: 'image/*' },
];

const CreateModal: React.FC<CreateModalProps> = ({ open, onClose }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Promotion state
  const [isPromotion, setIsPromotion] = useState(false);
  const [promoActions, setPromoActions] = useState<string[]>([]);
  const [promoWhatsapp, setPromoWhatsapp] = useState('');
  const [promoPhone, setPromoPhone] = useState('');
  const [promoWebsite, setPromoWebsite] = useState('');
  const [isBusiness, setIsBusiness] = useState(false);

  // Camera state
  const [cameraMode, setCameraMode] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [isRecording, setIsRecording] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Load business profile defaults
  useEffect(() => {
    if (!user) return;
    getBusinessProfile(user.id).then(bp => {
      if (bp && bp.is_business) {
        setIsBusiness(true);
        setPromoActions(bp.default_actions || []);
        setPromoWhatsapp(bp.whatsapp_number || '');
        setPromoPhone(bp.phone_number || '');
        setPromoWebsite(bp.website_url || '');
      }
    });
  }, [user]);
  if (!open) return null;

  const isVideoType = selectedType === 'reel' || selectedType === 'video' || selectedType === 'story';

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const reset = () => {
    setSelectedType(null);
    setCaption('');
    setContent('');
    setTags('');
    setFile(null);
    setPreview(null);
    setIsPromotion(false);
    stopCamera();
    setCameraMode(false);
  };

  const handleClose = () => { reset(); onClose(); };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const startCamera = async () => {
    try {
      const constraints: MediaStreamConstraints = {
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: isVideoType,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      setCameraMode(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      }, 100);
    } catch {
      toast({ title: 'Camera access denied', description: 'Please allow camera access in your browser settings.', variant: 'destructive' });
    }
  };

  const flipCamera = () => {
    stopCamera();
    const newMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(newMode);
    setTimeout(async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: newMode, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: isVideoType,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      } catch {}
    }, 100);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
    canvas.toBlob((blob) => {
      if (blob) {
        const f = new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
        setFile(f);
        setPreview(URL.createObjectURL(f));
        stopCamera();
        setCameraMode(false);
      }
    }, 'image/jpeg', 0.9);
  };

  const startRecording = () => {
    if (!streamRef.current) return;
    chunksRef.current = [];
    const recorder = new MediaRecorder(streamRef.current, { mimeType: 'video/webm' });
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const f = new File([blob], `recording-${Date.now()}.webm`, { type: 'video/webm' });
      setFile(f);
      setPreview(URL.createObjectURL(f));
      stopCamera();
      setCameraMode(false);
    };
    recorder.start();
    mediaRecorderRef.current = recorder;
    setIsRecording(true);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSubmit = async () => {
    if (!user || !selectedType) return;
    setUploading(true);
    try {
      if (selectedType === 'story') {
        if (!file) { toast({ title: 'Please select a photo or video', variant: 'destructive' }); setUploading(false); return; }
        await createStory(user.id, file);
        toast({ title: 'Story posted!' });
      } else {
        let mediaUrl: string | undefined;
        if (file) mediaUrl = await uploadMedia(file, user.id);
        const tagList = tags.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean);
        const postData: any = {
          user_id: user.id,
          post_type: selectedType,
          caption: caption || undefined,
          content: content || undefined,
          media_url: mediaUrl,
          tags: tagList.length > 0 ? tagList : undefined,
        };
        if (isPromotion && promoActions.length > 0) {
          postData.is_promotion = true;
          postData.promotion_actions = promoActions;
          postData.promotion_whatsapp = promoWhatsapp || null;
          postData.promotion_phone = promoPhone || null;
          postData.promotion_website = promoWebsite || null;
        }
        await createPost(postData);
        toast({ title: isPromotion ? 'Promotion posted!' : 'Post created!' });
      }
      handleClose();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setUploading(false);
  };

  const typeConfig = contentTypes.find(t => t.id === selectedType);
  const needsContent = ['text', 'news', 'study'].includes(selectedType || '');

  return (
    <div className="fixed inset-0 z-[75] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center" onClick={handleClose}>
      <div
        className="w-full max-w-lg bg-card rounded-t-2xl sm:rounded-2xl border border-border max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom-4 duration-300"
        onClick={e => e.stopPropagation()}
      >
        {!selectedType ? (
          /* Type Selection */
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-display font-bold text-foreground">Create</h2>
              <button onClick={handleClose} className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {contentTypes.map(type => (
                <button
                  key={type.id}
                  onClick={() => setSelectedType(type.id)}
                  className="flex flex-col items-center gap-2.5 p-4 rounded-2xl bg-secondary hover:bg-secondary/80 transition-all hover:scale-105 active:scale-95"
                >
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${type.color} flex items-center justify-center`}>
                    <type.icon className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-sm font-medium text-foreground">{type.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : cameraMode ? (
          /* Camera View */
          <div className="relative bg-black rounded-t-2xl sm:rounded-2xl overflow-hidden">
            <div className="flex items-center gap-3 p-3 absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/70 to-transparent">
              <button onClick={() => { stopCamera(); setCameraMode(false); }} className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <ArrowLeft className="w-4 h-4 text-white" />
              </button>
              <span className="text-white font-semibold text-sm">{isVideoType ? 'Record' : 'Capture'} {typeConfig?.label}</span>
              <button onClick={handleClose} className="ml-auto w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            <video
              ref={videoRef}
              className="w-full aspect-[9/16] sm:aspect-[3/4] object-cover"
              autoPlay
              playsInline
              muted
            />

            <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/70 to-transparent flex items-center justify-center gap-6">
              <button onClick={flipCamera} className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <SwitchCamera className="w-5 h-5 text-white" />
              </button>

              {isVideoType ? (
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`w-16 h-16 rounded-full border-4 border-white flex items-center justify-center transition-all ${isRecording ? 'bg-red-500' : 'bg-red-500/80'}`}
                >
                  {isRecording ? (
                    <Square className="w-6 h-6 text-white fill-white" />
                  ) : (
                    <Circle className="w-10 h-10 text-red-500 fill-red-500" />
                  )}
                </button>
              ) : (
                <button
                  onClick={capturePhoto}
                  className="w-16 h-16 rounded-full border-4 border-white bg-white/30 flex items-center justify-center active:scale-90 transition-transform"
                >
                  <Circle className="w-12 h-12 text-white fill-white/50" />
                </button>
              )}

              <div className="w-10 h-10" />
            </div>

            {isRecording && (
              <div className="absolute top-14 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-red-500/90 px-3 py-1 rounded-full">
                <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                <span className="text-white text-xs font-medium">Recording</span>
              </div>
            )}
          </div>
        ) : (
          /* Upload Form */
          <div className="p-5">
            <div className="flex items-center gap-3 mb-5">
              <button onClick={() => { setSelectedType(null); setFile(null); setPreview(null); }} className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
                <ArrowLeft className="w-4 h-4 text-muted-foreground" />
              </button>
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${typeConfig?.color} flex items-center justify-center`}>
                  {typeConfig && <typeConfig.icon className="w-4 h-4 text-white" />}
                </div>
                <h2 className="text-lg font-display font-bold text-foreground">New {typeConfig?.label}</h2>
              </div>
              <button onClick={handleClose} className="ml-auto w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            <div className="space-y-4">
              {/* File Upload / Camera options */}
              {!preview ? (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 transition-colors flex flex-col items-center gap-2"
                  >
                    <Upload className="w-8 h-8 text-muted-foreground" />
                    <p className="text-sm font-medium text-muted-foreground">Gallery</p>
                  </button>
                  <button
                    onClick={startCamera}
                    className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 transition-colors flex flex-col items-center gap-2"
                  >
                    <Camera className="w-8 h-8 text-muted-foreground" />
                    <p className="text-sm font-medium text-muted-foreground">{isVideoType ? 'Record' : 'Camera'}</p>
                  </button>
                </div>
              ) : (
                <div
                  className="border-2 border-dashed border-border rounded-xl p-4 text-center cursor-pointer hover:border-primary/50 transition-colors"
                  onClick={() => fileRef.current?.click()}
                >
                  <div className="relative">
                    {file?.type.startsWith('video/') ? (
                      <video src={preview} className="max-h-56 mx-auto rounded-lg" controls />
                    ) : (
                      <img src={preview} className="max-h-56 mx-auto rounded-lg object-contain" alt="Preview" />
                    )}
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setFile(null); setPreview(null); }}
                      className="absolute top-2 right-2 w-7 h-7 bg-black/60 rounded-full flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5 text-white" />
                    </button>
                  </div>
                </div>
              )}
              <input ref={fileRef} type="file" className="hidden" accept={typeConfig?.accept} onChange={handleFileChange} />

              {selectedType !== 'story' && (
                <>
                  <div>
                    <Label className="text-xs text-muted-foreground mb-1.5">Caption</Label>
                    <Input
                      value={caption}
                      onChange={e => setCaption(e.target.value)}
                      placeholder="Write a caption..."
                      className="bg-secondary border-0"
                    />
                  </div>

                  {needsContent && (
                    <div>
                      <Label className="text-xs text-muted-foreground mb-1.5">Content</Label>
                      <Textarea
                        value={content}
                        onChange={e => setContent(e.target.value)}
                        placeholder="Write your content..."
                        rows={4}
                        className="bg-secondary border-0"
                      />
                    </div>
                  )}

                  <div>
                    <Label className="text-xs text-muted-foreground mb-1.5">Tags</Label>
                    <Input
                      value={tags}
                      onChange={e => setTags(e.target.value)}
                      placeholder="news, tech, meme"
                      className="bg-secondary border-0"
                    />
                  </div>

                  {/* Promotion Toggle */}
                  {isBusiness && (
                    <div className="border border-border rounded-xl p-3 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Megaphone className="w-4 h-4 text-primary" />
                          <span className="text-xs font-semibold text-foreground">Promote This Post</span>
                        </div>
                        <Switch checked={isPromotion} onCheckedChange={setIsPromotion} />
                      </div>

                      {isPromotion && (
                        <div className="space-y-2 animate-in fade-in duration-200">
                          <label className="text-[11px] font-medium text-muted-foreground">Action Buttons</label>
                          <div className="grid grid-cols-2 gap-1.5">
                            {ACTION_OPTIONS.map(action => (
                              <button
                                key={action.id}
                                type="button"
                                onClick={() => setPromoActions(prev =>
                                  prev.includes(action.id)
                                    ? prev.filter(a => a !== action.id)
                                    : [...prev, action.id]
                                )}
                                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
                                  promoActions.includes(action.id)
                                    ? 'bg-primary/10 text-primary ring-1 ring-primary/30'
                                    : 'bg-secondary text-muted-foreground'
                                }`}
                              >
                                <span>{action.label}</span>
                                {promoActions.includes(action.id) && <Check className="w-3 h-3 ml-auto" />}
                              </button>
                            ))}
                          </div>

                          {promoActions.includes('whatsapp') && (
                            <Input value={promoWhatsapp} onChange={e => setPromoWhatsapp(e.target.value)} placeholder="WhatsApp number" className="bg-secondary border-0 h-8 text-xs" />
                          )}
                          {promoActions.includes('call') && (
                            <Input value={promoPhone} onChange={e => setPromoPhone(e.target.value)} placeholder="Phone number" className="bg-secondary border-0 h-8 text-xs" />
                          )}
                          {(promoActions.includes('website') || promoActions.includes('book')) && (
                            <Input value={promoWebsite} onChange={e => setPromoWebsite(e.target.value)} placeholder="Website URL" className="bg-secondary border-0 h-8 text-xs" />
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              <Button
                onClick={handleSubmit}
                className="w-full gradient-primary text-primary-foreground font-semibold h-11"
                disabled={uploading}
              >
                {uploading ? <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Publishing...</> : `Publish ${typeConfig?.label}`}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreateModal;