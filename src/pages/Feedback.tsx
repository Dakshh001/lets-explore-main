import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Send, Mail, MessageSquare, Bug, Lightbulb, CheckCircle2, Loader2, Clock } from 'lucide-react';
import { toast } from 'sonner';

const SUPPORT_EMAIL = 'suppost.letsexplore.app@gmail.com';

const FEEDBACK_TYPES = [
  { value: 'feedback', label: 'General Feedback', icon: MessageSquare, color: 'text-primary' },
  { value: 'bug', label: 'Report a Bug', icon: Bug, color: 'text-destructive' },
  { value: 'suggestion', label: 'Feature Suggestion', icon: Lightbulb, color: 'text-yellow-500' },
  { value: 'help', label: 'Need Help', icon: Mail, color: 'text-blue-400' },
];

interface FeedbackItem {
  id: string;
  type: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

const Feedback = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [type, setType] = useState('feedback');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [myFeedback, setMyFeedback] = useState<FeedbackItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    if (!user) return;
    loadFeedback();
  }, [user]);

  const loadFeedback = async () => {
    if (!user) return;
    setLoadingHistory(true);
    const { data } = await supabase
      .from('feedback')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);
    setMyFeedback((data as FeedbackItem[]) || []);
    setLoadingHistory(false);
  };

  const handleSubmit = async () => {
    if (!user || !subject.trim() || !message.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from('feedback').insert({
        user_id: user.id,
        type,
        subject: subject.trim(),
        message: message.trim(),
        email: user.email,
      });

      if (error) throw error;

      // Also open mailto for direct email
      const mailtoSubject = encodeURIComponent(`[${type.toUpperCase()}] ${subject.trim()}`);
      const mailtoBody = encodeURIComponent(
        `Type: ${type}\nSubject: ${subject.trim()}\n\n${message.trim()}\n\n---\nSent from Lets Explore App\nUser: ${user.email}`
      );
      window.open(`mailto:${SUPPORT_EMAIL}?subject=${mailtoSubject}&body=${mailtoBody}`, '_blank');

      setSubmitted(true);
      setSubject('');
      setMessage('');
      toast.success('Feedback sent successfully!');
      loadFeedback();

      setTimeout(() => setSubmitted(false), 3000);
    } catch (e) {
      console.error(e);
      toast.error('Failed to send feedback');
    }
    setSubmitting(false);
  };

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-500/20 text-yellow-500',
      reviewed: 'bg-blue-500/20 text-blue-500',
      resolved: 'bg-green-500/20 text-green-500',
    };
    return colors[status] || colors.pending;
  };

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-xl font-display font-bold">Help & Feedback</h1>
            <p className="text-xs text-muted-foreground">Report issues, suggest features, or get help</p>
          </div>
        </div>

        {/* Support email info */}
        <div className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5 text-primary-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">Lets Explore Support</p>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-xs text-primary hover:underline break-all">{SUPPORT_EMAIL}</a>
          </div>
        </div>

        {submitted ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center space-y-3 animate-scale-in">
            <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto" />
            <h2 className="font-display font-bold text-lg">Thank You!</h2>
            <p className="text-sm text-muted-foreground">Your feedback has been submitted. We'll get back to you soon.</p>
            <Button variant="outline" size="sm" onClick={() => setSubmitted(false)}>Send Another</Button>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            {/* Type selector */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-2 block">What's this about?</label>
              <div className="grid grid-cols-2 gap-2">
                {FEEDBACK_TYPES.map(ft => {
                  const Icon = ft.icon;
                  return (
                    <button
                      key={ft.value}
                      onClick={() => setType(ft.value)}
                      className={`flex items-center gap-2 p-3 rounded-lg border text-left transition-all text-sm ${
                        type === ft.value
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border bg-secondary/50 text-muted-foreground hover:bg-secondary'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${ft.color}`} />
                      <span className="font-medium text-xs">{ft.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subject */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Subject</label>
              <Input
                value={subject}
                onChange={e => setSubject(e.target.value)}
                placeholder="Brief description of your issue..."
                maxLength={200}
              />
            </div>

            {/* Message */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Message</label>
              <Textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="Describe your feedback, issue, or suggestion in detail..."
                rows={5}
                maxLength={2000}
                className="resize-none"
              />
              <p className="text-[10px] text-muted-foreground mt-1 text-right">{message.length}/2000</p>
            </div>

            {/* Submit */}
            <Button
              onClick={handleSubmit}
              disabled={submitting || !subject.trim() || !message.trim()}
              className="w-full gradient-primary text-primary-foreground"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Send className="w-4 h-4 mr-2" />
              )}
              Send Feedback
            </Button>

            <p className="text-[10px] text-muted-foreground text-center">
              Your feedback will be saved and sent to our support email
            </p>
          </div>
        )}

        {/* Previous feedback */}
        {myFeedback.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-display font-bold text-sm flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" /> Your Previous Feedback
            </h3>
            <div className="space-y-2">
              {myFeedback.map(fb => (
                <div key={fb.id} className="rounded-lg border border-border bg-card p-3">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium capitalize">{fb.type}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${statusBadge(fb.status)}`}>
                        {fb.status}
                      </span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(fb.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-medium">{fb.subject}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{fb.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {loadingHistory && (
          <div className="flex justify-center py-4">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default Feedback;
