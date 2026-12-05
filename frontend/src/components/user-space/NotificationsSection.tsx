import { AlertTriangle, Bell, Check, CheckCheck, FileText, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import type { User, UserNotification } from '../../types';

interface NotificationsSectionProps {
  onNavigateTab: (tab: string) => void;
}

export function NotificationsSection({ onNavigateTab }: NotificationsSectionProps) {
  const { user, setUser, refreshNotifications } = useApp();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingNewsletter, setSavingNewsletter] = useState(false);
  const [showConsent, setShowConsent] = useState(false);

  const newsletterOptIn = Boolean(user?.newsletter_opt_in);

  const toggleNewsletter = async () => {
    if (savingNewsletter) return;
    setSavingNewsletter(true);
    try {
      const res = await apiRequest<{ user: User }>('/auth/communication', {
        method: 'PUT',
        body: JSON.stringify({ newsletter_opt_in: !newsletterOptIn }),
      });
      setUser(res.user);
    } finally {
      setSavingNewsletter(false);
    }
  };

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
    if (type === 'saved_search_match') return 'border-[#FA3C00]/50 bg-[#FA3C00]/15 text-[#FA3C00]';
    return 'border-purple-500/40 bg-purple-500/10 text-purple-300';
  };

  return (
    <div className="space-y-6 rounded-2xl border border-[#2B2D35] bg-[#16171C] p-5 sm:p-7">
      {/* Ma communication par e-mail (style mobile.de) */}
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Ma communication par e-mail</h1>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-gray-300 sm:text-sm">
            Sur cette page, vous pouvez choisir les sujets sur lesquels vous souhaitez recevoir des e-mails de notre part.
            La désinscription est gratuite et possible à tout moment.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="text-lg font-bold text-white">Communication par e-mail</h2>
          <div className="rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-4 sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-sm font-bold text-white">Newsletter</p>
                <p className="max-w-2xl text-xs leading-relaxed text-gray-300">
                  J’accepte le traitement de mes données, tel que décrit dans la{' '}
                  <button
                    type="button"
                    onClick={() => setShowConsent((v) => !v)}
                    className="font-medium text-[#FA3C00] underline underline-offset-2 hover:text-[#ff5c28]"
                  >
                    déclaration de consentement
                  </button>{' '}
                  de MboaAuto.cm, à des fins de publicité personnalisée par e-mail, y compris la mesure d’audience.
                  La révocation est possible à tout moment.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={newsletterOptIn}
                aria-label="Activer la newsletter"
                disabled={savingNewsletter}
                onClick={toggleNewsletter}
                className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-60 ${
                  newsletterOptIn ? 'bg-[#FA3C00]' : 'bg-[#CBD5E1]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    newsletterOptIn ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {showConsent && (
              <div className="mt-3 rounded-lg border border-[#2B2D35] bg-[#121318] p-3 text-xs leading-relaxed text-gray-400">
                MboaAuto.cm utilise votre adresse e-mail uniquement pour vous envoyer des offres automobiles, conseils
                d’entretien et actualités du marché camerounais. Vous pouvez retirer votre consentement à tout moment en
                désactivant ce bouton.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Alertes & Notifications */}
      <div className="space-y-4 border-t border-[#2B2D35] pt-6">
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
            const isSearchMatch = n.type === 'saved_search_match';
            const matchVehicleId = (n.data_json as Record<string, unknown> | null)?.vehicle_id;
            return (
              <div
                key={n.id}
                onClick={() => {
                  if (!n.read_at) void markRead(n.id);
                }}
                className={`rounded-xl border p-4 transition ${
                  n.read_at
                    ? 'border-[#2B2D35] bg-[#1C1D22] opacity-80'
                    : 'cursor-pointer border-[#FA3C00]/50 bg-[#1C1D22] hover:border-[#FA3C00]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 rounded-lg border p-2 ${getBadgeStyle(n.type)}`}>
                      {isExpiry ? (
                        <AlertTriangle className="h-4 w-4" />
                      ) : isSearchMatch ? (
                        <Sparkles className="h-4 w-4" />
                      ) : (
                        <FileText className="h-4 w-4" />
                      )}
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
                    {isSearchMatch && matchVehicleId ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!n.read_at) void markRead(n.id);
                          navigate(`/vehicule/${String(matchVehicleId)}`);
                        }}
                        className="rounded-md bg-[#FA3C00] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#D93400]"
                      >
                        Voir l’annonce
                      </button>
                    ) : null}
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
    </div>
  );
}
