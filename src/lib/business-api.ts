import { supabase } from '@/integrations/supabase/client';

export interface BusinessProfile {
  id: string;
  user_id: string;
  is_business: boolean;
  whatsapp_number: string | null;
  phone_number: string | null;
  website_url: string | null;
  business_name: string | null;
  business_category: string | null;
  default_actions: string[];
}

export const ACTION_OPTIONS = [
  { id: 'whatsapp', label: 'Chat on WhatsApp', icon: 'MessageCircle', color: 'bg-green-600' },
  { id: 'call', label: 'Call Now', icon: 'Phone', color: 'bg-blue-600' },
  { id: 'profile', label: 'Visit Profile', icon: 'User', color: 'bg-purple-600' },
  { id: 'website', label: 'Visit Website', icon: 'Globe', color: 'bg-cyan-600' },
  { id: 'message', label: 'Send Message', icon: 'Mail', color: 'bg-orange-600' },
  { id: 'book', label: 'Book Service', icon: 'Calendar', color: 'bg-pink-600' },
] as const;

export const getBusinessProfile = async (userId: string): Promise<BusinessProfile | null> => {
  const { data } = await supabase
    .from('business_profiles' as any)
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (!data) return null;
  return data as unknown as BusinessProfile;
};

export const upsertBusinessProfile = async (
  userId: string,
  profile: Partial<Omit<BusinessProfile, 'id' | 'user_id'>>
) => {
  const { data: existing } = await supabase
    .from('business_profiles' as any)
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from('business_profiles' as any)
      .update({ ...profile, updated_at: new Date().toISOString() })
      .eq('user_id', userId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('business_profiles' as any)
      .insert({ user_id: userId, ...profile });
    if (error) throw error;
  }
};
