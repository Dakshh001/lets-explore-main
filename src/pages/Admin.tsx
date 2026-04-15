import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { deletePost } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Users, FileText, Flag, Loader2, Ticket } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AdminCoupons from '@/components/AdminCoupons';

const Admin = () => {
  const { isAdmin, loading } = useAuth();
  const { toast } = useToast();
  const [posts, setPosts] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!isAdmin) return;
    loadData();
  }, [isAdmin]);

  const loadData = async () => {
    setLoadingData(true);
    const [postsRes, usersRes, reportsRes] = await Promise.all([
      supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('reports').select('*').order('created_at', { ascending: false }),
    ]);
    setPosts(postsRes.data ?? []);
    setUsers(usersRes.data ?? []);
    setReports(reportsRes.data ?? []);
    setLoadingData(false);
  };

  const handleDeletePost = async (id: string) => {
    await deletePost(id);
    toast({ title: 'Post deleted' });
    loadData();
  };

  const handleResolveReport = async (id: string) => {
    await supabase.from('reports').update({ status: 'resolved' }).eq('id', id);
    toast({ title: 'Report resolved' });
    loadData();
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>;
  if (!isAdmin) return <Navigate to="/" />;

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-display font-bold mb-6">Admin Panel</h1>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <Card className="shadow-card"><CardContent className="pt-6 text-center">
            <FileText className="w-8 h-8 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{posts.length}</p>
            <p className="text-sm text-muted-foreground">Posts</p>
          </CardContent></Card>
          <Card className="shadow-card"><CardContent className="pt-6 text-center">
            <Users className="w-8 h-8 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{users.length}</p>
            <p className="text-sm text-muted-foreground">Users</p>
          </CardContent></Card>
          <Card className="shadow-card"><CardContent className="pt-6 text-center">
            <Flag className="w-8 h-8 text-accent mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{reports.filter(r => r.status === 'pending').length}</p>
            <p className="text-sm text-muted-foreground">Reports</p>
          </CardContent></Card>
        </div>

        <Tabs defaultValue="posts">
          <TabsList>
            <TabsTrigger value="posts">Posts</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
            <TabsTrigger value="coupons">Coupons</TabsTrigger>
          </TabsList>

          <TabsContent value="posts" className="space-y-2 mt-4">
            {loadingData ? <Loader2 className="animate-spin mx-auto" /> : posts.map(p => (
              <div key={p.id} className="flex items-center justify-between p-3 bg-card rounded-lg border border-border">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{p.caption || p.content || 'No caption'}</p>
                  <p className="text-xs text-muted-foreground">{p.post_type} • {new Date(p.created_at).toLocaleDateString()}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => handleDeletePost(p.id)} className="text-destructive shrink-0">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="users" className="space-y-2 mt-4">
            {users.map(u => (
              <div key={u.id} className="flex items-center justify-between p-3 bg-card rounded-lg border border-border">
                <div>
                  <p className="text-sm font-medium text-foreground">@{u.username}</p>
                  <p className="text-xs text-muted-foreground">{u.display_name} • Joined {new Date(u.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="reports" className="space-y-2 mt-4">
            {reports.length === 0 ? <p className="text-muted-foreground text-center py-8">No reports</p> : reports.map(r => (
              <div key={r.id} className="flex items-center justify-between p-3 bg-card rounded-lg border border-border">
                <div>
                  <p className="text-sm text-foreground">{r.reason}</p>
                  <p className="text-xs text-muted-foreground">Status: {r.status}</p>
                </div>
                {r.status === 'pending' && (
                  <Button size="sm" variant="outline" onClick={() => handleResolveReport(r.id)}>Resolve</Button>
                )}
              </div>
            ))}
          </TabsContent>

          <TabsContent value="coupons" className="mt-4">
            <AdminCoupons />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
};

export default Admin;
