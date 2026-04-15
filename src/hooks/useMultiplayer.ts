import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface GameRoom {
  id: string;
  game_name: string;
  room_code: string;
  host_id: string;
  guest_id: string | null;
  status: string;
  game_state: any;
  current_turn: string | null;
  winner_id: string | null;
  created_at: string;
  updated_at: string;
}

export const useMultiplayer = (gameName: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [loading, setLoading] = useState(false);
  const channelRef = useRef<any>(null);

  const createRoom = useCallback(async () => {
    if (!user) return null;
    setLoading(true);
    const { data, error } = await supabase
      .from('game_rooms')
      .insert({ game_name: gameName, host_id: user.id, current_turn: user.id })
      .select()
      .single();
    setLoading(false);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return null; }
    setRoom(data as unknown as GameRoom);
    return data as unknown as GameRoom;
  }, [user, gameName, toast]);

  const joinRoom = useCallback(async (roomCode: string) => {
    if (!user) return null;
    setLoading(true);
    const { data: existing, error: fetchErr } = await supabase
      .from('game_rooms')
      .select('*')
      .eq('room_code', roomCode)
      .eq('game_name', gameName)
      .eq('status', 'waiting')
      .maybeSingle();
    if (fetchErr || !existing) {
      setLoading(false);
      toast({ title: 'Room not found', description: 'Invalid code or room is full', variant: 'destructive' });
      return null;
    }
    const { data, error } = await supabase
      .from('game_rooms')
      .update({ guest_id: user.id, status: 'playing' })
      .eq('id', existing.id)
      .select()
      .single();
    setLoading(false);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return null; }
    setRoom(data as unknown as GameRoom);
    return data as unknown as GameRoom;
  }, [user, gameName, toast]);

  const updateGameState = useCallback(async (state: any, nextTurn?: string, winnerId?: string | null) => {
    if (!room) return;
    const update: any = { game_state: state, updated_at: new Date().toISOString() };
    if (nextTurn) update.current_turn = nextTurn;
    if (winnerId !== undefined) { update.winner_id = winnerId; update.status = winnerId ? 'finished' : update.status; }
    await supabase.from('game_rooms').update(update).eq('id', room.id);
  }, [room]);

  const leaveRoom = useCallback(async () => {
    if (!room || !user) return;
    if (room.host_id === user.id) {
      await supabase.from('game_rooms').delete().eq('id', room.id);
    } else {
      await supabase.from('game_rooms').update({ guest_id: null, status: 'waiting' }).eq('id', room.id);
    }
    setRoom(null);
  }, [room, user]);

  // Subscribe to room changes
  useEffect(() => {
    if (!room) return;
    channelRef.current = supabase
      .channel(`room-${room.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'game_rooms', filter: `id=eq.${room.id}` },
        (payload: any) => { setRoom(payload.new as GameRoom); }
      )
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'game_rooms', filter: `id=eq.${room.id}` },
        () => { setRoom(null); toast({ title: 'Room closed', description: 'The host left the game' }); }
      )
      .subscribe();
    return () => { channelRef.current?.unsubscribe(); };
  }, [room?.id, toast]);

  const isHost = room?.host_id === user?.id;
  const isMyTurn = room?.current_turn === user?.id;
  const opponentId = isHost ? room?.guest_id : room?.host_id;

  return { room, loading, createRoom, joinRoom, updateGameState, leaveRoom, isHost, isMyTurn, opponentId, setRoom };
};

export const useGameInvites = () => {
  const { user } = useAuth();
  const [invites, setInvites] = useState<any[]>([]);

  const sendInvite = async (receiverId: string, roomId: string, gameName: string) => {
    if (!user) return;
    await supabase.from('game_invites').insert({
      sender_id: user.id, receiver_id: receiverId, room_id: roomId, game_name: gameName
    });
  };

  const respondInvite = async (inviteId: string, accept: boolean) => {
    await supabase.from('game_invites').update({ status: accept ? 'accepted' : 'declined' }).eq('id', inviteId);
  };

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const { data } = await supabase
        .from('game_invites')
        .select('*')
        .eq('receiver_id', user.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      setInvites(data || []);
    };
    fetch();
    const channel = supabase
      .channel('invites')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'game_invites', filter: `receiver_id=eq.${user.id}` },
        () => fetch()
      )
      .subscribe();
    return () => { channel.unsubscribe(); };
  }, [user]);

  return { invites, sendInvite, respondInvite };
};
