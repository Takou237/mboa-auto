import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Car,
  CheckCircle2,
  ClipboardList,
  FileText,
  MapPin,
  Mic,
  QrCode,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../lib/api';
import { formatFcfa, formatKm } from '../lib/format';
import { getExpiryBadge, getWorkCategoryLabel } from '../lib/userSpace';
import type { Quote, QuoteItem, VehicleConstat, WorkOrder } from '../types';

interface PublicParkVehicle {
  id: number;
  vehicle_code: string;
  brand_name: string;
  model_name: string;
  plate_number: string | null;
  year: number | null;
  mileage_km: number;
  fuel_type: string;
  transmission: string;
  color: string | null;
  photo_path: string | null;
  insurance_expires_at: string | null;
  technical_visit_expires_at: string | null;
  vignette_expires_at: string | null;
  next_oil_change_date: string | null;
  next_oil_change_km: number | null;
  owner: {
    name: string;
    city: string | null;
    account_type: string;
    is_verified: boolean;
  } | null;
}

interface PublicHistoryPayload {
  vehicle: PublicParkVehicle;
  validated_quotes: Quote[];
  work_orders: WorkOrder[];
  replaced_parts: QuoteItem[];
  constats: VehicleConstat[];
  summary: {
    interventions_count: number;
    replaced_parts_count: number;
    constats_count: number;
  };
}

