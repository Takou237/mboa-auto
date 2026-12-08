import { ExternalLink, Search, ShieldCheck, Star, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminRequest } from '../../lib/adminApi';
import { formatFcfa } from '../../lib/format';
import type { Vehicle } from '../../types';

export function AdminVehiclesSection() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [listingTypeFilter, setListingTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (typeFilter) params.set('vehicle_type', typeFilter);
      if (listingTypeFilter) params.set('listing_type', listingTypeFilter);

      const res = await adminRequest<{ data: Vehicle[] }>(`/admin/vehicles?${params.toString()}`);
      setVehicles(res.data || []);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, typeFilter, listingTypeFilter]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const updateVehicle = async (v: Vehicle, patch: Partial<Vehicle>) => {
    const res = await adminRequest<{ vehicle: Vehicle }>(`/admin/vehicles/${v.id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setVehicles((prev) => prev.map((item) => (item.id === v.id ? res.vehicle : item)));
  };

  const deleteVehicle = async (v: Vehicle) => {
    if (!window.confirm(`Supprimer l'annonce "${v.title}" ?`)) return;
    await adminRequest(`/admin/vehicles/${v.id}`, { method: 'DELETE' });
    setVehicles((prev) => prev.filter((item) => item.id !== v.id));
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold text-white sm:text-xl">Modération des Annonces</h2>
        <p className="text-xs text-gray-400">Gérez le statut des annonces, la mise à la une et l'historique vérifié.</p>
      </div>

      <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-3.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:gap-3 lg:p-4">
        <div className="relative sm:col-span-2 lg:min-w-[220px] lg:flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Titre, ville..."
            className="w-full rounded-lg border border-[#2B2D35] bg-[#121316] py-2 pl-9 pr-3 text-xs text-white focus:border-[#FA3C00] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none lg:w-auto"
        >
          <option value="">Tous les statuts</option>
          <option value="active">Actives</option>
          <option value="sold">Vendues</option>
          <option value="draft">Brouillons</option>
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="w-full rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none lg:w-auto"
        >
          <option value="">Tous les types</option>
          <option value="car">Voitures</option>
          <option value="pickup">4x4 / Pick-up</option>
          <option value="moto">Motos</option>
          <option value="utility">Utilitaires</option>
          <option value="camper">Campeurs</option>
          <option value="heavy_machinery">Engins lourds</option>
        </select>
        <select
          value={listingTypeFilter}
          onChange={(e) => setListingTypeFilter(e.target.value)}
          className="w-full rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none sm:col-span-2 lg:w-auto"
        >
          <option value="">Vente & Location</option>
          <option value="sale">À vendre</option>
          <option value="rent">À louer</option>
        </select>
      </div>

      {/* Vue mobile en cartes */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 text-center text-xs text-gray-400">Chargement...</div>
        ) : vehicles.length === 0 ? (
          <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 text-center text-xs text-gray-400">Aucune annonce trouvée.</div>
        ) : (
          vehicles.map((v) => (
            <div key={v.id} className="space-y-3 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-bold text-white">{v.title}</p>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        v.listing_type === 'rent'
                          ? 'bg-sky-500/15 text-sky-300'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {v.listing_type === 'rent' ? 'À louer' : 'À vendre'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-gray-400">
                    {v.user?.name} · {v.vehicle_type} · {v.views_count} vues
                  </p>
                  <p className="mt-1 font-bold text-[#FA3C00]">
                    {formatFcfa(v.price_fcfa)}{' '}
                    <span className="font-normal text-gray-400">· {v.city} · {v.year}</span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Link
                    to={`/vehicule/${v.id}`}
                    className="rounded-lg border border-[#2B2D35] bg-[#121316] p-2 text-gray-300 transition hover:text-white"
                    title="Voir l'annonce"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => deleteVehicle(v)}
                    className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-400 transition hover:bg-red-500/20"
                    title="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[#2B2D35] pt-2.5">
                <select
                  value={v.status}
                  onChange={(e) => updateVehicle(v, { status: e.target.value as Vehicle['status'] })}
                  className="rounded-lg border border-[#2B2D35] bg-[#121316] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                >
                  <option value="active">Active</option>
                  <option value="sold">Vendue</option>
                  <option value="draft">Brouillon</option>
                </select>
                <button
                  type="button"
                  onClick={() => updateVehicle(v, { is_featured: !v.is_featured })}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                    v.is_featured ? 'bg-amber-500/20 text-amber-300' : 'bg-[#2B2D35] text-gray-400'
                  }`}
                >
                  <Star className="h-3.5 w-3.5" /> À la une
                </button>
                <button
                  type="button"
                  onClick={() => updateVehicle(v, { has_verified_history: !v.has_verified_history })}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                    v.has_verified_history ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#2B2D35] text-gray-400'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Historique
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Vue desktop en tableau */}
      <div className="hidden overflow-x-auto rounded-xl border border-[#2B2D35] bg-[#1C1D22] md:block">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#2B2D35] bg-[#141519] text-[11px] uppercase text-gray-400">
            <tr>
              <th className="px-4 py-3">Véhicule</th>
              <th className="px-4 py-3">Prix / Ville</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Mise en avant</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2B2D35]">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">Chargement...</td>
              </tr>
            ) : vehicles.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">Aucune annonce trouvée.</td>
              </tr>
            ) : (
              vehicles.map((v) => (
                <tr key={v.id} className="hover:bg-[#23252C]/50">
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-bold text-white">{v.title}</p>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          v.listing_type === 'rent'
                            ? 'bg-sky-500/15 text-sky-300'
                            : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {v.listing_type === 'rent' ? 'À louer' : 'À vendre'}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400">
                      {v.user?.name} · {v.vehicle_type} · {v.views_count} vues
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#FA3C00]">{formatFcfa(v.price_fcfa)}</p>
                    <p className="text-[11px] text-gray-400">{v.city} · {v.year}</p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={v.status}
                      onChange={(e) => updateVehicle(v, { status: e.target.value as Vehicle['status'] })}
                      className="rounded border border-[#2B2D35] bg-[#121316] px-2 py-1 text-[11px] font-semibold text-white"
                    >
                      <option value="active">Active</option>
                      <option value="sold">Vendue</option>
                      <option value="draft">Brouillon</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateVehicle(v, { is_featured: !v.is_featured })}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${
                          v.is_featured ? 'bg-amber-500/20 text-amber-300' : 'bg-[#2B2D35] text-gray-400'
                        }`}
                      >
                        <Star className="h-3 w-3" /> À la une
                      </button>
                      <button
                        type="button"
                        onClick={() => updateVehicle(v, { has_verified_history: !v.has_verified_history })}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${
                          v.has_verified_history ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#2B2D35] text-gray-400'
                        }`}
                      >
                        <ShieldCheck className="h-3 w-3" /> Historique
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Link
                        to={`/vehicule/${v.id}`}
                        className="rounded p-1.5 text-gray-400 transition hover:bg-[#2B2D35] hover:text-white"
                        title="Voir l'annonce"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => deleteVehicle(v)}
                        className="rounded p-1.5 text-gray-400 transition hover:bg-red-500/15 hover:text-red-400"
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
