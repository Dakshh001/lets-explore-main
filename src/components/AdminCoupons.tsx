import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Trash2, Eye, Ticket, Users, Loader2 } from 'lucide-react';
import { fetchCoupons, createCoupon, updateCoupon, deleteCoupon, fetchCouponUsages, type Coupon, type CouponUsage } from '@/lib/coupon-api';
import { supabase } from '@/integrations/supabase/client';

const AdminCoupons: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [usagesFor, setUsagesFor] = useState<string | null>(null);
  const [usages, setUsages] = useState<CouponUsage[]>([]);
  const [usageProfiles, setUsageProfiles] = useState<Record<string, string>>({});
  const [loadingUsages, setLoadingUsages] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form state
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('');
  const [minOrder, setMinOrder] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [perUserLimit, setPerUserLimit] = useState('1');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchCoupons();
      setCoupons(data);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const resetForm = () => {
    setCode(''); setDescription(''); setDiscountType('percentage'); setDiscountValue('');
    setMinOrder(''); setMaxUses(''); setPerUserLimit('1'); setExpiresAt(''); setIsActive(true);
    setEditing(null);
  };

  const openEdit = (c: Coupon) => {
    setEditing(c);
    setCode(c.code);
    setDescription(c.description || '');
    setDiscountType(c.discount_type);
    setDiscountValue(String(c.discount_value));
    setMinOrder(c.min_order_value ? String(c.min_order_value) : '');
    setMaxUses(c.max_uses ? String(c.max_uses) : '');
    setPerUserLimit(String(c.per_user_limit));
    setExpiresAt(c.expires_at ? c.expires_at.slice(0, 16) : '');
    setIsActive(c.is_active);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!code.trim() || !discountValue || !user) return;
    setSaving(true);
    try {
      if (editing) {
        await updateCoupon(editing.id, {
          code: code.toUpperCase().trim(),
          description: description || null,
          discount_type: discountType,
          discount_value: parseFloat(discountValue),
          min_order_value: minOrder ? parseFloat(minOrder) : 0,
          max_uses: maxUses ? parseInt(maxUses) : null,
          per_user_limit: parseInt(perUserLimit) || 1,
          expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
          is_active: isActive,
        } as any);
        toast({ title: 'Coupon updated' });
      } else {
        await createCoupon({
          code: code.toUpperCase().trim(),
          description: description || undefined,
          discount_type: discountType,
          discount_value: parseFloat(discountValue),
          min_order_value: minOrder ? parseFloat(minOrder) : 0,
          max_uses: maxUses ? parseInt(maxUses) : null,
          per_user_limit: parseInt(perUserLimit) || 1,
          expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
          created_by: user.id,
        });
        toast({ title: 'Coupon created' });
      }
      resetForm();
      setShowForm(false);
      load();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCoupon(id);
      toast({ title: 'Coupon deleted' });
      load();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleToggleActive = async (c: Coupon) => {
    await updateCoupon(c.id, { is_active: !c.is_active } as any);
    load();
  };

  const viewUsages = async (couponId: string) => {
    setUsagesFor(couponId);
    setLoadingUsages(true);
    const data = await fetchCouponUsages(couponId);
    setUsages(data);
    // Fetch user profiles
    const userIds = [...new Set(data.map(u => u.user_id))];
    if (userIds.length > 0) {
      const { data: profiles } = await supabase.from('profiles').select('user_id, username').in('user_id', userIds);
      const map: Record<string, string> = {};
      profiles?.forEach(p => { map[p.user_id] = p.username; });
      setUsageProfiles(map);
    }
    setLoadingUsages(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Ticket className="w-4 h-4 text-primary" /> Coupons ({coupons.length})
        </h3>
        <Button size="sm" onClick={() => { resetForm(); setShowForm(true); }} className="text-xs h-8">
          <Plus className="w-3.5 h-3.5 mr-1" /> Create
        </Button>
      </div>

      {loading ? (
        <div className="py-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
      ) : coupons.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">No coupons yet. Create one to get started.</p>
      ) : (
        <div className="space-y-2">
          {coupons.map(c => {
            const expired = c.expires_at && new Date(c.expires_at) < new Date();
            const maxReached = c.max_uses !== null && c.times_used >= c.max_uses;
            return (
              <div key={c.id} className="p-3 bg-card rounded-xl border border-border">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-sm font-bold text-primary">{c.code}</span>
                      {!c.is_active && <Badge variant="secondary" className="text-[9px]">Disabled</Badge>}
                      {expired && <Badge variant="destructive" className="text-[9px]">Expired</Badge>}
                      {maxReached && <Badge variant="secondary" className="text-[9px]">Max Used</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">{c.description || 'No description'}</p>
                    <div className="flex flex-wrap gap-2 mt-1.5 text-[10px] text-muted-foreground">
                      <span className="bg-secondary px-1.5 py-0.5 rounded">
                        {c.discount_type === 'percentage' ? `${c.discount_value}% off` : `₹${c.discount_value} off`}
                      </span>
                      {c.min_order_value > 0 && <span className="bg-secondary px-1.5 py-0.5 rounded">Min: ₹{c.min_order_value}</span>}
                      <span className="bg-secondary px-1.5 py-0.5 rounded">
                        Used: {c.times_used}{c.max_uses ? `/${c.max_uses}` : ''}
                      </span>
                      <span className="bg-secondary px-1.5 py-0.5 rounded">Per user: {c.per_user_limit}</span>
                      {c.expires_at && (
                        <span className="bg-secondary px-1.5 py-0.5 rounded">
                          Expires: {new Date(c.expires_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button size="icon" variant="ghost" className="w-7 h-7" onClick={() => viewUsages(c.id)} title="View usages">
                      <Eye className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="w-7 h-7" onClick={() => openEdit(c)} title="Edit">
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Switch checked={c.is_active} onCheckedChange={() => handleToggleActive(c)} className="scale-75" />
                    <Button size="icon" variant="ghost" className="w-7 h-7 text-destructive" onClick={() => handleDelete(c.id)} title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={v => { if (!v) { resetForm(); setShowForm(false); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold">{editing ? 'Edit Coupon' : 'Create Coupon'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Coupon Code *</Label>
              <Input value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="E.g. SAVE20" className="h-9 text-sm font-mono" maxLength={20} />
            </div>
            <div>
              <Label className="text-xs">Description</Label>
              <Input value={description} onChange={e => setDescription(e.target.value)} placeholder="20% off on first order" className="h-9 text-sm" maxLength={200} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Discount Type *</Label>
                <Select value={discountType} onValueChange={v => setDiscountType(v as any)}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage (%)</SelectItem>
                    <SelectItem value="fixed">Fixed Amount (₹)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Discount Value *</Label>
                <Input type="number" value={discountValue} onChange={e => setDiscountValue(e.target.value)} placeholder={discountType === 'percentage' ? 'E.g. 20' : 'E.g. 100'} className="h-9 text-sm" min="0" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Min Order Value</Label>
                <Input type="number" value={minOrder} onChange={e => setMinOrder(e.target.value)} placeholder="0" className="h-9 text-sm" min="0" />
              </div>
              <div>
                <Label className="text-xs">Max Total Uses</Label>
                <Input type="number" value={maxUses} onChange={e => setMaxUses(e.target.value)} placeholder="Unlimited" className="h-9 text-sm" min="1" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Per User Limit</Label>
                <Input type="number" value={perUserLimit} onChange={e => setPerUserLimit(e.target.value)} placeholder="1" className="h-9 text-sm" min="1" />
              </div>
              <div>
                <Label className="text-xs">Expiry Date</Label>
                <Input type="datetime-local" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} className="h-9 text-sm" />
              </div>
            </div>
            {editing && (
              <div className="flex items-center gap-2">
                <Switch checked={isActive} onCheckedChange={setIsActive} />
                <Label className="text-xs">Active</Label>
              </div>
            )}
            <Button onClick={handleSave} disabled={saving || !code.trim() || !discountValue} className="w-full">
              {saving ? 'Saving...' : editing ? 'Update Coupon' : 'Create Coupon'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Usages Dialog */}
      <Dialog open={!!usagesFor} onOpenChange={v => !v && setUsagesFor(null)}>
        <DialogContent className="max-w-md max-h-[70vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold flex items-center gap-2">
              <Users className="w-4 h-4" /> Coupon Redemptions
            </DialogTitle>
          </DialogHeader>
          {loadingUsages ? (
            <div className="py-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin" /></div>
          ) : usages.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No redemptions yet</p>
          ) : (
            <div className="space-y-2">
              {usages.map(u => (
                <div key={u.id} className="flex items-center justify-between p-2.5 bg-secondary rounded-lg">
                  <div>
                    <p className="text-xs font-medium text-foreground">@{usageProfiles[u.user_id] || 'unknown'}</p>
                    <p className="text-[10px] text-muted-foreground">{new Date(u.created_at).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-primary">₹{u.discount_applied} off</p>
                    {u.order_amount > 0 && <p className="text-[10px] text-muted-foreground">Order: ₹{u.order_amount}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminCoupons;
