import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Home, Film, Newspaper, Gamepad2, Plus, Coins, Search, User, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import CreateModal from '@/components/CreateModal';
import NotificationCenter from '@/components/NotificationCenter';
import { supabase } from '@/integrations/supabase/client';
import logo from '@/assets/logo.png';

const navItems = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/reels', icon: Film, label: 'Reels' },
  { to: '/news', icon: Newspaper, label: 'News' },
  { to: '/games', icon: Gamepad2, label: 'Games' },
  { to: '/profile', icon: User, label: 'Profile' },
];

interface AppLayoutProps {
  children: React.ReactNode;
  hideHeader?: boolean;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children, hideHeader = false }) => {
  const { user, coinBalance } = useAuth();
  const location = useLocation();
  const [createOpen, setCreateOpen] = useState(false);
  const [totalUnread, setTotalUnread] = useState(0);

  const fetchUnreadCount = useCallback(async () => {
    if (!user) return;
    const { count, error } = await supabase
      .from('messages' as any)
      .select('id', { count: 'exact', head: true })
      .neq('sender_id', user.id)
      .eq('is_read', false);
    if (!error && count !== null) setTotalUnread(count);
  }, [user]);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 10000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel('chat-badge-rt')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload: any) => {
        if (payload.new?.sender_id !== user.id) setTotalUnread(prev => prev + 1);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, () => {
        fetchUnreadCount();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, fetchUnreadCount]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* 🔥 PREMIUM TOP NAV */}
      {!hideHeader && (
        <header className="sticky top-0 z-50 backdrop-blur-xl bg-black/60 border-b border-white/10">
          <div className="max-w-6xl mx-auto px-3 h-12 flex items-center justify-between">

            {/* 🔥 PREMIUM LOGO + NAME */}
            <Link to="/" className="flex items-center gap-2 group">
              <img
                src={logo}
                alt="Let's Explore"
                className="w-7 h-7 transition-transform duration-300 group-hover:scale-110"
              />

              <span className="text-base font-semibold tracking-wide">
                <span className="text-white">Let’s</span>
                <span className="text-yellow-400 ml-1 drop-shadow-[0_0_6px_rgba(250,204,21,0.5)]">
                  Explore
                </span>
              </span>
            </Link>

            {/* RIGHT SIDE */}
            <div className="flex items-center gap-1">

              {/* Coins */}
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 backdrop-blur-md text-[11px] font-semibold border border-white/10">
                <Coins className="w-3 h-3 text-yellow-400" />
                <span className="text-white">{coinBalance?.balance ?? 0}</span>
              </div>

              <NotificationCenter />

              {/* Chat */}
              <Link to="/chat" className="relative">
                <Button variant="ghost" size="icon" className="w-8 h-8 text-gray-400 hover:text-white transition-colors">
                  <MessageCircle className="w-4 h-4" />
                </Button>

                {totalUnread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-yellow-400 text-[10px] font-bold text-black flex items-center justify-center shadow-lg">
                    {totalUnread > 99 ? '99+' : totalUnread}
                  </span>
                )}
              </Link>

              {/* Search */}
              <Link to="/search">
                <Button variant="ghost" size="icon" className="w-8 h-8 text-gray-400 hover:text-white transition-colors">
                  <Search className="w-4 h-4" />
                </Button>
              </Link>

              {/* Create */}
              <Button
                size="icon"
                className="w-8 h-8 bg-yellow-400 text-black rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 active:scale-95"
                onClick={() => setCreateOpen(true)}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </header>
      )}

      {/* CONTENT */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 pt-4 pb-28">
        {children}
      </main>

      {/* 🔥 BOTTOM NAV (CLEANED) */}
      <nav className="fixed bottom-0 left-0 right-0 z-[70] backdrop-blur-xl bg-black/70 border-t border-white/10">
        <div className="flex justify-around py-1">
          {navItems.map(({ to, icon: Icon, label }) => {
            const active = location.pathname === to || (to === '/' && location.pathname === '/');
            return (
              <Link
                key={to}
                to={to}
                className="flex flex-col items-center gap-0.5 py-1.5 px-3 text-[10px] transition-all duration-200"
              >
                <div className={`transition-all duration-200 ${active ? 'scale-110 text-yellow-400' : 'text-gray-400'}`}>
                  <Icon className="w-5 h-5" />
                </div>

                <span className={`${active ? 'text-yellow-400 font-semibold' : 'text-gray-400'}`}>
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <CreateModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
};

export default AppLayout;