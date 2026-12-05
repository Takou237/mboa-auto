import { MessageSquare, Phone } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import { formatFcfa } from '../../lib/format';
import type { Inquiry } from '../../types';

interface MessagesSectionProps {
  inquiries: Inquiry[];
  onInquiryRead?: (id: number) => void;
}

export function MessagesSection({ inquiries, onInquiryRead }: MessagesSectionProps) {
  const { setUnreadMessagesCount } = useApp();
  const [selectedId, setSelectedId] = useState<number | null>(inquiries[0]?.id ?? null);
  const activeInquiry = inquiries.find((i) => i.id === selectedId) || inquiries[0] || null;

  const handleSelectInquiry = async (inq: Inquiry) => {
    setSelectedId(inq.id);
    if (!inq.read_at) {
      onInquiryRead?.(inq.id);
      setUnreadMessagesCount((c) => Math.max(0, c - 1));
      try {
        const res = await apiRequest<{ unread_count: number }>(`/my-inquiries/${inq.id}/read`, {
          method: 'POST',
        });
        setUnreadMessagesCount(res.unread_count);
      } catch {
        // ignore network error; local state already updated
      }
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#2B2D35] bg-[#16171C]">
      <div className="grid min-h-[460px] md:grid-cols-[280px_1fr]">
        {/* Colonne liste des conversations */}
        <div className="border-b border-[#2B2D35] md:border-b-0 md:border-r">
          {inquiries.length === 0 ? (
            <div className="hidden h-full md:block" />
          ) : (
            <div className="divide-y divide-[#2B2D35]">
              {inquiries.map((inq) => {
                const isSelected = activeInquiry?.id === inq.id;
                const isUnread = !inq.read_at;
                return (
                  <button
                    key={inq.id}
                    type="button"
                    onClick={() => void handleSelectInquiry(inq)}
                    className={`w-full px-4 py-3.5 text-left transition ${
                      isSelected ? 'bg-[#23252C]' : 'hover:bg-[#1C1D22]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className={`truncate text-xs ${isUnread ? 'font-extrabold text-white' : 'font-bold text-gray-200'}`}>
                        {inq.sender_name}
                      </p>
                      {isUnread && <span className="h-2 w-2 shrink-0 rounded-full bg-red-600" />}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#FA3C00]">
                      {inq.vehicle?.title || 'Annonce véhicule'}
                    </p>
                    <p className="mt-1 line-clamp-1 text-[11px] text-gray-400">{inq.message}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Colonne détail / état vide */}
        <div className="flex flex-col justify-center p-6 sm:p-10">
          {!activeInquiry ? (
            <div className="mx-auto max-w-sm text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-300">
                <MessageSquare className="h-8 w-8" />
              </div>
              <h2 className="text-base font-extrabold text-white">Ça va devenir passionnant !</h2>
              <p className="mt-2 text-xs leading-relaxed text-gray-400">
                Vous trouverez ici vos messages — échangés avec les acheteurs et les vendeurs.
              </p>
              <Link
                to="/"
                className="mt-4 inline-block text-xs font-medium text-gray-300 underline decoration-gray-500 underline-offset-4 hover:text-white"
              >
                Retour à la page d’accueil
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B2D35] pb-4">
                <div>
                  <h3 className="text-base font-bold text-white">{activeInquiry.sender_name}</h3>
                  <p className="text-xs text-gray-400">
                    À propos de :{' '}
                    {activeInquiry.vehicle ? (
                      <Link to={`/vehicule/${activeInquiry.vehicle.id}`} className="font-semibold text-[#FA3C00] hover:underline">
                        {activeInquiry.vehicle.title} ({formatFcfa(activeInquiry.vehicle.price_fcfa)})
                      </Link>
                    ) : (
                      'Véhicule'
                    )}
                  </p>
                </div>
                <a
                  href={`tel:${activeInquiry.sender_phone}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#23252C] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#2B2D35]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#FA3C00]" />
                  <span>{activeInquiry.sender_phone}</span>
                </a>
              </div>

              <div className="rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-4 text-xs leading-relaxed text-gray-200">
                {activeInquiry.message}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
