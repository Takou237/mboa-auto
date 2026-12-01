import { AlertTriangle, Bell, Check, CheckCheck, FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import type { UserNotification } from '../../types';

interface NotificationsSectionProps {
  onNavigateTab: (tab: string) => void;
}

export function NotificationsSection({ onNavigateTab }: NotificationsSectionProps) {
  const { refreshNotifications } = useApp();
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ notifications: UserNotification[] }>('/notifications');
      setNotifications(res.notifications);
      await refreshNotifications();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: number) => {
    await apiRequest(`/notifications/${id}/read`, { method: 'POST' });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n)));
    refreshNotifications();
  };

  const markAllRead = async () => {
    await apiRequest('/notifications/read-all', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() })));
    refreshNotifications();
  };

  const getBadgeStyle = (type: string) => {
    if (type === 'expiry_1_day') return 'border-red-500/40 bg-red-500/10 text-red-400';
    if (type === 'expiry_1_week') return 'border-orange-500/40 bg-orange-500/10 text-orange-400';
    if (type === 'expiry_1_month') return 'border-yellow-500/40 bg-yellow-500/10 text-yellow-300';
    return 'border-purple-500/40 bg-purple-500/10 text-purple-300';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-white">Alertes & Notifications</h2>
          <p className="text-xs text-[#9CA3AF]">
            Rappels automatiques (1 mois, 1 semaine, 1 jour avant échéance) et alertes sur vos devis reçus ou modifiés.
          </p>
        </div>
        {notifications.some((n) => !n.read_at) && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B2D35] bg-[#25262E] px-3 py-2 text-xs font-bold text-white hover:bg-[#2F313B]"
          >
            <CheckCheck className="h-4 w-4 text-emerald-400" />
            Tout marquer comme lu
          </button>
        )}
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-[#9CA3AF]">Chargement des alertes...</p>
      ) : notifications.length === 0 ? (
        <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-8 text-center">
          <Bell className="mx-auto h-8 w-8 text-gray-600" />
          <p className="mt-2 text-sm text-[#9CA3AF]">Aucune notification pour le moment.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const isExpiry = n.type.startsWith('expiry_');
            return (
              <div
                key={n.id}
                className={`rounded-xl border p-4 transition ${
                  n.read_at ? 'border-[#2B2D35] bg-[#1C1D22] opacity-80' : 'border-[#FA3C00]/50 bg-[#1C1D22]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 rounded-lg border p-2 ${getBadgeStyle(n.type)}`}>
                      {isExpiry ? <AlertTriangle className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">{n.title}</h3>
                        {!n.read_at && <span className="h-2 w-2 rounded-full bg-[#FA3C00]" />}
                      </div>
                      <p className="mt-1 text-xs text-gray-300">{n.body}</p>
                      <p className="mt-1 text-[11px] text-[#9CA3AF]">{new Date(n.created_at).toLocaleString('fr-FR')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {n.type.startsWith('quote_') && (
                      <button
                        type="button"
                        onClick={() => onNavigateTab('quotes')}
                        className="rounded-md bg-[#25262E] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2F313B]"
                      >
                        Voir les devis
                      </button>
                    )}
                    {isExpiry && (
                      <button
                        type="button"
                        onClick={() => onNavigateTab('park')}
                        className="rounded-md bg-[#25262E] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2F313B]"
                      >
                        Mon Parc
                      </button>
                    )}
                    {!n.read_at && (
                      <button
                        type="button"
                        onClick={() => markRead(n.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#2B2D35] px-2.5 py-1 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/10"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Lu
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
