import React, { useState, useEffect } from 'react';
import { Briefcase, Phone, Globe, MessageCircle, Calendar, Mail, User, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { getBusinessProfile, upsertBusinessProfile, ACTION_OPTIONS } from '@/lib/business-api';

const BusinessSettings: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isBusiness, setIsBusiness] = useState(false);
  const [businessName, setBusinessName] = useState('');
  const [businessCategory, setBusinessCategory] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [selectedActions, setSelectedActions] = useState<string[]>([]);

  useEffect(() => {
    if (!user) return;
    getBusinessProfile(user.id).then(bp => {
      if (bp) {
        setIsBusiness(bp.is_business);
        setBusinessName(bp.business_name || '');
        setBusinessCategory(bp.business_category || '');
        setWhatsapp(bp.whatsapp_number || '');
        setPhone(bp.phone_number || '');
        setWebsite(bp.website_url || '');
        setSelectedActions(bp.default_actions || []);
      }
      setLoading(false);
    });
  }, [user]);

  const toggleAction = (id: string) => {
    setSelectedActions(prev =>
      prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await upsertBusinessProfile(user.id, {
        is_business: isBusiness,
        business_name: businessName.trim() || null,
        business_category: businessCategory.trim() || null,
        whatsapp_number: whatsapp.trim() || null,
        phone_number: phone.trim() || null,
        website_url: website.trim() || null,
        default_actions: selectedActions,
      });
      toast({ title: 'Business settings saved!' });
    } catch {
      toast({ title: 'Error saving', variant: 'destructive' });
    }
    setSaving(false);
  };

  if (loading) return <div className="py-4 text-center text-muted-foreground text-sm">Loading...</div>;

  const iconMap: Record<string, React.ReactNode> = {
    MessageCircle: <MessageCircle className="w-3.5 h-3.5" />,
    Phone: <Phone className="w-3.5 h-3.5" />,
    User: <User className="w-3.5 h-3.5" />,
    Globe: <Globe className="w-3.5 h-3.5" />,
    Mail: <Mail className="w-3.5 h-3.5" />,
    Calendar: <Calendar className="w-3.5 h-3.5" />,
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Business Mode</span>
        </div>
        <Switch checked={isBusiness} onCheckedChange={setIsBusiness} />
      </div>

      {isBusiness && (
        <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Business Name</label>
            <Input value={businessName} onChange={e => setBusinessName(e.target.value)} placeholder="Your business name" className="bg-secondary border-border h-9 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Category</label>
            <Input value={businessCategory} onChange={e => setBusinessCategory(e.target.value)} placeholder="e.g. Food, Services, Tech" className="bg-secondary border-border h-9 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
              <MessageCircle className="w-3 h-3 text-green-500" /> WhatsApp Number
            </label>
            <Input value={whatsapp} onChange={e => setWhatsapp(e.target.value)} placeholder="+1234567890" className="bg-secondary border-border h-9 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
              <Phone className="w-3 h-3 text-blue-500" /> Phone Number
            </label>
            <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1234567890" className="bg-secondary border-border h-9 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
              <Globe className="w-3 h-3 text-cyan-500" /> Website URL
            </label>
            <Input value={website} onChange={e => setWebsite(e.target.value)} placeholder="https://yoursite.com" className="bg-secondary border-border h-9 text-sm" />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-2 block">Default Action Buttons</label>
            <div className="grid grid-cols-2 gap-2">
              {ACTION_OPTIONS.map(action => (
                <button
                  key={action.id}
                  onClick={() => toggleAction(action.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    selectedActions.includes(action.id)
                      ? 'bg-primary/10 text-primary ring-1 ring-primary/30'
                      : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
                  }`}
                >
                  {iconMap[action.icon]}
                  <span className="truncate">{action.label}</span>
                  {selectedActions.includes(action.id) && <Check className="w-3 h-3 ml-auto shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full gradient-primary text-primary-foreground h-9 text-sm">
            {saving ? 'Saving...' : 'Save Business Settings'}
          </Button>
        </div>
      )}
    </div>
  );
};

export default BusinessSettings;
