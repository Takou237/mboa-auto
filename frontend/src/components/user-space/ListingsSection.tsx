import { Car, CheckCircle2, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { formatFcfa } from '../../lib/format';
import type { Vehicle } from '../../types';

interface ListingsSectionProps {
  vehicles: Vehicle[];
  onToggleSold: (vehicle: Vehicle) => void;
  onDelete: (vehicleId: number) => void;
}

function formatRelativeTime(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `il y a ${mins} minute${mins > 1 ? 's' : ''}`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `il y a ${hours} heure${hours > 1 ? 's' : ''}`;
  const days = Math.floor(hours / 24);
  return `il y a ${days} jour${days > 1 ? 's' : ''}`;
}

export function ListingsSection({ vehicles, onToggleSold, onDelete }: ListingsSectionProps) {
  const navigate = useNavigate();
  const drafts = vehicles.filter((v) => v.status === 'draft');
  const published = vehicles.filter((v) => v.status !== 'draft');

  return (
    <div className="space-y-8 rounded-2xl border border-[#2B2D35] bg-[#16171C] p-5 sm:p-8">
      <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Mes annonces</h1>

      {/* Annonces incomplètes (brouillons) */}
      {drafts.length > 0 && (
        <section className="space-y-3">
          <div>
            <h2 className="text-base font-bold text-white">Annonces incomplètes</h2>
            <p className="mt-0.5 text-xs text-gray-400">
              Vous avez déjà créé des annonces qui ne sont pas encore en ligne.
            </p>
          </div>

          <div className="space-y-2.5">
            {drafts.map((v) => {
              const month = v.first_registration_month
                ? String(v.first_registration_month).padStart(2, '0')
                : '01';
              return (
                <div
                  key={v.id}
                  onClick={() => navigate(`/vendre?mode=edit&id=${v.id}`)}
                  className="group flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-4 transition hover:border-purple-500/60 hover:bg-[#20222A]"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-lg bg-[#2A2C34] text-gray-400">
                      <Car className="h-7 w-7" />
                    </div>
                    <div>
                      <p className="text-[11px] text-gray-400">
                        Créée {formatRelativeTime(v.created_at)}
                      </p>
                      <p className="text-sm font-extrabold text-white group-hover:text-[#FA3C00]">
                        {v.title}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-300">
                        {v.power_hp ? `${v.power_hp} ch` : '—'} • P.I. {month}/{v.year} •{' '}
                        {v.mileage_km.toLocaleString('fr-FR')} km
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => navigate(`/vendre?mode=edit&id=${v.id}`)}
                      className="rounded-lg border border-purple-500/50 px-3 py-1.5 text-xs font-bold text-purple-300 transition hover:bg-purple-500/15"
                    >
                      Reprendre
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(v.id)}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-red-500/10 hover:text-red-400"
                      title="Supprimer le brouillon"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-gray-400">
            Les annonces incomplètes seront automatiquement supprimées après quelques jours.
          </p>
        </section>
      )}

      {/* Créer une nouvelle annonce */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-white">Créer une nouvelle annonce</h2>
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#383B47] bg-[#1B1C22]/50 px-6 py-12 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border-2 border-gray-300 text-gray-200">
            <Plus className="h-6 w-6" />
          </div>
          <p className="text-base font-extrabold text-white">
            Il reste encore des trésors dans le garage ?
          </p>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-gray-400">
            Vente directe en période de forte affluence ou vente par petite annonce. Avec nous,
            vendez votre véhicule rapidement et facilement.
          </p>
          <Link
            to="/vendre"
            className="mt-5 rounded-lg bg-[#FA3C00] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#D93400]"
          >
            Créer une nouvelle annonce
          </Link>
        </div>
      </section>

      {/* Annonces publiées / vendues */}
      {published.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-white">
            Mes annonces en ligne ({published.length})
          </h2>
          <div className="space-y-2.5">
            {published.map((v) => {
              const thumb = v.images?.[0]?.path;
              return (
                <div
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-4"
                >
                  <div className="flex items-center gap-3.5">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={v.title}
                        className="h-14 w-20 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-20 items-center justify-center rounded-lg bg-[#2A2C34] text-gray-400">
                        <Car className="h-6 w-6" />
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/vehicule/${v.id}`}
                          className="text-sm font-extrabold text-white hover:text-[#FA3C00]"
                        >
                          {v.title}
                        </Link>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            v.status === 'active'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-gray-500/20 text-gray-300'
                          }`}
                        >
                          {v.status === 'active' ? 'En ligne' : 'Vendu'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-bold text-[#FA3C00]">
                        {formatFcfa(v.price_fcfa)}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {v.year} • {v.mileage_km.toLocaleString('fr-FR')} km • {v.city}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleSold(v)}
                      className="flex items-center gap-1 rounded-lg border border-[#2B2D35] bg-[#25262E] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2F313B]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span>{v.status === 'sold' ? 'Réactiver' : 'Marquer vendu'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/vendre?mode=edit&id=${v.id}`)}
                      className="flex items-center gap-1 rounded-lg border border-purple-500/50 px-2.5 py-1.5 text-xs font-bold text-purple-300 hover:bg-purple-500/15"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Modifier</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(v.id)}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-red-500/10 hover:text-red-400"
                      title="Supprimer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
