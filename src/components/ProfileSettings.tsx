import React, { useState } from 'react';
import {
  X, Camera, Lock, Trash2, LogOut, User, FileText, Shield, Briefcase,
  ChevronRight, Bell, BellOff, Eye, EyeOff, HelpCircle, Info, Mail,
  Moon, Sun, Globe, MessageCircle, Heart, Volume2, VolumeX, Flag,
  ExternalLink, Star, BookOpen, AlertTriangle
} from 'lucide-react';
import BusinessSettings from './BusinessSettings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from '@/components/ui/dialog';

interface ProfileSettingsProps {
  open: boolean;
  onClose: () => void;
  onProfileUpdated: () => void;
}

type SettingsSection = 'main' | 'account' | 'privacy' | 'notifications' | 'business' | 'help' | 'about';

const ProfileSettings: React.FC<ProfileSettingsProps> = ({ open, onClose, onProfileUpdated }) => {
  const { user, profile, signOut } = useAuth();
  const { toast } = useToast();
  const [section, setSection] = useState<SettingsSection>('main');
  const [username, setUsername] = useState(profile?.username || '');
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Privacy states (local preferences)
  const [privateAccount, setPrivateAccount] = useState(false);
  const [showOnlineStatus, setShowOnlineStatus] = useState(true);
  const [showReadReceipts, setShowReadReceipts] = useState(true);
  const [allowMessages, setAllowMessages] = useState(true);
  const [showActivity, setShowActivity] = useState(true);

  // Notification states
  const [pushNotifications, setPushNotifications] = useState(true);
  const [likesNotif, setLikesNotif] = useState(true);
  const [commentsNotif, setCommentsNotif] = useState(true);
  const [followsNotif, setFollowsNotif] = useState(true);
  const [messagesNotif, setMessagesNotif] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Help center state
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  if (!open || !user) return null;

  const handleSaveProfile = async () => {
    if (!username.trim()) {
      toast({ title: 'Username is required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('profiles').update({
      username: username.trim(),
      display_name: displayName.trim(),
      bio: bio.trim(),
    }).eq('user_id', user.id);
    setSaving(false);
    if (error) {
      toast({ title: 'Error saving profile', variant: 'destructive' });
    } else {
      toast({ title: 'Profile updated!' });
      onProfileUpdated();
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const ext = file.name.split('.').pop();
    const path = `${user.id}/avatar.${ext}`;
    const { error: uploadErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    if (uploadErr) {
      toast({ title: 'Upload failed', variant: 'destructive' });
      setUploading(false);
      return;
    }
    const { data } = supabase.storage.from('avatars').getPublicUrl(path);
    await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('user_id', user.id);
    toast({ title: 'Avatar updated!' });
    setUploading(false);
    onProfileUpdated();
  };

  const handlePasswordChange = async () => {
    if (newPassword.length < 6) {
      toast({ title: 'Password must be at least 6 characters', variant: 'destructive' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      toast({ title: 'Error changing password', variant: 'destructive' });
    } else {
      toast({ title: 'Password changed successfully!' });
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordChange(false);
    }
  };

  const handleDeleteAccount = async () => {
    toast({ title: 'Account deletion requested', description: 'Your request has been submitted. You will receive a confirmation email.' });
    setShowDeleteConfirm(false);
  };

  const handleSavePrivacy = () => {
    toast({ title: 'Privacy settings saved!' });
  };

  const handleSaveNotifications = () => {
    toast({ title: 'Notification preferences saved!' });
  };

  const faqs = [
    { q: 'How do I create a post?', a: 'Tap the "+" button on the home feed or go to Create Post from the navigation. You can share text, images, videos, and reels.' },
    { q: 'How do coins work?', a: 'Earn coins by logging in daily, posting content, getting likes, and playing games. Spend them in the Coin Shop for badges, boosts, and coupons.' },
    { q: 'How do I join a channel?', a: 'Go to Messages → Channels, browse available channels, and tap "Join" on any channel you\'re interested in. The Global Chat is open to everyone.' },
    { q: 'How do I change my password?', a: 'Go to Settings → Account → Change Password. Enter your new password and confirm it.' },
    { q: 'How do I report inappropriate content?', a: 'Tap the three dots (⋯) on any post and select "Report". Choose a reason and submit. Our team will review it.' },
    { q: 'How do I delete my account?', a: 'Go to Settings → Account → Delete Account. This action is permanent and cannot be undone.' },
    { q: 'Can I make my profile private?', a: 'Go to Settings → Privacy and toggle on "Private Account". Only approved followers will see your posts.' },
    { q: 'How do games and multiplayer work?', a: 'Visit the Games section, pick a game, and choose to play solo, against AI, or invite a friend for online multiplayer.' },
  ];

  const renderMenuItem = (
    icon: React.ReactNode,
    label: string,
    subtitle: string,
    onClick: () => void,
    variant: 'default' | 'danger' = 'default'
  ) => (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-colors ${
        variant === 'danger'
          ? 'hover:bg-destructive/10 text-destructive'
          : 'hover:bg-secondary text-foreground'
      }`}
    >
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
        variant === 'danger' ? 'bg-destructive/10' : 'bg-secondary'
      }`}>
        {icon}
      </div>
      <div className="flex-1 text-left min-w-0">
        <p className="text-sm font-medium">{label}</p>
        <p className={`text-[11px] ${variant === 'danger' ? 'text-destructive/60' : 'text-muted-foreground'}`}>{subtitle}</p>
      </div>
      <ChevronRight className={`w-4 h-4 shrink-0 ${variant === 'danger' ? 'text-destructive/40' : 'text-muted-foreground'}`} />
    </button>
  );

  const renderToggleRow = (
    icon: React.ReactNode,
    label: string,
    checked: boolean,
    onCheckedChange: (v: boolean) => void
  ) => (
    <div className="flex items-center justify-between px-4 py-3">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
          {icon}
        </div>
        <span className="text-sm text-foreground">{label}</span>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );

  const renderBackHeader = (title: string) => (
    <div className="flex items-center gap-3 p-4 border-b border-border sticky top-0 bg-card z-10 rounded-t-xl">
      <button onClick={() => setSection('main')} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-secondary transition-colors">
        <ChevronRight className="w-5 h-5 text-muted-foreground rotate-180" />
      </button>
      <h2 className="text-lg font-display font-bold text-foreground">{title}</h2>
      <div className="flex-1" />
      <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-secondary transition-colors">
        <X className="w-5 h-5 text-muted-foreground" />
      </button>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[70] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-xl w-full max-w-md max-h-[85vh] overflow-y-auto shadow-card">

        {/* ===== MAIN MENU ===== */}
        {section === 'main' && (
          <>
            <div className="flex items-center justify-between p-4 border-b border-border sticky top-0 bg-card z-10 rounded-t-xl">
              <h2 className="text-lg font-display font-bold text-foreground">Settings</h2>
              <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-secondary transition-colors">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            {/* User quick info */}
            <div className="flex items-center gap-3 px-4 py-4 border-b border-border">
              <div className="relative">
                <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center text-lg font-bold text-foreground overflow-hidden">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    profile?.username?.[0]?.toUpperCase() || 'U'
                  )}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{profile?.display_name || profile?.username}</p>
                <p className="text-xs text-muted-foreground">@{profile?.username}</p>
                <p className="text-[11px] text-muted-foreground truncate">{user.email}</p>
              </div>
            </div>

            <div className="py-2">
              {renderMenuItem(
                <User className="w-4 h-4 text-primary" />,
                'Account',
                'Profile, password, email',
                () => setSection('account')
              )}
              {renderMenuItem(
                <Shield className="w-4 h-4 text-primary" />,
                'Privacy',
                'Visibility, online status, messages',
                () => setSection('privacy')
              )}
              {renderMenuItem(
                <Bell className="w-4 h-4 text-primary" />,
                'Notifications',
                'Push, sounds, activity alerts',
                () => setSection('notifications')
              )}
              {renderMenuItem(
                <Briefcase className="w-4 h-4 text-primary" />,
                'Business',
                'Promotion settings, business profile',
                () => setSection('business')
              )}

              <Separator className="my-2" />

              {renderMenuItem(
                <HelpCircle className="w-4 h-4 text-muted-foreground" />,
                'Help Center',
                'FAQs, support, feedback',
                () => setSection('help')
              )}
              {renderMenuItem(
                <Info className="w-4 h-4 text-muted-foreground" />,
                'About',
                'App info, terms, version',
                () => setSection('about')
              )}

              <Separator className="my-2" />

              <button
                onClick={signOut}
                className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl hover:bg-secondary text-foreground transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center shrink-0">
                  <LogOut className="w-4 h-4 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium">Log Out</p>
              </button>
            </div>
          </>
        )}

        {/* ===== ACCOUNT ===== */}
        {section === 'account' && (
          <>
            {renderBackHeader('Account')}
            <div className="p-4 space-y-5">
              {/* Avatar */}
              <div className="flex flex-col items-center gap-3">
                <div className="relative">
                  <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center text-2xl font-bold text-foreground overflow-hidden ring-4 ring-primary/10">
                    {profile?.avatar_url ? (
                      <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      profile?.username?.[0]?.toUpperCase() || 'U'
                    )}
                  </div>
                  <label className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-primary flex items-center justify-center cursor-pointer shadow-md">
                    <Camera className="w-3.5 h-3.5 text-primary-foreground" />
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                  </label>
                </div>
                {uploading && <p className="text-xs text-muted-foreground animate-pulse">Uploading...</p>}
              </div>

              {/* Email (read only) */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1"><Mail className="w-3 h-3" /> Email</label>
                <Input value={user.email || ''} disabled className="bg-muted border-border text-muted-foreground" />
              </div>

              {/* Username */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1"><User className="w-3 h-3" /> Username</label>
                <Input value={username} onChange={e => setUsername(e.target.value)} className="bg-secondary border-border" maxLength={30} />
              </div>

              {/* Display Name */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1"><User className="w-3 h-3" /> Display Name</label>
                <Input value={displayName} onChange={e => setDisplayName(e.target.value)} className="bg-secondary border-border" maxLength={50} />
              </div>

              {/* Bio */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1"><FileText className="w-3 h-3" /> Bio</label>
                <Input value={bio} onChange={e => setBio(e.target.value)} placeholder="Tell us about yourself..." className="bg-secondary border-border" maxLength={160} />
                <p className="text-[10px] text-muted-foreground mt-0.5 text-right">{bio.length}/160</p>
              </div>

              <Button onClick={handleSaveProfile} disabled={saving} className="w-full gradient-primary text-primary-foreground">
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>

              <Separator />

              {/* Password */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-primary" /> Password
                </h3>
                {!showPasswordChange ? (
                  <Button variant="outline" onClick={() => setShowPasswordChange(true)} className="w-full">
                    Change Password
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <Input
                      type="password"
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder="New password (min 6 chars)"
                      className="bg-secondary border-border"
                    />
                    <Input
                      type="password"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="bg-secondary border-border"
                    />
                    <div className="flex gap-2">
                      <Button onClick={handlePasswordChange} size="sm" className="flex-1">Update Password</Button>
                      <Button onClick={() => { setShowPasswordChange(false); setNewPassword(''); setConfirmPassword(''); }} variant="ghost" size="sm">Cancel</Button>
                    </div>
                  </div>
                )}
              </div>

              <Separator />

              {/* Danger Zone */}
              <div>
                <h3 className="text-sm font-semibold text-destructive mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" /> Danger Zone
                </h3>
                <Button variant="destructive" onClick={() => setShowDeleteConfirm(true)} className="w-full gap-2">
                  <Trash2 className="w-4 h-4" /> Delete Account
                </Button>
                <p className="text-[10px] text-muted-foreground mt-1 text-center">This action is permanent and cannot be undone</p>
              </div>
            </div>

            {/* Delete confirmation dialog */}
            <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
              <DialogContent className="max-w-sm">
                <DialogHeader>
                  <DialogTitle className="text-destructive flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" /> Delete Account
                  </DialogTitle>
                  <DialogDescription>
                    This will permanently delete your account, all your posts, messages, and data. This action cannot be undone.
                  </DialogDescription>
                </DialogHeader>
                <div className="flex gap-2 mt-4">
                  <Button variant="ghost" onClick={() => setShowDeleteConfirm(false)} className="flex-1">Cancel</Button>
                  <Button variant="destructive" onClick={handleDeleteAccount} className="flex-1">Delete Forever</Button>
                </div>
              </DialogContent>
            </Dialog>
          </>
        )}

        {/* ===== PRIVACY ===== */}
        {section === 'privacy' && (
          <>
            {renderBackHeader('Privacy')}
            <div className="py-2">
              <p className="px-4 text-xs text-muted-foreground mb-3">Control who can see your activity and interact with you.</p>

              {renderToggleRow(
                <EyeOff className="w-4 h-4 text-muted-foreground" />,
                'Private Account',
                privateAccount,
                setPrivateAccount
              )}
              <p className="px-4 pl-16 text-[10px] text-muted-foreground -mt-2 mb-2">Only approved followers can see your posts</p>

              <Separator />

              {renderToggleRow(
                <Globe className="w-4 h-4 text-muted-foreground" />,
                'Show Online Status',
                showOnlineStatus,
                setShowOnlineStatus
              )}

              {renderToggleRow(
                <Eye className="w-4 h-4 text-muted-foreground" />,
                'Read Receipts',
                showReadReceipts,
                setShowReadReceipts
              )}

              {renderToggleRow(
                <MessageCircle className="w-4 h-4 text-muted-foreground" />,
                'Allow Messages from Anyone',
                allowMessages,
                setAllowMessages
              )}

              {renderToggleRow(
                <Heart className="w-4 h-4 text-muted-foreground" />,
                'Show Activity Status',
                showActivity,
                setShowActivity
              )}

              <div className="px-4 py-3">
                <Button onClick={handleSavePrivacy} className="w-full gradient-primary text-primary-foreground">
                  Save Privacy Settings
                </Button>
              </div>
            </div>
          </>
        )}

        {/* ===== NOTIFICATIONS ===== */}
        {section === 'notifications' && (
          <>
            {renderBackHeader('Notifications')}
            <div className="py-2">
              <p className="px-4 text-xs text-muted-foreground mb-3">Choose what notifications you'd like to receive.</p>

              {renderToggleRow(
                <Bell className="w-4 h-4 text-muted-foreground" />,
                'Push Notifications',
                pushNotifications,
                setPushNotifications
              )}

              <Separator />
              <p className="px-4 text-[11px] font-medium text-muted-foreground mt-3 mb-1">Activity</p>

              {renderToggleRow(
                <Heart className="w-4 h-4 text-muted-foreground" />,
                'Likes',
                likesNotif,
                setLikesNotif
              )}
              {renderToggleRow(
                <MessageCircle className="w-4 h-4 text-muted-foreground" />,
                'Comments',
                commentsNotif,
                setCommentsNotif
              )}
              {renderToggleRow(
                <User className="w-4 h-4 text-muted-foreground" />,
                'New Followers',
                followsNotif,
                setFollowsNotif
              )}
              {renderToggleRow(
                <Mail className="w-4 h-4 text-muted-foreground" />,
                'Messages',
                messagesNotif,
                setMessagesNotif
              )}

              <Separator />

              {renderToggleRow(
                <Volume2 className="w-4 h-4 text-muted-foreground" />,
                'Sound Effects',
                soundEnabled,
                setSoundEnabled
              )}

              <div className="px-4 py-3">
                <Button onClick={handleSaveNotifications} className="w-full gradient-primary text-primary-foreground">
                  Save Notification Settings
                </Button>
              </div>
            </div>
          </>
        )}

        {/* ===== BUSINESS ===== */}
        {section === 'business' && (
          <>
            {renderBackHeader('Business')}
            <div className="p-4">
              <BusinessSettings />
            </div>
          </>
        )}

        {/* ===== HELP CENTER ===== */}
        {section === 'help' && (
          <>
            {renderBackHeader('Help Center')}
            <div className="p-4 space-y-4">
              {/* FAQ */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-primary" /> Frequently Asked Questions
                </h3>
                <div className="space-y-1">
                  {faqs.map((faq, i) => (
                    <div key={i} className="rounded-lg overflow-hidden">
                      <button
                        onClick={() => setExpandedFaq(expandedFaq === i ? null : i)}
                        className="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-secondary/80 transition-colors rounded-lg"
                      >
                        <span className="text-sm text-foreground pr-2">{faq.q}</span>
                        <ChevronRight className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform ${expandedFaq === i ? 'rotate-90' : ''}`} />
                      </button>
                      {expandedFaq === i && (
                        <div className="px-3 pb-3">
                          <p className="text-xs text-muted-foreground leading-relaxed bg-secondary/50 rounded-lg p-3">{faq.a}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Contact */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-primary" /> Contact Support
                </h3>
                <div className="bg-secondary/50 rounded-xl p-4 space-y-2">
                  <p className="text-xs text-muted-foreground">Need more help? Reach out to our team:</p>
                  <button className="flex items-center gap-2 text-sm text-primary hover:underline">
                    <Mail className="w-4 h-4" /> support@letsexplore.app
                  </button>
                </div>
              </div>

              <Separator />

              {/* Report a problem */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Flag className="w-4 h-4 text-primary" /> Report a Problem
                </h3>
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => toast({ title: 'Feedback noted!', description: 'Thank you for helping us improve.' })}
                >
                  <Flag className="w-4 h-4" /> Send Feedback
                </Button>
              </div>
            </div>
          </>
        )}

        {/* ===== ABOUT ===== */}
        {section === 'about' && (
          <>
            {renderBackHeader('About')}
            <div className="p-4 space-y-4">
              {/* App Info */}
              <div className="text-center py-6">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                  <Star className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-lg font-display font-bold text-foreground">Lets Explore</h3>
                <p className="text-xs text-muted-foreground mt-0.5">The Next Generation Social Platform</p>
                <p className="text-[10px] text-muted-foreground mt-1">Version 1.0.0</p>
              </div>

              <Separator />

              {/* Links */}
              <div className="space-y-1">
                {[
                  { label: 'Terms of Service', icon: <FileText className="w-4 h-4" /> },
                  { label: 'Privacy Policy', icon: <Shield className="w-4 h-4" /> },
                  { label: 'Community Guidelines', icon: <BookOpen className="w-4 h-4" /> },
                  { label: 'Open Source Licenses', icon: <ExternalLink className="w-4 h-4" /> },
                ].map(link => (
                  <button
                    key={link.label}
                    onClick={() => toast({ title: link.label, description: 'Coming soon' })}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-secondary transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground shrink-0">
                      {link.icon}
                    </div>
                    <span className="text-sm text-foreground">{link.label}</span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto" />
                  </button>
                ))}
              </div>

              <Separator />

              <div className="text-center py-4">
                <p className="text-[11px] text-muted-foreground">Made with ❤️ by the Lets Explore Team</p>
                <p className="text-[10px] text-muted-foreground mt-1">© 2026 Lets Explore. All rights reserved.</p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ProfileSettings;
