import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';
import { fetchCoinBalance, claimDailyLogin, type CoinBalance } from '@/lib/coins-api';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  profile: any;
  isAdmin: boolean;
  coinBalance: CoinBalance | null;
  signUp: (email: string, password: string, username: string) => Promise<any>;
  signIn: (email: string, password: string) => Promise<any>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshCoins: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [coinBalance, setCoinBalance] = useState<CoinBalance | null>(null);

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle();
    setProfile(data);
    const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', userId);
    setIsAdmin(roles?.some(r => r.role === 'admin') ?? false);
  };

  const refreshCoins = async () => {
    if (!user) return;
    const bal = await fetchCoinBalance(user.id);
    setCoinBalance(bal);
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id);
      await refreshCoins();
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setTimeout(() => {
          fetchProfile(session.user.id);
          fetchCoinBalance(session.user.id).then(setCoinBalance);
          // Auto claim daily login
          claimDailyLogin(session.user.id).catch(() => {});
        }, 0);
      } else {
        setProfile(null);
        setIsAdmin(false);
        setCoinBalance(null);
      }
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
        fetchCoinBalance(session.user.id).then(setCoinBalance);
        claimDailyLogin(session.user.id).catch(() => {});
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, username: string) => {
    return supabase.auth.signUp({
      email,
      password,
      options: { data: { username, display_name: username } }
    });
  };

  const signIn = async (email: string, password: string) => {
    return supabase.auth.signInWithPassword({ email, password });
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setIsAdmin(false);
    setCoinBalance(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, profile, isAdmin, coinBalance, signUp, signIn, signOut, refreshProfile, refreshCoins }}>
      {children}
    </AuthContext.Provider>
  );
};
