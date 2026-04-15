import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Loader2 } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { followUser, unfollowUser, checkFollowing } from '@/lib/social-api';
import { useToast } from '@/hooks/use-toast';

interface FollowListProps {
  userId: string;
  type: 'followers' | 'following';
  open: boolean;
  onClose: () => void;
}

interface UserItem {
  user_id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  isFollowing: boolean;
}

const FollowList: React.FC<FollowListProps> = ({ userId, type, open, onClose }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open) return;
    loadUsers();
  }, [open, userId, type]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      // Get follow relationships
      const column = type === 'followers' ? 'following_id' : 'follower_id';
      const targetColumn = type === 'followers' ? 'follower_id' : 'following_id';
      
      const { data: follows } = await supabase
        .from('follows')
        .select('*')
        .eq(column, userId);

      if (!follows?.length) {
        setUsers([]);
        setLoading(false);
        return;
      }

      const userIds = follows.map(f => (f as any)[targetColumn]);
      
      // Get profiles
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, username, display_name, avatar_url')
        .in('user_id', userIds);

      // Check if current user follows each of them
      let followingSet = new Set<string>();
      if (user) {
        const { data: myFollows } = await supabase
          .from('follows')
          .select('following_id')
          .eq('follower_id', user.id)
          .in('following_id', userIds);
        followingSet = new Set((myFollows || []).map(f => f.following_id));
      }

      const items: UserItem[] = (profiles || []).map(p => ({
        user_id: p.user_id,
        username: p.username,
        display_name: p.display_name,
        avatar_url: p.avatar_url,
        isFollowing: followingSet.has(p.user_id),
      }));

      setUsers(items);
    } catch (err) {
      console.error('Failed to load follow list:', err);
    }
    setLoading(false);
  };

  const handleToggleFollow = async (targetId: string, currentlyFollowing: boolean) => {
    if (!user) return;
    try {
      if (currentlyFollowing) {
        await unfollowUser(user.id, targetId);
      } else {
        await followUser(user.id, targetId);
      }
      setUsers(prev =>
        prev.map(u =>
          u.user_id === targetId ? { ...u, isFollowing: !currentlyFollowing } : u
        )
      );
    } catch {
      toast({ title: 'Error', variant: 'destructive' });
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-card border border-border rounded-xl w-full max-w-sm max-h-[70vh] overflow-hidden shadow-card animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-base font-display font-bold text-foreground capitalize">{type}</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-secondary transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* List */}
        <div className="overflow-y-auto max-h-[calc(70vh-60px)]">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-sm text-muted-foreground">
                {type === 'followers' ? 'No followers yet' : 'Not following anyone yet'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {users.map(u => (
                <div key={u.user_id} className="flex items-center gap-3 px-4 py-3">
                  <button onClick={() => { onClose(); navigate(`/user/${u.user_id}`); }}>
                    <Avatar className="w-10 h-10 ring-2 ring-primary/10">
                      {u.avatar_url ? (
                        <img src={u.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
                      ) : (
                        <AvatarFallback className="bg-secondary text-foreground text-sm font-bold">
                          {u.username?.[0]?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      )}
                    </Avatar>
                  </button>
                  <div className="flex-1 min-w-0">
                    <button
                      onClick={() => { onClose(); navigate(`/user/${u.user_id}`); }}
                      className="text-sm font-semibold text-foreground hover:underline truncate block"
                    >
                      {u.username}
                    </button>
                    {u.display_name && (
                      <p className="text-xs text-muted-foreground truncate">{u.display_name}</p>
                    )}
                  </div>
                  {user && u.user_id !== user.id && (
                    <Button
                      variant={u.isFollowing ? 'secondary' : 'default'}
                      size="sm"
                      className={`text-xs h-8 px-4 ${!u.isFollowing ? 'gradient-primary text-primary-foreground' : ''}`}
                      onClick={() => handleToggleFollow(u.user_id, u.isFollowing)}
                    >
                      {u.isFollowing ? 'Following' : 'Follow'}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FollowList;
