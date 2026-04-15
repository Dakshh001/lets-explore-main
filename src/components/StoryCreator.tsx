import React, { useState, useRef } from 'react';
import { X, Type, MapPin, Music, Smile, Palette, Upload, Loader2, Plus, Minus, Camera, Image, Video, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { createStory } from '@/lib/stories-api';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';

interface StoryCreatorProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

interface TextOverlay {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
}

const bgColors = [
  'bg-gradient-to-br from-purple-600 via-pink-500 to-rose-500',
  'bg-gradient-to-br from-blue-600 via-cyan-400 to-teal-500',
  'bg-gradient-to-br from-green-500 via-emerald-400 to-cyan-500',
  'bg-gradient-to-br from-orange-500 via-red-500 to-pink-600',
  'bg-gradient-to-br from-indigo-600 via-violet-500 to-purple-600',
  'bg-gradient-to-br from-rose-400 via-fuchsia-500 to-indigo-500',
  'bg-gradient-to-br from-amber-400 via-orange-500 to-red-600',
  'bg-gradient-to-br from-slate-800 via-slate-900 to-black',
  'bg-gradient-to-br from-gray-100 via-white to-gray-200',
  'bg-gradient-to-br from-yellow-300 via-lime-400 to-green-500',
];

const textColors = ['#ffffff', '#000000', '#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#007aff', '#af52de', '#ff2d55', '#5856d6'];

const emojis = ['😂', '❤️', '🔥', '👏', '😍', '🎉', '💯', '✨', '🙏', '💪', '🤣', '😎', '🥳', '💕', '⭐', '🌟', '🦋', '🌈', '💐', '🎵', '🍕', '🏆', '💎', '🚀'];

type StoryMode = 'choose' | 'media' | 'text';

const StoryCreator: React.FC<StoryCreatorProps> = ({ open, onClose, onCreated }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<StoryMode>('choose');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [bgColor, setBgColor] = useState(bgColors[0]);
  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>([]);
  const [activeTextId, setActiveTextId] = useState<string | null>(null);
  const [locationTag, setLocationTag] = useState('');
  const [musicLabel, setMusicLabel] = useState('');

  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [newText, setNewText] = useState('');

  const [dragging, setDragging] = useState<string | null>(null);
  const dragStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setMode('media');
  };

  const addText = () => {
    if (!newText.trim()) return;
    const overlay: TextOverlay = {
      id: Date.now().toString(),
      text: newText,
      x: 50,
      y: 50,
      fontSize: 28,
      color: '#ffffff',
    };
    setTextOverlays(prev => [...prev, overlay]);
    setActiveTextId(overlay.id);
    setNewText('');
    setActiveTool(null);
  };

  const updateText = (id: string, updates: Partial<TextOverlay>) => {
    setTextOverlays(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  };

  const removeText = (id: string) => {
    setTextOverlays(prev => prev.filter(t => t.id !== id));
    if (activeTextId === id) setActiveTextId(null);
  };

  const addEmoji = (emoji: string) => {
    const overlay: TextOverlay = {
      id: Date.now().toString(),
      text: emoji,
      x: 20 + Math.random() * 60,
      y: 20 + Math.random() * 60,
      fontSize: 48,
      color: '#ffffff',
    };
    setTextOverlays(prev => [...prev, overlay]);
  };

  const handlePointerDown = (e: React.PointerEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(id);
    setActiveTextId(id);
    const overlay = textOverlays.find(t => t.id === id);
    if (!overlay) return;
    dragStart.current = { x: e.clientX, y: e.clientY, ox: overlay.x, oy: overlay.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const dx = ((e.clientX - dragStart.current.x) / rect.width) * 100;
    const dy = ((e.clientY - dragStart.current.y) / rect.height) * 100;
    updateText(dragging, {
      x: Math.max(5, Math.min(95, dragStart.current.ox + dx)),
      y: Math.max(5, Math.min(95, dragStart.current.oy + dy)),
    });
  };

  const handlePointerUp = () => setDragging(null);

  const handleSubmit = async () => {
    if (!user) return;
    if (!file && textOverlays.length === 0 && !locationTag) {
      toast({ title: 'Add a photo, video, or text to your story', variant: 'destructive' });
      return;
    }

    setUploading(true);
    try {
      if (file) {
        await createStory(user.id, file);
      } else {
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1920;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#6b21a8';
        ctx.fillRect(0, 0, 1080, 1920);

        for (const overlay of textOverlays) {
          ctx.fillStyle = overlay.color;
          ctx.font = `bold ${overlay.fontSize * 2}px system-ui`;
          ctx.textAlign = 'center';
          ctx.fillText(overlay.text, (overlay.x / 100) * 1080, (overlay.y / 100) * 1920);
        }

        if (locationTag) {
          ctx.fillStyle = '#ffffff';
          ctx.font = '32px system-ui';
          ctx.fillText(`📍 ${locationTag}`, 540, 1800);
        }

        const blob = await new Promise<Blob>((resolve) =>
          canvas.toBlob((b) => resolve(b!), 'image/png')
        );
        const storyFile = new File([blob], 'story.png', { type: 'image/png' });
        await createStory(user.id, storyFile);
      }

      toast({ title: '✨ Story posted!' });
      onCreated();
      handleClose();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setUploading(false);
  };

  const handleClose = () => {
    setFile(null);
    setPreview(null);
    setTextOverlays([]);
    setLocationTag('');
    setMusicLabel('');
    setActiveTool(null);
    setBgColor(bgColors[0]);
    setMode('choose');
    onClose();
  };

  const activeOverlay = textOverlays.find(t => t.id === activeTextId);

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 40 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="fixed inset-0 z-[80] bg-black flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 z-10">
          <button onClick={mode === 'choose' ? handleClose : () => { setMode('choose'); setFile(null); setPreview(null); }} className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center hover:bg-white/20 transition-colors">
            <X className="w-5 h-5 text-white" />
          </button>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="text-white font-bold text-sm tracking-wide">
              {mode === 'choose' ? 'New Story' : mode === 'text' ? 'Text Story' : 'Your Story'}
            </span>
          </div>
          {mode !== 'choose' ? (
            <Button
              size="sm"
              onClick={handleSubmit}
              disabled={uploading}
              className="bg-gradient-to-r from-primary to-purple-500 text-white font-bold text-xs px-5 rounded-full shadow-lg hover:shadow-xl transition-all"
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Share →'}
            </Button>
          ) : (
            <div className="w-10" />
          )}
        </div>

        {/* Mode Chooser */}
        {mode === 'choose' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex flex-col items-center justify-center gap-6 px-8"
          >
            <div className="text-center mb-4">
              <h2 className="text-white text-2xl font-bold mb-2">Create Your Story</h2>
              <p className="text-white/50 text-sm">Share a moment with your followers</p>
            </div>

            <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
              {/* Camera */}
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => cameraRef.current?.click()}
                className="flex flex-col items-center gap-3 p-6 rounded-3xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-white/10 backdrop-blur-sm hover:border-white/25 transition-all"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg">
                  <Camera className="w-7 h-7 text-white" />
                </div>
                <span className="text-white font-semibold text-sm">Camera</span>
                <span className="text-white/40 text-[10px]">Take a photo</span>
              </motion.button>

              {/* Gallery */}
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => fileRef.current?.click()}
                className="flex flex-col items-center gap-3 p-6 rounded-3xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-white/10 backdrop-blur-sm hover:border-white/25 transition-all"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
                  <Image className="w-7 h-7 text-white" />
                </div>
                <span className="text-white font-semibold text-sm">Gallery</span>
                <span className="text-white/40 text-[10px]">Choose photo/video</span>
              </motion.button>

              {/* Text Story */}
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setMode('text')}
                className="flex flex-col items-center gap-3 p-6 rounded-3xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-white/10 backdrop-blur-sm hover:border-white/25 transition-all"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg">
                  <Type className="w-7 h-7 text-white" />
                </div>
                <span className="text-white font-semibold text-sm">Text</span>
                <span className="text-white/40 text-[10px]">Create text story</span>
              </motion.button>

              {/* Video */}
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  if (fileRef.current) {
                    fileRef.current.accept = 'video/*';
                    fileRef.current.click();
                    setTimeout(() => { if (fileRef.current) fileRef.current.accept = 'image/*,video/*'; }, 500);
                  }
                }}
                className="flex flex-col items-center gap-3 p-6 rounded-3xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 border border-white/10 backdrop-blur-sm hover:border-white/25 transition-all"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center shadow-lg">
                  <Video className="w-7 h-7 text-white" />
                </div>
                <span className="text-white font-semibold text-sm">Video</span>
                <span className="text-white/40 text-[10px]">Record or upload</span>
              </motion.button>
            </div>

            {/* Recent hint */}
            <p className="text-white/30 text-xs mt-4">Stories disappear after 24 hours</p>
          </motion.div>
        )}

        {/* Editor Canvas */}
        {mode !== 'choose' && (
          <>
            <div
              ref={canvasRef}
              className={`flex-1 relative mx-3 rounded-3xl overflow-hidden shadow-2xl ${!preview ? bgColor : 'bg-black'}`}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
            >
              {preview ? (
                file?.type.startsWith('video/') ? (
                  <video src={preview} className="w-full h-full object-contain" autoPlay muted loop playsInline />
                ) : (
                  <img src={preview} alt="" className="w-full h-full object-contain" />
                )
              ) : (
                !textOverlays.length && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                    <Type className="w-10 h-10 text-white/30" />
                    <p className="text-white/40 text-sm font-medium">Use tools below to add content</p>
                  </div>
                )
              )}

              {/* Text overlays */}
              {textOverlays.map(overlay => (
                <motion.div
                  key={overlay.id}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`absolute cursor-move select-none ${activeTextId === overlay.id ? 'ring-2 ring-white/60 rounded-xl p-1' : ''}`}
                  style={{
                    left: `${overlay.x}%`,
                    top: `${overlay.y}%`,
                    transform: 'translate(-50%, -50%)',
                    fontSize: overlay.fontSize,
                    color: overlay.color,
                    textShadow: '0 2px 12px rgba(0,0,0,0.6)',
                  }}
                  onPointerDown={(e) => handlePointerDown(e, overlay.id)}
                >
                  <span className="font-bold whitespace-nowrap">{overlay.text}</span>
                </motion.div>
              ))}

              {locationTag && (
                <div className="absolute bottom-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-black/50 backdrop-blur-md border border-white/10">
                  <span className="text-white text-sm font-medium">📍 {locationTag}</span>
                </div>
              )}

              {musicLabel && (
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-black/50 backdrop-blur-md border border-white/10 flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full border-2 border-white/60 animate-spin" style={{ animationDuration: '3s' }} />
                  <span className="text-white text-sm font-medium">🎵 {musicLabel}</span>
                </div>
              )}
            </div>

            {/* Active text controls */}
            {activeOverlay && (
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="px-4 py-2.5 flex items-center gap-2 overflow-x-auto scrollbar-hide"
              >
                <button onClick={() => updateText(activeOverlay.id, { fontSize: Math.max(12, activeOverlay.fontSize - 4) })} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                  <Minus className="w-4 h-4 text-white" />
                </button>
                <span className="text-white/80 text-xs min-w-[28px] text-center font-mono">{activeOverlay.fontSize}</span>
                <button onClick={() => updateText(activeOverlay.id, { fontSize: Math.min(72, activeOverlay.fontSize + 4) })} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                  <Plus className="w-4 h-4 text-white" />
                </button>
                <div className="h-5 w-px bg-white/15 mx-1" />
                {textColors.map(c => (
                  <button
                    key={c}
                    onClick={() => updateText(activeOverlay.id, { color: c })}
                    className={`w-6 h-6 rounded-full flex-shrink-0 transition-transform ${activeOverlay.color === c ? 'scale-125 ring-2 ring-white ring-offset-1 ring-offset-black' : 'hover:scale-110'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <div className="h-5 w-px bg-white/15 mx-1" />
                <button onClick={() => removeText(activeOverlay.id)} className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center shrink-0 hover:bg-red-500/40 transition-colors">
                  <X className="w-4 h-4 text-red-400" />
                </button>
              </motion.div>
            )}

            {/* Tool panels */}
            <AnimatePresence mode="wait">
              {activeTool === 'text' && (
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="px-4 py-3 flex gap-2">
                  <Input
                    value={newText}
                    onChange={e => setNewText(e.target.value)}
                    placeholder="Type your text..."
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/40 rounded-xl"
                    autoFocus
                    onKeyDown={e => e.key === 'Enter' && addText()}
                  />
                  <Button onClick={addText} size="sm" className="bg-white text-black font-semibold rounded-xl hover:bg-white/90">Add</Button>
                </motion.div>
              )}

              {activeTool === 'location' && (
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="px-4 py-3 flex gap-2">
                  <Input
                    value={locationTag}
                    onChange={e => setLocationTag(e.target.value)}
                    placeholder="Add location..."
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/40 rounded-xl"
                    autoFocus
                  />
                  <Button onClick={() => setActiveTool(null)} size="sm" className="bg-white text-black font-semibold rounded-xl">Done</Button>
                </motion.div>
              )}

              {activeTool === 'music' && (
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="px-4 py-3 flex gap-2">
                  <Input
                    value={musicLabel}
                    onChange={e => setMusicLabel(e.target.value)}
                    placeholder="Song name..."
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/40 rounded-xl"
                    autoFocus
                  />
                  <Button onClick={() => setActiveTool(null)} size="sm" className="bg-white text-black font-semibold rounded-xl">Done</Button>
                </motion.div>
              )}

              {activeTool === 'emoji' && (
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="px-4 py-3">
                  <div className="flex flex-wrap gap-3 justify-center">
                    {emojis.map(e => (
                      <button key={e} onClick={() => addEmoji(e)} className="text-3xl hover:scale-125 active:scale-95 transition-transform">{e}</button>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeTool === 'bg' && !preview && (
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="px-4 py-3">
                  <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1">
                    {bgColors.map(c => (
                      <button
                        key={c}
                        onClick={() => setBgColor(c)}
                        className={`w-11 h-11 rounded-2xl flex-shrink-0 ${c} transition-all ${bgColor === c ? 'ring-2 ring-white ring-offset-2 ring-offset-black scale-110' : 'hover:scale-105'}`}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Tool bar */}
            <div className="flex justify-around px-4 py-3 pb-6">
              {[
                { id: 'text', icon: Type, label: 'Text' },
                { id: 'location', icon: MapPin, label: 'Location' },
                { id: 'music', icon: Music, label: 'Music' },
                { id: 'emoji', icon: Smile, label: 'Stickers' },
                { id: 'bg', icon: Palette, label: 'Color' },
                { id: 'upload', icon: Upload, label: 'Media' },
              ].map(tool => (
                <button
                  key={tool.id}
                  onClick={() => {
                    if (tool.id === 'upload') fileRef.current?.click();
                    else setActiveTool(activeTool === tool.id ? null : tool.id);
                  }}
                  className={`flex flex-col items-center gap-1.5 transition-all ${activeTool === tool.id ? 'text-white scale-105' : 'text-white/50 hover:text-white/70'}`}
                >
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all ${activeTool === tool.id ? 'bg-white/20 shadow-lg shadow-white/5' : 'bg-white/8 hover:bg-white/12'}`}>
                    <tool.icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-medium">{tool.label}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <input ref={fileRef} type="file" className="hidden" accept="image/*,video/*" onChange={handleFileChange} />
        <input ref={cameraRef} type="file" className="hidden" accept="image/*" capture="environment" onChange={handleFileChange} />
      </motion.div>
    </AnimatePresence>
  );
};

export default StoryCreator;