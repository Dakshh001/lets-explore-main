import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { useState, useCallback, useEffect } from "react";
import { applyTheme } from "@/lib/theme-engine";

import FestivalBanner from "@/components/FestivalBanner";
import SplashScreen from "./pages/SplashScreen";

import Auth from "./pages/Auth";
import Feed from "./pages/Index";
import Reels from "./pages/Reels";
import News from "./pages/News";
import NewsArticle from "./pages/NewsArticle";
import Games from "./pages/Games";
import GamePage from "./pages/GamePage";
import CreatePost from "./pages/CreatePost";
import Profile from "./pages/Profile";
import UserProfile from "./pages/UserProfile";
import Search from "./pages/Search";
import Videos from "./pages/Videos";
import VideoPlayer from "./pages/VideoPlayer";
import Admin from "./pages/Admin";
import CreatorLevels from "./pages/CreatorLevels";
import CreatorInsights from "./pages/CreatorInsights";
import ChatList from "./pages/ChatList";
import ChatRoom from "./pages/ChatRoom";
import Channels from "./pages/Channels";
import ChannelRoom from "./pages/ChannelRoom";
import Feedback from "./pages/Feedback";
import LiveNews from "./pages/LiveNews";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-10 h-10 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  return <>{children}</>;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/auth" element={<Auth />} />

    <Route path="/" element={<ProtectedRoute><Feed /></ProtectedRoute>} />
    <Route path="/reels" element={<ProtectedRoute><Reels /></ProtectedRoute>} />
    <Route path="/news" element={<ProtectedRoute><News /></ProtectedRoute>} />
    <Route path="/news/:id" element={<ProtectedRoute><NewsArticle /></ProtectedRoute>} />
    <Route path="/games" element={<ProtectedRoute><Games /></ProtectedRoute>} />
    <Route path="/games/:gameId" element={<ProtectedRoute><GamePage /></ProtectedRoute>} />
    <Route path="/videos" element={<ProtectedRoute><Videos /></ProtectedRoute>} />
    <Route path="/video/:id" element={<ProtectedRoute><VideoPlayer /></ProtectedRoute>} />
    <Route path="/create" element={<ProtectedRoute><CreatePost /></ProtectedRoute>} />
    <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
    <Route path="/user/:userId" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
    <Route path="/search" element={<ProtectedRoute><Search /></ProtectedRoute>} />
    <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
    <Route path="/levels" element={<ProtectedRoute><CreatorLevels /></ProtectedRoute>} />
    <Route path="/insights" element={<ProtectedRoute><CreatorInsights /></ProtectedRoute>} />
    <Route path="/chat" element={<ProtectedRoute><ChatList /></ProtectedRoute>} />
    <Route path="/chat/:conversationId" element={<ProtectedRoute><ChatRoom /></ProtectedRoute>} />
    <Route path="/channels" element={<ProtectedRoute><Channels /></ProtectedRoute>} />
    <Route path="/channels/:channelId" element={<ProtectedRoute><ChannelRoom /></ProtectedRoute>} />
    <Route path="/feedback" element={<ProtectedRoute><Feedback /></ProtectedRoute>} />
    <Route path="/live-news" element={<ProtectedRoute><LiveNews /></ProtectedRoute>} />

    <Route path="*" element={<NotFound />} />
  </Routes>
);

type AppPhase = "splash" | "app";

const App = () => {
  const [phase, setPhase] = useState<AppPhase>("splash");

  const handleSplashFinish = useCallback(() => {
    setPhase("app");
  }, []);

  useEffect(() => {
    applyTheme(document.documentElement);

    const interval = setInterval(() => {
      applyTheme(document.documentElement);
    }, 60 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />

        {phase === "splash" && <SplashScreen onFinish={handleSplashFinish} />}

        {phase === "app" && (
          <BrowserRouter>
            <AuthProvider>
              <FestivalBanner />
              <AppRoutes />
            </AuthProvider>
          </BrowserRouter>
        )}
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;