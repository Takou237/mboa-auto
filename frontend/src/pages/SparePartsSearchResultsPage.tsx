import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  MapPin,
  MessageCircle,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { formatFcfa } from '../lib/format';
import { getSparePartImage } from '../lib/sparePartImage';
import type { SparePart, SparePartMeta } from '../types';

interface PaginatedSpareParts {
  data: SparePart[];
  total: number;
  current_page: number;
  last_page: number;
}

export function SparePartsSearchResultsPage() {
  const { lang } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [meta, setMeta] = useState<SparePartMeta | null>(null);
  const [data, setData] = useState<PaginatedSpareParts | null>(null);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState(searchParams.get('q') || '');

  const getParam = (k: string) => searchParams.get(k) || '';

  useEffect(() => {
    apiRequest<SparePartMeta>('/spare-parts/meta')
      .then(setMeta)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setKeyword(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams(searchParams);
    if (!params.get('per_page')) params.set('per_page', '15');

    apiRequest<PaginatedSpareParts>(`/spare-parts?${params.toString()}`)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [searchParams]);

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const resetAll = () => {
    setKeyword('');
    setSearchParams({}, { replace: true });
  };

  const handleKeywordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilter('q', keyword.trim());
  };

  const total = data?.total ?? 0;
  const formattedTotal = total.toLocaleString('fr-FR');
  const parts = data?.data ?? [];

  const selectCls =
    'w-full rounded-md border border-[#2B2D35] bg-[#141519] px-3 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none';

  const conditionLabels: Record<string, string> = {
    neuf: lang === 'fr' ? 'Neuf' : 'New',
    occasion: lang === 'fr' ? 'Occasion' : 'Used',
    reconditionne: lang === 'fr' ? 'Reconditionné' : 'Refurbished',
  };

  return (
    <div className="bg-[#121316] pb-16 text-gray-100">
      {/* Bannière Hero identique à la page Auto */}
      <section className="relative h-48 w-full overflow-hidden sm:h-56">
        <img
          src="https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1600&q=80"
          alt="Pièces détachées MboaAuto"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#121316] via-[#121316]/35 to-transparent" />
      </section>

      <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
        {/* Fil d'Ariane + Réinitialiser */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-4 text-xs text-gray-400">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link to="/" className="hover:text-white">
              {lang === 'fr' ? 'Page de démarrage' : 'Home'}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link to="/pieces-detachees" className="hover:text-white">
              {lang === 'fr' ? 'Pièces détachées' : 'Spare parts'}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-white">
              {formattedTotal} {lang === 'fr' ? 'résultats' : 'results'}
            </span>
          </div>

          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 font-semibold text-gray-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{lang === 'fr' ? 'Réinitialiser les filtres' : 'Reset filters'}</span>
          </button>
        </div>

        {/* Grille 2 colonnes identique à Auto */}
        <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
          {/* Sidebar filtres à gauche */}
          <aside className="h-fit space-y-4 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
            <Link
              to="/recherche-detaillee?vehicle_type=spare_parts"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#3B3E4A] bg-[#141519] py-2.5 text-xs font-bold text-white transition hover:border-[#FA3C00]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{lang === 'fr' ? 'Plus de filtres' : 'More filters'}</span>
            </Link>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">
                {lang === 'fr' ? 'Catégorie de véhicule' : 'Vehicle category'}
              </label>
              <select
                value={getParam('vehicle_category')}
                onChange={(e) => updateFilter('vehicle_category', e.target.value)}
                className={selectCls}
              >
                <option value="">{lang === 'fr' ? 'Tous les véhicules' : 'All vehicles'}</option>
                <option value="car">{lang === 'fr' ? 'Voitures' : 'Cars'}</option>
                <option value="moto">{lang === 'fr' ? 'Motos' : 'Motorbikes'}</option>
                <option value="utility">{lang === 'fr' ? 'Utilitaires & Camions' : 'Utility & Trucks'}</option>
                <option value="heavy_machinery">{lang === 'fr' ? 'Engins lourds' : 'Heavy machinery'}</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">
                {lang === 'fr' ? 'Type de pièce' : 'Part type'}
              </label>
              <select
                value={getParam('part_type')}
                onChange={(e) => updateFilter('part_type', e.target.value)}
                className={selectCls}
              >
                <option value="">{lang === 'fr' ? 'Tous les types' : 'All types'}</option>
                {meta?.part_types.map((pt) => (
                  <option key={pt.value} value={pt.value}>
                    {lang === 'fr' ? pt.label_fr : pt.label_en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">
                {lang === 'fr' ? 'État' : 'Condition'}
              </label>
              <select
                value={getParam('condition')}
                onChange={(e) => updateFilter('condition', e.target.value)}
                className={selectCls}
              >
                <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                <option value="neuf">{lang === 'fr' ? 'Neuf' : 'New'}</option>
                <option value="occasion">{lang === 'fr' ? 'Occasion' : 'Used'}</option>
                <option value="reconditionne">{lang === 'fr' ? 'Reconditionné' : 'Refurbished'}</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">
                {lang === 'fr' ? 'Marque compatible' : 'Compatible brand'}
              </label>
              <input
                type="text"
                value={getParam('compatible_brand')}
                onChange={(e) => updateFilter('compatible_brand', e.target.value)}
                placeholder="Ex: Toyota, Mercedes, Bajaj..."
                className={selectCls}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">
                {lang === 'fr' ? 'Fabricant / Équipementier' : 'Manufacturer'}
              </label>
              <select
                value={getParam('manufacturer')}
                onChange={(e) => updateFilter('manufacturer', e.target.value)}
                className={selectCls}
              >
                <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                {meta?.manufacturers.map((m) => (
                  <option key={m.name} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">
                {lang === 'fr' ? 'Prix (FCFA)' : 'Price (FCFA)'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder={lang === 'fr' ? 'de' : 'min'}
                  value={getParam('price_min')}
                  onChange={(e) => updateFilter('price_min', e.target.value)}
                  className={selectCls}
                />
                <input
                  type="number"
                  placeholder="max."
                  value={getParam('price_max')}
                  onChange={(e) => updateFilter('price_max', e.target.value)}
                  className={selectCls}
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">
                {lang === 'fr' ? 'Localisation' : 'City'}
              </label>
              <select
                value={getParam('city')}
                onChange={(e) => updateFilter('city', e.target.value)}
                className={selectCls}
              >
                <option value="">{lang === 'fr' ? 'Toutes les villes' : 'All cities'}</option>
                {(meta?.cities.map((c) => c.name) || ['Douala', 'Yaoundé', 'Bafoussam', 'Garoua', 'Bamenda', 'Kribi', 'Limbé']).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => updateFilter('q', keyword.trim())}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#FA3C00] py-2.5 text-sm font-bold text-white transition hover:bg-[#e03600]"
            >
              <span>
                {formattedTotal} {lang === 'fr' ? 'Offres' : 'Offers'}
              </span>
            </button>

            <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-gray-300">
              <input
                type="checkbox"
                checked={getParam('featured') === '1'}
                onChange={(e) => updateFilter('featured', e.target.checked ? '1' : '')}
                className="h-4 w-4 accent-[#FA3C00]"
              />
              <span>{lang === 'fr' ? 'Pièces à la une uniquement' : 'Featured parts only'}</span>
            </label>
          </aside>

          {/* Colonne principale résultats */}
          <div className="space-y-4">
            {/* Header résultats + recherche mot-clé + tri */}
            <div className="space-y-3 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 sm:p-5">
              <h1 className="text-2xl font-extrabold text-white">
                {formattedTotal} {lang === 'fr' ? 'Offres' : 'Offers'}
              </h1>

              <form onSubmit={handleKeywordSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <Sparkles className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder={
                      lang === 'fr'
                        ? 'Moteur, plaquettes, référence OEM, Toyota, Douala...'
                        : 'Engine, brake pads, OEM ref, Toyota...'
                    }
                    className="w-full rounded-lg border border-[#3B3E4A] bg-[#141519] py-2 pl-9 pr-3 text-sm text-white placeholder:text-gray-400 focus:border-[#6D28D9] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="flex items-center justify-center rounded-lg bg-[#6D28D9] px-4 text-white transition hover:bg-[#5B21B6]"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div>
                  <label className="mb-1 block text-[11px] text-gray-400">
                    {lang === 'fr' ? 'Trier par' : 'Sort by'}
                  </label>
                  <select
                    value={getParam('sort')}
                    onChange={(e) => updateFilter('sort', e.target.value)}
                    className="rounded-md border border-[#2B2D35] bg-[#141519] px-3 py-1.5 text-xs font-semibold text-white focus:border-[#FA3C00] focus:outline-none"
                  >
                    <option value="">{lang === 'fr' ? 'Triage standard' : 'Standard sort'}</option>
                    <option value="price_asc">{lang === 'fr' ? 'Prix croissant' : 'Price ascending'}</option>
                    <option value="price_desc">{lang === 'fr' ? 'Prix décroissant' : 'Price descending'}</option>
                    <option value="views_desc">{lang === 'fr' ? 'Plus consultées' : 'Most viewed'}</option>
                  </select>
                </div>
                <Link
                  to="/pieces-detachees/publier"
                  className="rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#e03600]"
                >
                  + {lang === 'fr' ? 'Publier une pièce' : 'Post a part'}
                </Link>
              </div>
            </div>

            {/* Liste des cartes horizontales façon Auto */}
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-44 animate-pulse rounded-xl bg-[#1C1D22]" />
                ))}
              </div>
            ) : parts.length === 0 ? (
              <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-12 text-center">
                <p className="text-base font-bold text-white">
                  {lang === 'fr' ? 'Aucune pièce détachée trouvée.' : 'No spare parts found.'}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  {lang === 'fr'
                    ? 'Essayez de modifier ou réinitialiser vos critères de recherche.'
                    : 'Try adjusting or resetting your search filters.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {parts.map((part) => (
                  <div
                    key={part.id}
                    className={`flex flex-col overflow-hidden rounded-xl border bg-[#1C1D22] transition sm:flex-row ${
                      part.is_featured
                        ? 'border-[#FA3C00]/50 hover:border-[#FA3C00]'
                        : 'border-[#2B2D35] hover:border-[#3B3E4A]'
                    }`}
                  >
                    <Link
                      to={`/pieces-detachees/${part.id}`}
                      className="relative h-48 w-full shrink-0 overflow-hidden bg-[#141519] sm:h-auto sm:w-[260px]"
                    >
                      <img
                        src={getSparePartImage(part)}
                        alt={part.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 hover:scale-105"
                      />
                      {part.is_featured && (
                        <span className="absolute left-0 top-2.5 bg-[#FA3C00] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white shadow">
                          Top
                        </span>
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="mb-1.5 flex flex-wrap items-center gap-2">
                          <span className="rounded bg-emerald-600/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                            {conditionLabels[part.condition] || part.condition}
                          </span>
                          {part.is_featured && (
                            <span className="rounded bg-[#2B2D35] px-2 py-0.5 text-[10px] font-semibold text-gray-300">
                              {lang === 'fr' ? 'Sponsorisée' : 'Sponsored'}
                            </span>
                          )}
                          <span className="rounded bg-[#25262E] px-2 py-0.5 text-[10px] font-semibold text-gray-300">
                            {part.manufacturer}
                          </span>
                        </div>

                        <Link
                          to={`/pieces-detachees/${part.id}`}
                          className="block text-base font-extrabold text-white hover:text-[#FA3C00]"
                        >
                          {part.title}
                        </Link>

                        <p className="mt-1.5 text-xl font-black text-white">
                          {formatFcfa(part.price_fcfa)}
                        </p>

                        <p className="mt-1.5 text-xs text-gray-300">
                          {part.oem_reference ? `Réf OEM : ${part.oem_reference} · ` : ''}
                          {part.compatible_brands?.length
                            ? `${part.compatible_brands.slice(0, 3).join(', ')} · `
                            : ''}
                          {part.compatible_models ? `${part.compatible_models} · ` : ''}
                          {lang === 'fr' ? `Stock : ${part.quantity}` : `Stock: ${part.quantity}`}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#2B2D35] pt-3">
                        <div className="flex items-center gap-2 text-xs text-gray-300">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2B2D35] text-[11px] font-bold text-white">
                            {(part.user?.company_name || part.user?.name || 'M')[0].toUpperCase()}
                          </span>
                          <div>
                            <p className="flex items-center gap-1 font-semibold text-white">
                              {part.user?.company_name || part.user?.name || 'Vendeur MboaAuto'}
                              {part.user?.is_verified && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                              )}
                            </p>
                            <p className="flex items-center gap-1 text-[11px] text-gray-400">
                              <MapPin className="h-3 w-3" />
                              {part.city}
                              {part.neighborhood ? `, ${part.neighborhood}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Link
                            to={`/pieces-detachees/${part.id}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#5B21B6]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>{lang === 'fr' ? 'Voir & Contacter' : 'View & Contact'}</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {data && data.last_page > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-4">
                {Array.from({ length: data.last_page }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => {
                      const next = new URLSearchParams(searchParams);
                      next.set('page', String(pageNum));
                      setSearchParams(next, { replace: true });
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`h-9 min-w-[36px] rounded-lg px-3 text-xs font-bold transition ${
                      pageNum === data.current_page
                        ? 'bg-[#FA3C00] text-white'
                        : 'border border-[#2B2D35] bg-[#1C1D22] text-gray-300 hover:border-[#FA3C00]'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
