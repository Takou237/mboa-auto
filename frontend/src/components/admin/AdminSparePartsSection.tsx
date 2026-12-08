import { ExternalLink, Search, Star, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminRequest } from '../../lib/adminApi';
import { formatFcfa } from '../../lib/format';
import type { SparePart } from '../../types';

export function AdminSparePartsSection() {
  const [parts, setParts] = useState<SparePart[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadParts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (categoryFilter) params.set('vehicle_category', categoryFilter);

      const res = await adminRequest<{ data: SparePart[] }>(`/admin/spare-parts?${params.toString()}`);
      setParts(res.data || []);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, categoryFilter]);

  useEffect(() => {
    loadParts();
  }, [loadParts]);

  const updatePart = async (p: SparePart, patch: Partial<SparePart>) => {
    const res = await adminRequest<{ spare_part: SparePart }>(`/admin/spare-parts/${p.id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setParts((prev) => prev.map((item) => (item.id === p.id ? res.spare_part : item)));
  };

  const deletePart = async (p: SparePart) => {
    if (!window.confirm(`Supprimer la pièce "${p.title}" ?`)) return;
    await adminRequest(`/admin/spare-parts/${p.id}`, { method: 'DELETE' });
    setParts((prev) => prev.filter((item) => item.id !== p.id));
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold text-white sm:text-xl">Modération des Pièces Détachées</h2>
        <p className="text-xs text-gray-400">Gérez les annonces de pièces détachées, leur statut et leur mise à la une.</p>
      </div>

      <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-3.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:gap-3 lg:p-4">
        <div className="relative sm:col-span-2 lg:min-w-[220px] lg:flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Titre, fabricant, OEM, ville..."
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
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-full rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none lg:w-auto"
        >
          <option value="">Toutes catégories véhicules</option>
          <option value="car">Voiture</option>
          <option value="moto">Moto</option>
          <option value="utility">Utilitaire</option>
          <option value="heavy_machinery">Engin lourd</option>
        </select>
      </div>

      {/* Vue mobile en cartes */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 text-center text-xs text-gray-400">Chargement...</div>
        ) : parts.length === 0 ? (
          <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 text-center text-xs text-gray-400">Aucune pièce trouvée.</div>
        ) : (
          parts.map((p) => (
            <div key={p.id} className="space-y-3 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-white">{p.title}</p>
                  <p className="mt-0.5 text-[11px] text-gray-400">
                    {p.manufacturer} · {p.vehicle_category || 'car'} · {p.views_count} vues
                  </p>
                  <p className="mt-1 font-bold text-[#FA3C00]">
                    {formatFcfa(p.price_fcfa)}{' '}
                    <span className="font-normal text-gray-400">· {p.city} · Qté {p.quantity}</span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Link
                    to={`/pieces-detachees/${p.id}`}
                    target="_blank"
                    className="rounded-lg border border-[#2B2D35] bg-[#121316] p-2 text-gray-300 hover:text-white"
                    title="Voir sur le site"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => deletePart(p)}
                    className="rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-red-400 hover:bg-red-500/20"
                    title="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[#2B2D35] pt-2.5">
                <select
                  value={p.status}
                  onChange={(e) => updatePart(p, { status: e.target.value as SparePart['status'] })}
                  className="rounded-lg border border-[#2B2D35] bg-[#121316] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                >
                  <option value="active">Active</option>
                  <option value="sold">Vendue</option>
                  <option value="draft">Brouillon</option>
                </select>
                <button
                  type="button"
                  onClick={() => updatePart(p, { is_featured: !p.is_featured })}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                    p.is_featured ? 'bg-[#FA3C00]/20 text-[#FA3C00]' : 'bg-[#25262E] text-gray-400'
                  }`}
                >
                  <Star className="h-3.5 w-3.5" /> {p.is_featured ? 'À la une' : 'Standard'}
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
              <th className="px-4 py-3">Pièce</th>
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
            ) : parts.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">Aucune pièce trouvée.</td>
              </tr>
            ) : (
              parts.map((p) => (
                <tr key={p.id} className="hover:bg-[#23252C]/50">
                  <td className="px-4 py-3">
                    <p className="font-bold text-white">{p.title}</p>
                    <p className="text-[11px] text-gray-400">
                      {p.manufacturer} · {p.vehicle_category || 'car'} · {p.views_count} vues
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#FA3C00]">{formatFcfa(p.price_fcfa)}</p>
                    <p className="text-[11px] text-gray-400">{p.city} · Qté {p.quantity}</p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={p.status}
                      onChange={(e) => updatePart(p, { status: e.target.value as SparePart['status'] })}
                      className="rounded border border-[#2B2D35] bg-[#121316] px-2 py-1 text-[11px] font-semibold text-white"
                    >
                      <option value="active">Active</option>
                      <option value="sold">Vendue</option>
                      <option value="draft">Brouillon</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => updatePart(p, { is_featured: !p.is_featured })}
                      className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold ${
                        p.is_featured ? 'bg-[#FA3C00]/20 text-[#FA3C00]' : 'bg-[#25262E] text-gray-400'
                      }`}
                    >
                      <Star className="h-3 w-3" /> {p.is_featured ? 'À la une' : 'Standard'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/pieces-detachees/${p.id}`}
                        target="_blank"
                        className="rounded-lg border border-[#2B2D35] bg-[#121316] p-1.5 text-gray-300 hover:text-white"
                        title="Voir sur le site"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => deletePart(p)}
                        className="rounded-lg border border-red-500/30 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20"
                        title="Supprimer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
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
