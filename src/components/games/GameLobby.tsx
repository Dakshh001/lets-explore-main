import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useMultiplayer, useGameInvites, type GameRoom } from '@/hooks/useMultiplayer';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Users, Copy, UserPlus, Check, X, Loader2, Gamepad2, Bot, Monitor, Wifi, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import MultiplayerChat from './MultiplayerChat';

interface GameLobbyProps {
  gameName: string;
  gameLabel: string;
  onStartLocal: () => void;
  onStartAI: () => void;
  onStartOnline: (room: GameRoom) => void;
}

const GameLobby: React.FC<GameLobbyProps> = ({ gameName, gameLabel, onStartLocal, onStartAI, onStartOnline }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { room, loading, createRoom, joinRoom, leaveRoom } = useMultiplayer(gameName);
  const { invites, sendInvite, respondInvite } = useGameInvites();
  const [joinCode, setJoinCode] = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [followers, setFollowers] = useState<any[]>([]);
  const [inviteSent, setInviteSent] = useState<Set<string>>(new Set());
  const [opponentProfile, setOpponentProfile] = useState<any>(null);

  // Auto-start when room is playing
  useEffect(() => {
    if (room?.status === 'playing') onStartOnline(room);
  }, [room?.status]);

  // Fetch friends for invite
  useEffect(() => {
    if (!showInvite || !user) return;
    const fetchFollowers = async () => {
      const { data: followData } = await supabase
        .from('follows')
        .select('follower_id, following_id')
        .or(`follower_id.eq.${user.id},following_id.eq.${user.id}`);
      if (!followData) return;
      const ids = [...new Set(followData.map(f => f.follower_id === user.id ? f.following_id : f.follower_id))];
      if (ids.length === 0) return;
      const { data: profiles } = await supabase.from('profiles').select('user_id, username, display_name, avatar_url').in('user_id', ids);
      setFollowers(profiles || []);
    };
    fetchFollowers();
  }, [showInvite, user]);

  // Fetch opponent profile when guest joins
  useEffect(() => {
    if (!room?.guest_id || room.guest_id === user?.id) return;
    supabase.from('profiles').select('username, display_name, avatar_url').eq('user_id', room.guest_id).single()
      .then(({ data }) => setOpponentProfile(data));
  }, [room?.guest_id, user?.id]);

  const handleCreate = async () => {
    const r = await createRoom();
    if (r) toast({ title: 'Room created!', description: `Code: ${r.room_code}` });
  };

  const handleJoin = async () => {
    if (!joinCode.trim()) return;
    await joinRoom(joinCode.trim().toUpperCase());
  };

  const handleInvite = async (receiverId: string) => {
    if (!room) return;
    await sendInvite(receiverId, room.id, gameName);
    setInviteSent(prev => new Set(prev).add(receiverId));
    toast({ title: 'Invite sent!' });
  };

  const handleAcceptInvite = async (inv: any) => {
    await respondInvite(inv.id, true);
    // Join the room by looking it up
    const { data } = await supabase
      .from('game_rooms')
      .select('*')
      .eq('id', inv.room_id)
      .single();
    if (data && user) {
      await supabase.from('game_rooms').update({ guest_id: user.id, status: 'playing' }).eq('id', inv.room_id);
    }
  };

  const copyCode = () => {
    if (room) {
      navigator.clipboard.writeText(room.room_code);
      toast({ title: 'Copied!', description: room.room_code });
    }
  };

  const gameInvites = invites.filter(i => i.game_name === gameName);

  return (
    <div className="space-y-4 max-w-md mx-auto">
      {/* Game Invites */}
      {gameInvites.length > 0 && (
        <Card className="border-primary/50 shadow-card">
          <CardContent className="p-4 space-y-2">
            <p className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-primary" /> Game Invites
            </p>
            {gameInvites.map(inv => (
              <div key={inv.id} className="flex items-center justify-between p-3 rounded-xl bg-secondary">
                <div>
                  <p className="text-sm font-medium text-foreground">You've been invited to play!</p>
                  <p className="text-[10px] text-muted-foreground">{gameLabel}</p>
                </div>
                <div className="flex gap-1.5">
                  <Button size="sm" className="h-8 text-xs gap-1" onClick={() => handleAcceptInvite(inv)}>
                    <Check className="w-3 h-3" /> Accept
                  </Button>
                  <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => respondInvite(inv.id, false)}>
                    <X className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card className="border-border shadow-card">
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-center text-lg flex items-center justify-center gap-2">
            <Gamepad2 className="w-5 h-5 text-primary" /> {gameLabel}
          </CardTitle>
          <p className="text-xs text-muted-foreground text-center">Choose how you want to play</p>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Solo modes */}
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={onStartAI} variant="outline" className="h-16 flex-col gap-1.5">
              <Bot className="w-5 h-5 text-primary" />
              <span className="text-xs">vs Computer</span>
            </Button>
            <Button onClick={onStartLocal} variant="outline" className="h-16 flex-col gap-1.5">
              <Monitor className="w-5 h-5 text-primary" />
              <span className="text-xs">Same Device</span>
            </Button>
          </div>

          {/* Online multiplayer */}
          <div className="border-t border-border pt-3">
            <p className="text-xs font-semibold text-center text-muted-foreground mb-3 flex items-center justify-center gap-1.5">
              <Wifi className="w-3.5 h-3.5" /> Online Multiplayer
            </p>

            {!room ? (
              <div className="space-y-2">
                <Button onClick={handleCreate} className="w-full gradient-primary text-primary-foreground h-11" disabled={loading}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Users className="w-4 h-4 mr-2" />}
                  Create Room & Invite Friends
                </Button>
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter room code"
                    value={joinCode}
                    onChange={e => setJoinCode(e.target.value.toUpperCase())}
                    className="flex-1 font-mono text-center tracking-widest"
                    maxLength={6}
                  />
                  <Button onClick={handleJoin} disabled={loading || !joinCode.trim()} className="px-5">Join</Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Room code display */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-secondary">
                  <div>
                    <p className="text-[10px] text-muted-foreground">Room Code</p>
                    <p className="text-2xl font-bold font-mono tracking-[0.3em] text-foreground">{room.room_code}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button size="icon" variant="ghost" onClick={copyCode} className="w-8 h-8"><Copy className="w-4 h-4" /></Button>
                  </div>
                </div>

                {/* Status */}
                <div className="text-center">
                  {room.guest_id ? (
                    <div className="flex items-center justify-center gap-2">
                      {opponentProfile && (
                        <Avatar className="w-7 h-7">
                          {opponentProfile.avatar_url ? (
                            <img src={opponentProfile.avatar_url} className="w-full h-full object-cover rounded-full" />
                          ) : (
                            <AvatarFallback className="text-[10px]">{opponentProfile.username?.[0]?.toUpperCase()}</AvatarFallback>
                          )}
                        </Avatar>
                      )}
                      <p className="text-sm text-foreground font-medium animate-pulse">
                        {opponentProfile?.display_name || opponentProfile?.username || 'Opponent'} joined! Starting...
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground animate-pulse">
                      Waiting for opponent to join...
                    </p>
                  )}
                </div>

                {/* Invite friends */}
                <Button variant="outline" className="w-full gap-2" onClick={() => setShowInvite(!showInvite)}>
                  <UserPlus className="w-4 h-4" /> Invite Friend
                </Button>

                {showInvite && (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto rounded-xl border border-border p-2">
                    {followers.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-4">No friends found. Follow users to invite them!</p>
                    ) : followers.map(f => (
                      <div key={f.user_id} className="flex items-center justify-between p-2 rounded-lg hover:bg-secondary transition-colors">
                        <div className="flex items-center gap-2">
                          <Avatar className="w-8 h-8">
                            {f.avatar_url ? (
                              <img src={f.avatar_url} className="w-full h-full object-cover rounded-full" />
                            ) : (
                              <AvatarFallback className="text-[10px] bg-secondary">{f.username?.[0]?.toUpperCase()}</AvatarFallback>
                            )}
                          </Avatar>
                          <div>
                            <p className="text-xs font-medium text-foreground">{f.display_name || f.username}</p>
                            <p className="text-[10px] text-muted-foreground">@{f.username}</p>
                          </div>
                        </div>
                        {inviteSent.has(f.user_id) ? (
                          <span className="text-[10px] text-green-500 flex items-center gap-1"><Check className="w-3 h-3" /> Sent</span>
                        ) : (
                          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleInvite(f.user_id)}>Invite</Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Leave */}
                <Button variant="ghost" size="sm" className="w-full text-xs text-muted-foreground" onClick={leaveRoom}>
                  <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Leave Room
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default GameLobby;
