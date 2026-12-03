import { Calendar, Check, Info, Tag, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../lib/api';
import { formatFcfa } from '../../lib/format';

export interface DirectSaleAppointment {
  id: number;
  specialty: string;
  preferred_date: string;
  message: string | null;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  garage?: {
    id: number;
    name: string;
    company_name: string | null;
    city: string;
    garage_address: string | null;
  };
}

interface DirectSalesSectionProps {
  appointments: DirectSaleAppointment[];
  onCancelled: (id: number) => void;
}

function parseAppointmentDetails(appt: DirectSaleAppointment) {
  const vehiclePart = appt.specialty.replace(/^Vente directe\s*—\s*/i, '').trim();
  const msg = appt.message || '';
  const timeMatch = msg.match(/Créneau souhaité:\s*([0-9]{1,2}[:h][0-9]{2})/i);
  const priceMatch = msg.match(/Prix estimé:\s*([0-9]+)/i);
  const dateObj = new Date(appt.preferred_date);
  const formattedDate = Number.isNaN(dateObj.getTime())
    ? appt.preferred_date
    : dateObj.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

  return {
    vehicleLabel: vehiclePart || 'Véhicule',
    time: timeMatch?.[1] || '09h30',
    estimatedPrice: priceMatch ? Number(priceMatch[1]) : null,
    formattedDate,
  };
}

export function DirectSalesSection({ appointments, onCancelled }: DirectSalesSectionProps) {
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const activeDirectAppointments = appointments.filter(
    (a) => a.status !== 'cancelled' && a.specialty.toLowerCase().startsWith('vente directe')
  );

  const handleCancel = async (id: number) => {
    setCancellingId(id);
    try {
      await apiRequest(`/appointments/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      });
      onCancelled(id);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6 rounded-2xl border border-[#2B2D35] bg-[#16171C] p-5 sm:p-8">
      <div>
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Ventes directes</h1>
        <p className="mt-1.5 text-xs text-gray-300">Vendez votre voiture en 24 heures</p>
      </div>

      {/* Mes rendez-vous */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-extrabold text-white">Mes rendez-vous</h2>
          <p className="mt-1 text-xs text-gray-300">
            Vous trouverez ici un aperçu de vos rendez-vous chez le concessionnaire.
          </p>
        </div>

        {activeDirectAppointments.length === 0 ? (
          <div className="rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-5 text-xs text-gray-400">
            Aucun rendez-vous de vente directe programmé pour le moment.
          </div>
        ) : (
          <div className="space-y-3">
            {activeDirectAppointments.map((appt) => {
              const details = parseAppointmentDetails(appt);
              const garageName = appt.garage?.company_name || appt.garage?.name || 'Point de vente agréé';
              const garageAddress = [appt.garage?.garage_address, appt.garage?.city]
                .filter(Boolean)
                .join(' , ');

              return (
                <div
                  key={appt.id}
                  className="overflow-hidden rounded-xl border border-[#2B2D35] bg-[#16171C]"
                >
                  <div className="flex items-center gap-2 border-b border-[#2B2D35] px-5 py-3 text-xs font-semibold text-gray-200">
                    <Calendar className="h-4 w-4 text-gray-300" />
                    <span>
                      {details.formattedDate} • {details.time}
                    </span>
                  </div>

                  <div className="space-y-4 p-5">
                    <div>
                      <p className="text-sm font-extrabold text-white">{garageName},</p>
                      <p className="mt-0.5 text-xs text-gray-300">
                        {garageAddress || 'Cameroun'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p className="text-sm font-extrabold text-white">
                          {details.vehicleLabel}
                        </p>
                      </div>

                      <div className="text-right">
                        {details.estimatedPrice ? (
                          <p className="text-base font-black text-white">
                            {formatFcfa(details.estimatedPrice)}
                          </p>
                        ) : null}
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-gray-400">
                          <span>Prix d’achat possible</span>
                          <Info className="h-3.5 w-3.5" />
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        disabled={cancellingId === appt.id}
                        onClick={() => handleCancel(appt.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#D93400] disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>{cancellingId === appt.id ? 'Annulation...' : 'Annuler'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Encart Vente directe à un point de vente */}
      <section className="overflow-hidden rounded-xl border border-[#2B2D35] bg-[#1B1C22]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2B2D35] px-5 py-4">
          <div className="flex items-center gap-2.5 text-sm font-extrabold text-white">
            <Tag className="h-4 w-4 text-blue-300" />
            <span>Vente directe à un point de vente</span>
          </div>
          <Link
            to="/vendre?intent=c2b"
            className="rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#6D28D9]"
          >
            Pour la vente directe
          </Link>
        </div>

        <div className="space-y-1.5 px-5 py-4 text-xs">
          <p className="font-extrabold text-white">Vendre avec succès en moins de 24 heures</p>
          <p className="flex items-center gap-2 text-gray-300">
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            <span>Vendez rapidement, facilement et sans risque à des acheteurs vérifiés.</span>
          </p>
        </div>
      </section>
    </div>
  );
}