export function ParkVehiclePublicPage() {
  const { vehicleCode } = useParams<{ vehicleCode: string }>();
  const [data, setData] = useState<PublicHistoryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'interventions' | 'parts' | 'constats'>('interventions');

  useEffect(() => {
    if (!vehicleCode) return;
    setLoading(true);
    setError('');
    apiRequest<PublicHistoryPayload>(`/park/public/${encodeURIComponent(vehicleCode)}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Fiche véhicule introuvable.'))
      .finally(() => setLoading(false));
  }, [vehicleCode]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-[#9CA3AF]">
        Chargement du carnet d’entretien...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-8">
          <QrCode className="mx-auto h-10 w-10 text-gray-500" />
          <h1 className="mt-3 text-lg font-bold text-white">Véhicule introuvable</h1>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            {error || 'Ce QR Code ne correspond à aucun véhicule enregistré sur MboaAuto.'}
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour à l’accueil
          </Link>
        </div>
      </div>
    );
  }

  const { vehicle: v, validated_quotes, work_orders, replaced_parts, constats, summary } = data;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9CA3AF] hover:text-white">
          <ArrowLeft className="h-4 w-4" />
          MboaAuto.cm
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Carnet numérique vérifié • {v.vehicle_code}
        </span>
      </div>

      {/* Fiche principale véhicule */}
      <div className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#131418] sm:w-40">
            {v.photo_path ? (
              <img src={v.photo_path} alt={`${v.brand_name} ${v.model_name}`} className="h-full w-full object-cover" />
            ) : (
              <Car className="h-12 w-12 text-gray-600" />
            )}
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white">
                {v.brand_name} {v.model_name} {v.year ? `(${v.year})` : ''}
              </h1>
              <span className="rounded bg-[#25262E] px-2.5 py-0.5 text-xs font-bold text-purple-300">
                {v.vehicle_code}
              </span>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#9CA3AF]">
              <span>
                Immatriculation : <strong className="text-white">{v.plate_number || 'Non renseignée'}</strong>
              </span>
              <span>• {formatKm(v.mileage_km)}</span>
              <span>• {v.fuel_type}</span>
              <span>• {v.transmission}</span>
              {v.color && <span>• {v.color}</span>}
            </div>

            {v.owner && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-gray-300">
                <span className="font-semibold text-white">{v.owner.name}</span>
                {v.owner.is_verified && (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    <BadgeCheck className="h-3 w-3" /> Vérifié
                  </span>
                )}
                {v.owner.city && (
                  <span className="inline-flex items-center gap-1 text-[#9CA3AF]">
                    <MapPin className="h-3 w-3 text-[#FA3C00]" /> {v.owner.city}
                  </span>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2 text-[11px]">
              {v.insurance_expires_at && (
                <span className={`rounded px-2 py-0.5 font-semibold ${getExpiryBadge(v.insurance_expires_at)?.cls}`}>
                  Assurance : {getExpiryBadge(v.insurance_expires_at)?.label}
                </span>
              )}
              {v.technical_visit_expires_at && (
                <span className={`rounded px-2 py-0.5 font-semibold ${getExpiryBadge(v.technical_visit_expires_at)?.cls}`}>
                  Visite technique : {getExpiryBadge(v.technical_visit_expires_at)?.label}
                </span>
              )}
              {v.vignette_expires_at && (
                <span className={`rounded px-2 py-0.5 font-semibold ${getExpiryBadge(v.vignette_expires_at)?.cls}`}>
                  Vignette : {getExpiryBadge(v.vignette_expires_at)?.label}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Compteurs */}
        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[#2B2D35] pt-4">
          <div className="rounded-xl bg-[#131418] p-3 text-center">
            <p className="text-xl font-extrabold text-white">{summary.interventions_count}</p>
            <p className="text-[11px] text-[#9CA3AF]">Interventions / Travaux</p>
          </div>
          <div className="rounded-xl bg-[#131418] p-3 text-center">
            <p className="text-xl font-extrabold text-[#FA3C00]">{summary.replaced_parts_count}</p>
            <p className="text-[11px] text-[#9CA3AF]">Pièces remplacées</p>
          </div>
          <div className="rounded-xl bg-[#131418] p-3 text-center">
            <p className="text-xl font-extrabold text-purple-300">{summary.constats_count}</p>
            <p className="text-[11px] text-[#9CA3AF]">Constats mécaniques</p>
          </div>
        </div>
      </div>

      {/* Onglets d'historique */}
      <div className="flex flex-wrap gap-2 border-b border-[#2B2D35] pb-3">
        {[
          { id: 'interventions' as const, label: `Interventions & Travaux (${summary.interventions_count})`, icon: Wrench },
          { id: 'parts' as const, label: `Pièces changées (${summary.replaced_parts_count})`, icon: ClipboardList },
          { id: 'constats' as const, label: `Constats (${summary.constats_count})`, icon: Mic },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-[#FA3C00] text-white'
                  : 'border border-[#2B2D35] bg-[#1C1D22] text-gray-300 hover:border-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Contenu */}
      {tab === 'interventions' && (
        <div className="space-y-3">
          {validated_quotes.length === 0 && work_orders.length === 0 ? (
            <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-8 text-center text-sm text-[#9CA3AF]">
              Aucune intervention enregistrée pour ce véhicule pour le moment.
            </div>
          ) : (
            <>
              {validated_quotes.map((q) => (
                <div key={`q-${q.id}`} className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Devis validé
                        </span>
                        <span className="text-xs font-semibold text-purple-300">
                          {getWorkCategoryLabel(q.work_category)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-base font-bold text-white">{q.title}</h3>
                      <p className="mt-0.5 text-xs text-[#9CA3AF]">
                        <FileText className="mr-1 inline h-3 w-3" />
                        {q.quote_number} • Par {q.author?.company_name || q.author?.name || 'Garage'} •{' '}
                        {q.validated_at ? new Date(q.validated_at).toLocaleDateString('fr-FR') : '-'}
                      </p>
                    </div>
                    <p className="text-base font-extrabold text-[#FA3C00]">{formatFcfa(q.total_fcfa)}</p>
                  </div>
                  {q.items && q.items.length > 0 && (
                    <div className="mt-3 divide-y divide-[#2B2D35] rounded-lg border border-[#2B2D35] bg-[#131418] px-3">
                      {q.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between py-2 text-xs">
                          <span className="text-gray-200">
                            {item.designation} <span className="text-[#9CA3AF]">× {item.quantity}</span>
                          </span>
                          <span className="font-semibold text-white">
                            {formatFcfa(item.total_price_fcfa ?? item.quantity * item.unit_price_fcfa)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {work_orders.map((w) => (
                <div key={`w-${w.id}`} className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded bg-blue-500/15 px-2 py-0.5 text-[10px] font-bold text-blue-300">
                          <Calendar className="h-3 w-3" /> Travail / Entretien
                        </span>
                        <span className="text-xs font-semibold text-purple-300">
                          {getWorkCategoryLabel(w.category)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-base font-bold text-white">{w.title}</h3>
                      <p className="mt-0.5 text-xs text-[#9CA3AF]">
                        {w.progress_status === 'done'
                          ? 'Terminé'
                          : w.progress_status === 'in_progress'
                            ? 'En cours'
                            : 'Planifié'}{' '}
                        •{' '}
                        {w.completed_at
                          ? new Date(w.completed_at).toLocaleDateString('fr-FR')
                          : w.started_at
                            ? new Date(w.started_at).toLocaleDateString('fr-FR')
                            : new Date(w.created_at).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                    {w.quote?.total_fcfa ? (
                      <p className="text-sm font-bold text-white">{formatFcfa(w.quote.total_fcfa)}</p>
                    ) : null}
                  </div>
                  {w.description && <p className="mt-2 text-xs text-gray-300">{w.description}</p>}
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {tab === 'parts' && (
        <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
          {replaced_parts.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#9CA3AF]">Aucune pièce changée enregistrée.</p>
          ) : (
            <div className="divide-y divide-[#2B2D35]">
              {replaced_parts.map((part) => (
                <div key={part.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div>
                    <p className="font-bold text-white">
                      {part.designation} <span className="text-xs font-normal text-[#9CA3AF]">× {part.quantity}</span>
                    </p>
                    <p className="text-xs text-[#9CA3AF]">
                      Devis {part.quote?.quote_number} ({getWorkCategoryLabel(part.quote?.work_category || '')}) •{' '}
                      {part.quote?.validated_at ? new Date(part.quote.validated_at).toLocaleDateString('fr-FR') : '-'}
                    </p>
                  </div>
                  <p className="font-bold text-[#FA3C00]">
                    {formatFcfa(part.total_price_fcfa ?? part.quantity * part.unit_price_fcfa)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'constats' && (
        <div className="space-y-3">
          {constats.length === 0 ? (
            <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-8 text-center text-sm text-[#9CA3AF]">
              Aucun constat mécanique enregistré.
            </div>
          ) : (
            constats.map((c) => (
              <div key={c.id} className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-white">{c.title}</h3>
                  <span className="rounded bg-[#25262E] px-2 py-0.5 text-[11px] font-semibold text-purple-300">
                    {c.type === 'audio' ? 'Audio' : c.type === 'mixed' ? 'Écrit + Audio' : 'Écrit'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#9CA3AF]">
                  Par {c.author?.company_name || c.author?.name || 'Garage'} •{' '}
                  {c.constat_date
                    ? new Date(c.constat_date).toLocaleDateString('fr-FR')
                    : new Date(c.created_at).toLocaleDateString('fr-FR')}
                </p>
                {c.description && <p className="mt-2 whitespace-pre-line text-sm text-gray-200">{c.description}</p>}
                {c.audio_path && (
                  <div className="mt-3">
                    <audio controls src={c.audio_path} className="w-full max-w-md" />
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
