import React from 'react';
import { MessageCircle, Phone, User, Globe, Mail, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface PromotionActionsProps {
  actions: string[];
  whatsapp?: string | null;
  phone?: string | null;
  website?: string | null;
  userId: string;
  compact?: boolean;
}

const actionConfig: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  whatsapp: { label: 'WhatsApp', icon: MessageCircle, color: 'bg-green-600 hover:bg-green-700' },
  call: { label: 'Call', icon: Phone, color: 'bg-blue-600 hover:bg-blue-700' },
  profile: { label: 'Profile', icon: User, color: 'bg-purple-600 hover:bg-purple-700' },
  website: { label: 'Website', icon: Globe, color: 'bg-cyan-600 hover:bg-cyan-700' },
  message: { label: 'Message', icon: Mail, color: 'bg-orange-600 hover:bg-orange-700' },
  book: { label: 'Book', icon: Calendar, color: 'bg-pink-600 hover:bg-pink-700' },
};

const PromotionActions: React.FC<PromotionActionsProps> = ({
  actions,
  whatsapp,
  phone,
  website,
  userId,
  compact,
}) => {
  const navigate = useNavigate();

  if (!actions?.length) return null;

  const handleAction = (actionId: string) => {
    switch (actionId) {
      case 'whatsapp':
        if (whatsapp) {
          const cleanNumber = whatsapp.replace(/[^0-9]/g, '');
          window.open(`https://wa.me/${cleanNumber}`, '_blank');
        }
        break;
      case 'call':
        if (phone) window.open(`tel:${phone}`, '_self');
        break;
      case 'profile':
        navigate(`/user/${userId}`);
        break;
      case 'website':
        if (website) {
          const url = website.startsWith('http') ? website : `https://${website}`;
          window.open(url, '_blank');
        }
        break;
      case 'message':
        navigate(`/user/${userId}`);
        break;
      case 'book':
        if (website) {
          const url = website.startsWith('http') ? website : `https://${website}`;
          window.open(url, '_blank');
        } else {
          navigate(`/user/${userId}`);
        }
        break;
    }
  };

  return (
    <div className={`flex flex-wrap gap-1.5 ${compact ? '' : 'px-3 pb-2'}`}>
      {actions.map(actionId => {
        const config = actionConfig[actionId];
        if (!config) return null;
        const Icon = config.icon;
        return (
          <button
            key={actionId}
            onClick={(e) => { e.stopPropagation(); handleAction(actionId); }}
            className={`${config.color} text-white flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors active:scale-95`}
          >
            <Icon className="w-3 h-3" />
            {config.label}
          </button>
        );
      })}
    </div>
  );
};

export default PromotionActions;
