import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Users, Hash, Loader2, LogIn, LogOut, Sparkles, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import AppLayout from '@/components/AppLayout';
import { fetchChannels, fetchMyChannels, joinChannel, leaveChannel, createChannel, type Channel } from '@/lib/channel-api';

const CATEGORIES = [
  { value: 'general', label: '💬 General', emoji: '💬' },
  { value: 'technology', label: '💻 Technology', emoji: '💻' },
  { value: 'gaming', label: '🎮 Gaming', emoji: '🎮' },
  { value: 'travel', label: '✈️ Travel', emoji: '✈️' },
  { value: 'startups', label: '🚀 Startups', emoji: '🚀' },
  { value: 'fitness', label: '💪 Fitness', emoji: '💪' },
  { value: 'music', label: '🎵 Music', emoji: '🎵' },
  { value: 'movies', label: '🎬 Movies', emoji: '🎬' },
  { value: 'food', label: '🍕 Food', emoji: '🍕' },
  { value: 'education', label: '📚 Education', emoji: '📚' },
  { value: 'sports', label: '⚽ Sports', emoji: '⚽' },
  { value: 'art', label: '🎨 Art & Design', emoji: '🎨' },
];

const Channels = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [myChannelIds, setMyChannelIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState<string | null>(null);

  // Create form
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState('general');
  const [newEmoji, setNewEmoji] = useState('💬');

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const [chs, myIds] = await Promise.all([fetchChannels(search || undefined), fetchMyChannels(user.id)]);
    setChannels(chs);
    setMyChannelIds(myIds);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      fetchChannels(search || undefined).then(setChannels);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleJoin = async (channelId: string) => {
    if (!user) return;
    setJoining(channelId);
    try {
      await joinChannel(channelId, user.id);
      setMyChannelIds(prev => [...prev, channelId]);
      toast({ title: 'Joined channel!' });
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' });
    }
    setJoining(null);
  };

  const handleLeave = async (channelId: string) => {
    if (!user) return;
    setJoining(channelId);
    try {
      await leaveChannel(channelId, user.id);
      setMyChannelIds(prev => prev.filter(id => id !== channelId));
      toast({ title: 'Left channel' });
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' });
    }
    setJoining(null);
  };

  const handleCreate = async () => {
    if (!user || !newName.trim()) return;
    setCreating(true);
    try {
      const ch = await createChannel({
        name: newName.trim(),
        description: newDesc.trim() || undefined,
        category: newCategory,
        icon_emoji: newEmoji,
        created_by: user.id,
      });
      toast({ title: 'Channel created!' });
      setShowCreate(false);
      setNewName(''); setNewDesc(''); setNewCategory('general'); setNewEmoji('💬');
      setMyChannelIds(prev => [...prev, ch.id]);
      load();
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' });
    }
    setCreating(false);
  };

  const filtered = channels.filter(c => {
    if (activeFilter === 'joined') return myChannelIds.includes(c.id);
    if (activeFilter !== 'all') return c.category === activeFilter;
    return true;
  });

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <button onClick={() => navigate('/chat')} className="w-8 h-8 rounded-full hover:bg-secondary flex items-center justify-center transition-colors">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-xl font-display font-bold text-foreground flex items-center gap-2">
              <Hash className="w-5 h-5 text-primary" /> Channels
            </h1>
          </div>
          <Button size="sm" onClick={() => setShowCreate(true)} className="text-xs h-8 gap-1">
            <Plus className="w-3.5 h-3.5" /> Create
          </Button>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search channels..."
            className="pl-9 bg-secondary border-0 h-9 text-sm"
          />
        </div>

        {/* Category filters */}
        <div className="flex gap-1.5 overflow-x-auto pb-3 scrollbar-hide">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeFilter === 'all' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:text-foreground'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setActiveFilter('joined')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeFilter === 'joined' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:text-foreground'
            }`}
          >
            ✅ Joined
          </button>
          {CATEGORIES.map(cat => (
            <button
              key={cat.value}
              onClick={() => setActiveFilter(cat.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeFilter === cat.value ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:text-foreground'
              }`}
            >
              {cat.emoji} {cat.value.charAt(0).toUpperCase() + cat.value.slice(1)}
            </button>
          ))}
        </div>

        {/* Channel list */}
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Hash className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">{search ? 'No channels found' : activeFilter === 'joined' ? 'You haven\'t joined any channels yet' : 'No channels yet'}</p>
            <Button size="sm" className="mt-3 text-xs" onClick={() => setShowCreate(true)}>Create the first one</Button>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(ch => {
              const isMember = myChannelIds.includes(ch.id);
              const catInfo = CATEGORIES.find(c => c.value === ch.category);
              return (
                <div
                  key={ch.id}
                  className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors cursor-pointer"
                  onClick={() => isMember ? navigate(`/channels/${ch.id}`) : undefined}
                >
                  <div className="w-11 h-11 rounded-xl bg-secondary flex items-center justify-center text-xl shrink-0">
                    {ch.icon_emoji || catInfo?.emoji || '💬'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{ch.name}</p>
                    {ch.description && <p className="text-[10px] text-muted-foreground truncate">{ch.description}</p>}
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                        <Users className="w-3 h-3" /> {ch.member_count}
                      </span>
                      <span className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                        {catInfo?.emoji} {ch.category}
                      </span>
                    </div>
                  </div>
                  {isMember ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button size="sm" className="text-[10px] h-7" onClick={(e) => { e.stopPropagation(); navigate(`/channels/${ch.id}`); }}>
                        Open
                      </Button>
                      <Button size="sm" variant="ghost" className="text-[10px] h-7 text-muted-foreground" onClick={(e) => { e.stopPropagation(); handleLeave(ch.id); }}>
                        <LogOut className="w-3 h-3" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-[10px] h-7 gap-1 shrink-0"
                      disabled={joining === ch.id}
                      onClick={(e) => { e.stopPropagation(); handleJoin(ch.id); }}
                    >
                      <LogIn className="w-3 h-3" /> Join
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Channel Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" /> Create Channel
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-3">
              <div>
                <Label className="text-xs">Icon</Label>
                <Select value={newEmoji} onValueChange={setNewEmoji}>
                  <SelectTrigger className="w-16 h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => (
                      <SelectItem key={c.emoji} value={c.emoji}>{c.emoji}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1">
                <Label className="text-xs">Channel Name *</Label>
                <Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="E.g. Travel Explorers" className="h-9 text-sm" maxLength={50} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Description</Label>
              <Input value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder="What's this channel about?" className="h-9 text-sm" maxLength={200} />
            </div>
            <div>
              <Label className="text-xs">Category</Label>
              <Select value={newCategory} onValueChange={setNewCategory}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleCreate} disabled={creating || !newName.trim()} className="w-full">
              {creating ? 'Creating...' : 'Create Channel'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default Channels;
