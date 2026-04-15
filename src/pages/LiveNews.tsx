import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Radio, Tv } from 'lucide-react';

interface LiveChannel {
  id: string;
  name: string;
  country: string;
  flag: string;
  youtubeId: string;
  language: string;
}

const LIVE_CHANNELS: LiveChannel[] = [
  // India
  { id: 'aajtak', name: 'Aaj Tak', country: 'India', flag: '🇮🇳', youtubeId: 'Nq2wYlWFucg', language: 'Hindi' },
  { id: 'ndtv', name: 'NDTV India', country: 'India', flag: '🇮🇳', youtubeId: 'MN8p-Vrn6G0', language: 'Hindi' },
  { id: 'republic', name: 'Republic TV', country: 'India', flag: '🇮🇳', youtubeId: 'Du62jfRomv8', language: 'English' },
  { id: 'indiatoday', name: 'India Today', country: 'India', flag: '🇮🇳', youtubeId: 'Xmm3Kr5P1Uw', language: 'English' },
  { id: 'zee', name: 'Zee News', country: 'India', flag: '🇮🇳', youtubeId: '0y71IpZbkJ0', language: 'Hindi' },
  { id: 'abpnews', name: 'ABP News', country: 'India', flag: '🇮🇳', youtubeId: '5gcuEFmCWgI', language: 'Hindi' },
  { id: 'tv9', name: 'TV9 Bharatvarsh', country: 'India', flag: '🇮🇳', youtubeId: '3SsnK2vz7bU', language: 'Hindi' },
  { id: 'news18', name: 'News18 India', country: 'India', flag: '🇮🇳', youtubeId: 'mWKnMTp4LE0', language: 'Hindi' },
  // International
  { id: 'aljaz', name: 'Al Jazeera English', country: 'Qatar', flag: '🌍', youtubeId: 'F-POY4Q0QSI', language: 'English' },
  { id: 'france24', name: 'France 24', country: 'France', flag: '🇫🇷', youtubeId: 'l8PMl7tUDIE', language: 'English' },
  { id: 'dw', name: 'DW News', country: 'Germany', flag: '🇩🇪', youtubeId: 'GE_SfNVNyqk', language: 'English' },
  { id: 'sky', name: 'Sky News', country: 'UK', flag: '🇬🇧', youtubeId: '9Auq9mYxFEE', language: 'English' },
  { id: 'abc', name: 'ABC News', country: 'USA', flag: '🇺🇸', youtubeId: 'w_Ma8oQLmSM', language: 'English' },
  { id: 'wion', name: 'WION', country: 'India', flag: '🌍', youtubeId: 'dp6aaapZTYo', language: 'English' },
  { id: 'euronews', name: 'Euronews', country: 'Europe', flag: '🇪🇺', youtubeId: 'pykpO5kQJ98', language: 'English' },
  { id: 'nhk', name: 'NHK World', country: 'Japan', flag: '🇯🇵', youtubeId: 'f0lYkdA-Jto', language: 'English' },
];

const REGIONS = ['All', 'India', 'International'];

const LiveNews = () => {
  const navigate = useNavigate();
  const [selectedChannel, setSelectedChannel] = useState<LiveChannel>(LIVE_CHANNELS[0]);
  const [region, setRegion] = useState('All');

  const filtered = region === 'All'
    ? LIVE_CHANNELS
    : region === 'India'
      ? LIVE_CHANNELS.filter(c => c.country === 'India')
      : LIVE_CHANNELS.filter(c => c.country !== 'India');

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-2 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-destructive animate-pulse" />
            <h1 className="text-xl font-display font-bold text-foreground">Live News TV</h1>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Main player */}
          <div className="lg:col-span-3 space-y-3">
            <div className="aspect-video bg-black rounded-xl overflow-hidden relative">
              <iframe
                src={`https://www.youtube.com/embed/${selectedChannel.youtubeId}?autoplay=1&mute=0`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title={selectedChannel.name}
              />
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
              <span className="text-sm font-bold text-foreground">{selectedChannel.flag} {selectedChannel.name}</span>
              <span className="text-xs text-muted-foreground">• {selectedChannel.language} • LIVE</span>
            </div>
          </div>

          {/* Channel list */}
          <div className="space-y-3">
            <div className="flex gap-1.5">
              {REGIONS.map(r => (
                <button key={r} onClick={() => setRegion(r)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                    region === r ? 'gradient-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:text-foreground'
                  }`}>
                  {r}
                </button>
              ))}
            </div>

            <div className="space-y-1.5 max-h-[60vh] overflow-y-auto scrollbar-hide">
              {filtered.map(ch => (
                <button
                  key={ch.id}
                  onClick={() => setSelectedChannel(ch)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all ${
                    selectedChannel.id === ch.id
                      ? 'bg-primary/10 border border-primary/30'
                      : 'bg-secondary/50 hover:bg-secondary border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="text-lg">{ch.flag}</span>
                    <div className="min-w-0">
                      <p className={`text-xs font-semibold truncate ${selectedChannel.id === ch.id ? 'text-primary' : 'text-foreground'}`}>
                        {ch.name}
                      </p>
                      <p className="text-[10px] text-muted-foreground">{ch.language}</p>
                    </div>
                  </div>
                  {selectedChannel.id === ch.id && (
                    <div className="w-2 h-2 rounded-full bg-destructive animate-pulse shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default LiveNews;
