import { Bookmark, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { VehicleCard } from '../components/VehicleCard';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { Vehicle } from '../types';

interface PaginatedVehicles {
  data: Vehicle[];
  total: number;
  current_page: number;
  last_page: number;
}

export function SearchResultsPage() {
  const { lang, meta, token, setAuthModalOpen } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [savedMsg, setSavedMsg] = useState('');

  const getParam = (k: string) => searchParams.get(k) || '';

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key === 'brand_id') next.delete('car_model_id');
    next.delete('page');
    setSearchParams(next);
    setPage(1);
  };

  const resetFilters = () => {
    setSearchParams({});
    setPage(1);
  };

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams(searchParams);
    params.set('page', String(page));
    params.set('per_page', '10');

    apiRequest<PaginatedVehicles>(`/vehicles?${params.toString()}`)
      .then((res) => {
        setVehicles(res.data);
        setTotal(res.total);
        setLastPage(res.last_page);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [searchParams, page]);

  const handleSaveSearch = async () => {
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    const filtersObj = Object.fromEntries(searchParams.entries());
    const brandName = meta?.brands.find((b) => String(b.id) === filtersObj.brand_id)?.name;
    const label = [brandName, filtersObj.city, filtersObj.price_max ? `<= ${filtersObj.price_max} FCFA` : '']
      .filter(Boolean)
      .join(' • ') || (lang === 'fr' ? 'Ma recherche Cameroun' : 'My Cameroon search');

    await apiRequest('/saved-searches', {
      method: 'POST',
      body: JSON.stringify({ name: label, filters_json: filtersObj }),
    });
    setSavedMsg(lang === 'fr' ? 'Recherche sauvegardée !' : 'Search saved!');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const selectedBrand = meta?.brands.find((b) => String(b.id) === getParam('brand_id'));
  const models = selectedBrand?.car_models ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#191919] sm:text-2xl">
            {loading
              ? lang === 'fr' ? 'Recherche en cours...' : 'Searching...'
              : lang === 'fr'
                ? `${total} véhicule${total > 1 ? 's' : ''} trouvé${total > 1 ? 's' : ''}`
                : `${total} vehicle${total > 1 ? 's' : ''} found`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSaveSearch}
            className="flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-[#191919] hover:border-[#FA3C00]"
          >
            <Bookmark className="h-3.5 w-3.5 text-[#FA3C00]" />
            <span>{savedMsg || (lang === 'fr' ? 'Sauvegarder la recherche' : 'Save search')}</span>
          </button>

          <select
            value={getParam('sort')}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-[#191919] focus:border-[#FA3C00] focus:outline-none"
          >
            <option value="">{lang === 'fr' ? 'Tri : Pertinence' : 'Sort: Relevance'}</option>
            <option value="price_asc">{lang === 'fr' ? 'Prix croissant' : 'Price: low to high'}</option>
            <option value="price_desc">{lang === 'fr' ? 'Prix décroissant' : 'Price: high to low'}</option>
            <option value="year_desc">{lang === 'fr' ? 'Plus récents' : 'Newest year'}</option>
            <option value="mileage_asc">{lang === 'fr' ? 'Kilométrage croissant' : 'Lowest mileage'}</option>
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Sidebar Filtres */}
        <aside className="h-fit rounded-xl border border-gray-200 bg-white p-4 lg:col-span-1">
          <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
            <span className="flex items-center gap-1.5 text-sm font-bold text-[#191919]">
              <SlidersHorizontal className="h-4 w-4 text-[#FA3C00]" />
              {lang === 'fr' ? 'Filtres' : 'Filters'}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="flex items-center gap-1 text-xs font-semibold text-[#5C626B] hover:text-[#FA3C00]"
            >
              <RotateCcw className="h-3 w-3" />
              {lang === 'fr' ? 'Réinitialiser' : 'Reset'}
            </button>
          </div>

          <div className="space-y-3.5 text-sm">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5C626B]">
                {lang === 'fr' ? 'Mot-clé' : 'Keyword'}
              </label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="RAV4, Prado, Douala..."
                  value={getParam('q')}
                  onChange={(e) => updateFilter('q', e.target.value)}
                  className="w-full rounded-md border border-gray-300 py-2 pl-8 pr-3 text-xs focus:border-[#FA3C00] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5C626B]">
                {lang === 'fr' ? 'Catégorie' : 'Vehicle type'}
              </label>
              <select
                value={getParam('vehicle_type')}
                onChange={(e) => updateFilter('vehicle_type', e.target.value)}
                className="w-full rounded-md border border-gray-300 px-2.5 py-2 text-xs"
              >
                <option value="">{lang === 'fr' ? 'Toutes' : 'All'}</option>
                <option value="car">{lang === 'fr' ? 'Voitures' : 'Cars'}</option>
                <option value="pickup">4x4 & Pick-up</option>
                <option value="moto">{lang === 'fr' ? 'Motos' : 'Motorbikes'}</option>
                <option value="utility">{lang === 'fr' ? 'Utilitaires' : 'Utility'}</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5C626B]">
                {lang === 'fr' ? 'Marque' : 'Make'}
              </label>
              <select
                value={getParam('brand_id')}
                onChange={(e) => updateFilter('brand_id', e.target.value)}
                className="w-full rounded-md border border-gray-300 px-2.5 py-2 text-xs"
              >
                <option value="">{lang === 'fr' ? 'Toutes' : 'All'}</option>
                {meta?.brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5C626B]">
                {lang === 'fr' ? 'Modèle' : 'Model'}
              </label>
              <select
                value={getParam('car_model_id')}
                onChange={(e) => updateFilter('car_model_id', e.target.value)}
                disabled={!getParam('brand_id')}
                className="w-full rounded-md border border-gray-300 px-2.5 py-2 text-xs disabled:bg-gray-100"
              >
                <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                {models.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5C626B]">
                {lang === 'fr' ? 'Ville' : 'City'}
              </label>
              <select
                value={getParam('city')}
                onChange={(e) => updateFilter('city', e.target.value)}
                className="w-full rounded-md border border-gray-300 px-2.5 py-2 text-xs"
              >
                <option value="">{lang === 'fr' ? 'Tout le Cameroun' : 'All Cameroon'}</option>
                {meta?.cities.map((c) => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5C626B]">
                  {lang === 'fr' ? 'Prix min' : 'Min price'}
                </label>
                <input
                  type="number"
                  placeholder="2000000"
                  value={getParam('price_min')}
                  onChange={(e) => updateFilter('price_min', e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5C626B]">
                  {lang === 'fr' ? 'Prix max' : 'Max price'}
                </label>
                <input
                  type="number"
                  placeholder="15000000"
                  value={getParam('price_max')}
                  onChange={(e) => updateFilter('price_max', e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-2.5 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5C626B]">
                  {lang === 'fr' ? 'Année min' : 'Min year'}
                </label>
                <input
                  type="number"
                  placeholder="2015"
                  value={getParam('year_min')}
                  onChange={(e) => updateFilter('year_min', e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5C626B]">
                  {lang === 'fr' ? 'Km max' : 'Max km'}
                </label>
                <input
                  type="number"
                  placeholder="120000"
                  value={getParam('mileage_max')}
                  onChange={(e) => updateFilter('mileage_max', e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-2.5 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5C626B]">
                {lang === 'fr' ? 'Carburant' : 'Fuel'}
              </label>
              <select
                value={getParam('fuel_type')}
                onChange={(e) => updateFilter('fuel_type', e.target.value)}
                className="w-full rounded-md border border-gray-300 px-2.5 py-2 text-xs"
              >
                <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                {meta?.fuel_types.map((f) => (
                  <option key={f.value} value={f.value}>{lang === 'fr' ? f.label_fr : f.label_en}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5C626B]">
                {lang === 'fr' ? 'Boîte de vitesses' : 'Transmission'}
              </label>
              <select
                value={getParam('transmission')}
                onChange={(e) => updateFilter('transmission', e.target.value)}
                className="w-full rounded-md border border-gray-300 px-2.5 py-2 text-xs"
              >
                <option value="">{lang === 'fr' ? 'Toutes' : 'All'}</option>
                {meta?.transmissions.map((t) => (
                  <option key={t.value} value={t.value}>{lang === 'fr' ? t.label_fr : t.label_en}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5C626B]">
                {lang === 'fr' ? 'Origine / État' : 'Condition'}
              </label>
              <select
                value={getParam('condition')}
                onChange={(e) => updateFilter('condition', e.target.value)}
                className="w-full rounded-md border border-gray-300 px-2.5 py-2 text-xs"
              >
                <option value="">{lang === 'fr' ? 'Toutes' : 'All'}</option>
                {meta?.conditions.map((c) => (
                  <option key={c.value} value={c.value}>{lang === 'fr' ? c.label_fr : c.label_en}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5C626B]">
                {lang === 'fr' ? 'Vendeur' : 'Seller'}
              </label>
              <select
                value={getParam('account_type')}
                onChange={(e) => updateFilter('account_type', e.target.value)}
                className="w-full rounded-md border border-gray-300 px-2.5 py-2 text-xs"
              >
                <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                <option value="concessionnaire">{lang === 'fr' ? 'Concessionnaire Pro' : 'Dealer'}</option>
                <option value="particulier">{lang === 'fr' ? 'Particulier' : 'Private'}</option>
              </select>
            </div>
          </div>
        </aside>

        {/* Liste des résultats */}
        <div className="space-y-4 lg:col-span-3">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-48 animate-pulse rounded-lg bg-white p-4 shadow-xs" />
              ))}
            </div>
          ) : vehicles.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
              <p className="text-base font-bold text-[#191919]">
                {lang === 'fr' ? 'Aucun véhicule ne correspond à vos critères.' : 'No vehicles match your filters.'}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-md bg-[#FA3C00] px-5 py-2 text-sm font-bold text-white"
              >
                {lang === 'fr' ? 'Voir toutes les annonces' : 'Show all listings'}
              </button>
            </div>
          ) : (
            vehicles.map((v) => <VehicleCard key={v.id} vehicle={v} layout="row" />)
          )}

          {lastPage > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              {Array.from({ length: lastPage }, (_, idx) => idx + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`h-9 min-w-9 rounded-md px-3 text-sm font-bold ${
                    page === p
                      ? 'bg-[#FA3C00] text-white'
                      : 'border border-gray-300 bg-white text-[#191919] hover:bg-gray-50'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
