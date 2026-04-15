import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Eye, EyeOff, Mail, Lock, User, ArrowRight } from 'lucide-react';
import logo from '@/assets/logo.png';

const Auth = () => {
  const { user, loading, signIn, signUp } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <img src={logo} className="w-20 animate-pulse" />
      </div>
    );
  }

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      toast({ title: 'Email required', variant: 'destructive' });
      return;
    }

    if (password.length < 6) {
      toast({ title: 'Password must be at least 6 characters', variant: 'destructive' });
      return;
    }

    setSubmitting(true);

    try {
      if (isLogin) {
        const { error } = await signIn(email, password);
        if (error) throw error;
        toast({ title: 'Welcome back 🔥' });
      } else {
        if (!username.trim()) {
          toast({ title: 'Username required', variant: 'destructive' });
          setSubmitting(false);
          return;
        }
        const { error } = await signUp(email, password, username);
        if (error) throw error;
        toast({ title: 'Account created 🚀' });
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }

    setSubmitting(false);
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-center items-center px-5 relative overflow-hidden"
      style={{
        background: `
          radial-gradient(circle at 30% 20%, rgba(255,200,87,0.12), transparent 40%),
          radial-gradient(circle at 70% 80%, rgba(255,200,87,0.08), transparent 40%),
          #020202
        `
      }}
    >
      {/* ✨ GOLD PARTICLES */}
      <div className="absolute w-[300px] h-[300px] bg-yellow-400/10 blur-[120px] top-[-100px] left-[-100px] animate-pulse" />
      <div className="absolute w-[250px] h-[250px] bg-yellow-300/10 blur-[100px] bottom-[-80px] right-[-80px] animate-pulse" />

      {/* 🔥 LOGO */}
      <div className="mb-8 flex flex-col items-center">
        <img
          src={logo}
          className="w-20 mb-4"
          style={{
            filter: "drop-shadow(0 0 25px rgba(255,200,87,0.7))"
          }}
        />
        <h1 className="text-4xl font-bold">
          <span className="text-white">Let's </span>
          <span className="bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 bg-clip-text text-transparent">
            Explore
          </span>
        </h1>
        <p className="text-xs text-yellow-400/60 tracking-widest mt-2">
          WHERE THE WORLD CONNECTS
        </p>
      </div>

      {/* 🧊 CARD */}
      <div className="w-full max-w-md p-6 rounded-2xl bg-white/5 backdrop-blur-2xl border border-white/10 shadow-[0_0_60px_rgba(255,200,87,0.15)]">

        <h2 className="text-white text-lg font-semibold text-center mb-5">
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">

          {!isLogin && (
            <div className="relative group">
              <User className="absolute left-3 top-3 w-4 h-4 text-gray-400 group-focus-within:text-yellow-400" />
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                className="pl-10 bg-white/5 border border-white/10 text-white focus:border-yellow-400 focus:ring-yellow-400/30"
              />
            </div>
          )}

          <div className="relative group">
            <Mail className="absolute left-3 top-3 w-4 h-4 text-gray-400 group-focus-within:text-yellow-400" />
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="pl-10 bg-white/5 border border-white/10 text-white focus:border-yellow-400 focus:ring-yellow-400/30"
            />
          </div>

          <div className="relative group">
            <Lock className="absolute left-3 top-3 w-4 h-4 text-gray-400 group-focus-within:text-yellow-400" />
            <Input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="pl-10 pr-10 bg-white/5 border border-white/10 text-white focus:border-yellow-400 focus:ring-yellow-400/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-3 text-gray-400 hover:text-yellow-400"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {/* 🔥 BUTTON */}
          <Button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-xl relative overflow-hidden group border-0"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 opacity-90 group-hover:opacity-100 blur-[6px]" />

            <div className="relative z-10 flex items-center justify-center gap-2 text-black font-bold">
              {submitting ? (
                <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
              ) : (
                <>
                  {isLogin ? 'Sign In' : 'Create Account'}
                  <ArrowRight size={16} />
                </>
              )}
            </div>
          </Button>
        </form>

        {/* 🔁 TOGGLE */}
        <p className="text-center text-sm text-gray-400 mt-4">
          {isLogin ? "Don't have an account?" : "Already have an account?"}
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-yellow-400 ml-1 font-semibold hover:underline"
          >
            {isLogin ? 'Sign Up' : 'Sign In'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Auth;