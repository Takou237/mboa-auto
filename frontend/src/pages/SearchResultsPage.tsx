import {
  ArrowRight,
  ChevronRight,
  Info,
  RotateCcw,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { SearchableSelect } from '../components/SearchableSelect';
import { VehicleCard } from '../components/VehicleCard';
import { useApp } from '../context/AppContext';
import { getYearOptions } from '../data/vehicleEquipmentCatalog';
import { apiRequest } from '../lib/api';
import { formatFcfa, getConditionLabel, getFuelLabel, getTransmissionLabel } from '../lib/format';
import type { Vehicle } from '../types';

interface PaginatedVehicles {
  data: Vehicle[];
  total: number;
  current_page: number;
  last_page: number;
}

const COLOR_SWATCHES = [
  { name: 'Beige', hex: '#D8C3A5' },
  { name: 'Bleu', hex: '#3B82F6' },
  { name: 'Marron', hex: '#78350F' },
  { name: 'Jaune', hex: '#FACC15' },
  { name: 'Or', hex: '#CA8A04' },
  { name: 'Vert', hex: '#65A30D' },
  { name: 'Gris', hex: '#9CA3AF' },
  { name: 'Orange', hex: '#F97316' },
  { name: 'Rouge', hex: '#EF4444' },
  { name: 'Noir', hex: '#18181B' },
  { name: 'Argent', hex: '#E5E7EB' },
  { name: 'Violet', hex: '#7C5DFA' },
  { name: 'Blanc', hex: '#FFFFFF' },
];

const FEATURE_OPTIONS = [
  'Bluetooth',
  'Caméra de recul',
  'Climatisation automatique',
  'Démarrage sans clé',
  'Toit ouvrant',
  'GPS',
  'Apple CarPlay',
  'Radar de recul',
  'Sièges cuir',
  'Régulateur de vitesse',
];

export function SearchResultsPage() {
  const { lang, meta, token, setAuthModalOpen } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [savedMsg, setSavedMsg] = useState('');
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [aiQuery, setAiQuery] = useState(() => searchParams.get('q') || '');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [showAllFeatures, setShowAllFeatures] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const getParam = (k: string) => searchParams.get(k) || '';

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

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
    setAiQuery('');
    setPage(1);
  };

  useEffect(() => {
    setAiQuery(searchParams.get('q') || '');
  }, [searchParams]);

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
    const label =
      [brandName, filtersObj.city, filtersObj.price_max ? `<= ${filtersObj.price_max} FCFA` : '']
        .filter(Boolean)
        .join(' • ') || (lang === 'fr' ? 'Ma recherche Cameroun' : 'My Cameroon search');

    await apiRequest('/saved-searches', {
      method: 'POST',
      body: JSON.stringify({ name: label, filters_json: filtersObj }),
    });
    setSavedMsg(lang === 'fr' ? 'Recherche sauvegardée !' : 'Search saved!');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2500);
    } catch {
      // ignore clipboard failure
    }
  };

  const handleAiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilter('q', aiQuery.trim());
  };

  const selectedBrand = meta?.brands.find((b) => String(b.id) === getParam('brand_id'));
  const models = selectedBrand?.car_models ?? [];
  const selectedModel = models.find((m) => String(m.id) === getParam('car_model_id'));

  // Active filter chips
  const activeChips: { key: string; label: string }[] = [];
  if (getParam('q')) activeChips.push({ key: 'q', label: `${lang === 'fr' ? 'Recherche' : 'Query'}: ${getParam('q')}` });
  if (getParam('vehicle_type')) {
    const vtLabels: Record<string, string> = {
      car: lang === 'fr' ? 'Voitures' : 'Cars',
      pickup: '4x4 / Pick-up',
      moto: 'Motos',
      utility: lang === 'fr' ? 'Utilitaires' : 'Utility',
      camper: 'Campeur',
      heavy_machinery: lang === 'fr' ? 'Engins lourds' : 'Heavy machinery',
    };
    activeChips.push({
      key: 'vehicle_type',
      label: vtLabels[getParam('vehicle_type')] || getParam('vehicle_type'),
    });
  }
  if (getParam('listing_type')) activeChips.push({ key: 'listing_type', label: getParam('listing_type') === 'rent' ? (lang === 'fr' ? 'À louer' : 'For rent') : (lang === 'fr' ? 'À vendre' : 'For sale') });
  if (selectedBrand) activeChips.push({ key: 'brand_id', label: `${lang === 'fr' ? 'Marque' : 'Make'}: ${selectedBrand.name}` });
  if (selectedModel) activeChips.push({ key: 'car_model_id', label: `${lang === 'fr' ? 'Modèle' : 'Model'}: ${selectedModel.name}` });
  if (getParam('city')) activeChips.push({ key: 'city', label: `${lang === 'fr' ? 'Ville' : 'City'}: ${getParam('city')}` });
  if (getParam('condition')) activeChips.push({ key: 'condition', label: `${lang === 'fr' ? 'État' : 'Condition'}: ${getConditionLabel(getParam('condition'), lang)}` });
  if (getParam('fuel_type')) activeChips.push({ key: 'fuel_type', label: `${lang === 'fr' ? 'Carburant' : 'Fuel'}: ${getFuelLabel(getParam('fuel_type'), lang)}` });
  if (getParam('transmission')) activeChips.push({ key: 'transmission', label: `${lang === 'fr' ? 'Boîte' : 'Gearbox'}: ${getTransmissionLabel(getParam('transmission'), lang)}` });
  if (getParam('price_max')) activeChips.push({ key: 'price_max', label: `${lang === 'fr' ? 'Prix max' : 'Max price'}: ${formatFcfa(Number(getParam('price_max')))}` });
  if (getParam('color')) activeChips.push({ key: 'color', label: `${lang === 'fr' ? 'Couleur' : 'Color'}: ${getParam('color')}` });
  if (getParam('feature')) activeChips.push({ key: 'feature', label: getParam('feature') });
  if (getParam('ev')) activeChips.push({ key: 'ev', label: 'Électrique / Hybride' });

  const formattedTotal = new Intl.NumberFormat('fr-FR').format(total);

  return (
    <div className="bg-[#121316] pb-14 text-gray-100">
      {/* Top Hero Banner (exact mobile.de search header style) */}
      <section className="relative h-56 w-full overflow-hidden sm:h-64">
        <img
          src="https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1600&q=80"
          alt="MboaAuto"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#121316]/85 via-[#121316]/45 to-transparent" />
        <div className="relative mx-auto flex h-full max-w-[1140px] flex-col justify-center px-4 sm:px-6">
          <h2 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            {lang === 'fr' ? 'Sois mobile.' : 'Go mobile.'}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-gray-100 sm:text-base">
            {lang === 'fr'
              ? 'Trouve ce qu’il te faut sur le plus grand marché automobile du Cameroun.'
              : 'Find what’s best for you on Cameroon’s biggest vehicle marketplace.'}
          </p>
        </div>
      </section>

      {/* Breadcrumb + Share / Reset */}
      <div className="mx-auto flex max-w-[1140px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-gray-400 sm:px-6">
        <nav className="flex flex-wrap items-center gap-1.5">
          <Link to="/" className="hover:text-white">
            {lang === 'fr' ? 'Page de démarrage' : 'Home'}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span>{lang === 'fr' ? 'Mes critères de recherche' : 'My search criteria'}</span>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-gray-200">
            {formattedTotal} {lang === 'fr' ? 'résultats' : 'results'}
          </span>
        </nav>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1.5 font-medium text-gray-200 transition hover:text-white"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>
              {copiedMsg
                ? lang === 'fr'
                  ? 'Lien copié !'
                  : 'Link copied!'
                : lang === 'fr'
                  ? 'Partager la recherche'
                  : 'Share search'}
            </span>
          </button>
          <button
            type="button"
            onClick={resetFilters}
            className="flex items-center gap-1.5 font-medium text-gray-200 transition hover:text-[#FA3C00]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{lang === 'fr' ? 'Réinitialiser les filtres' : 'Reset filters'}</span>
          </button>
        </div>
      </div>

      {/* Main 2-column layout */}
      <div className="mx-auto grid max-w-[1140px] gap-5 px-4 sm:px-6 lg:grid-cols-[270px_1fr]">
        {/* Mobile filter toggle */}
        <div className="flex items-center justify-between lg:hidden">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((o) => !o)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#2B2D35] bg-[#1C1D22] px-4 py-2 text-xs font-bold text-white"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#FA3C00]" />
            <span>
              {mobileFiltersOpen
                ? lang === 'fr'
                  ? 'Masquer les filtres'
                  : 'Hide filters'
                : lang === 'fr'
                  ? `Filtres${activeChips.length ? ` (${activeChips.length})` : ''}`
                  : `Filters${activeChips.length ? ` (${activeChips.length})` : ''}`}
            </span>
          </button>
          <span className="text-xs text-gray-400">
            {formattedTotal} {lang === 'fr' ? 'résultats' : 'results'}
          </span>
        </div>

        {/* LEFT SIDEBAR */}
        <aside className={`${mobileFiltersOpen ? 'block' : 'hidden'} h-fit space-y-4 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 text-xs lg:block`}>
          <button
            type="button"
            onClick={() => navigate(`/recherche-detaillee?${searchParams.toString()}`)}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-[#7C5DFA] py-2 text-xs font-semibold text-white transition hover:bg-[#7C5DFA]/15"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{lang === 'fr' ? 'Plus de filtres' : 'More filters'}</span>
          </button>

          {/* Catégorie / Type de véhicule */}
          <div className="border-b border-[#2B2D35] pb-3">
            <p className="font-bold text-white">{lang === 'fr' ? 'Catégorie' : 'Category'}</p>
            <select
              value={getParam('vehicle_type')}
              onChange={(e) => updateFilter('vehicle_type', e.target.value)}
              className="mt-2 w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2.5 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none"
            >
              <option value="">{lang === 'fr' ? 'Tous les véhicules' : 'All vehicles'}</option>
              <option value="car">{lang === 'fr' ? 'Voitures' : 'Cars'}</option>
              <option value="pickup">4x4 / Pick-up</option>
              <option value="moto">Motos</option>
              <option value="utility">{lang === 'fr' ? 'Utilitaires' : 'Utility'}</option>
              <option value="camper">{lang === 'fr' ? 'Camping-cars' : 'Campers'}</option>
              <option value="heavy_machinery">{lang === 'fr' ? 'Engins lourds' : 'Heavy machinery'}</option>
            </select>
            {getParam('vehicle_type') === 'heavy_machinery' && meta?.heavy_machinery_body_types && (
              <select
                value={getParam('body_type')}
                onChange={(e) => updateFilter('body_type', e.target.value)}
                className="mt-2 w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2.5 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none"
              >
                <option value="">{lang === 'fr' ? "Tous types d'engins" : 'All machinery types'}</option>
                {meta.heavy_machinery_body_types.map((bt) => (
                  <option key={bt.value} value={bt.value}>
                    {lang === 'fr' ? bt.label_fr : bt.label_en}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Type d'annonce (Vente / Location) */}
          <div className="border-b border-[#2B2D35] pb-3">
            <p className="font-bold text-white">{lang === 'fr' ? 'Type d’annonce' : 'Listing type'}</p>
            <select
              value={getParam('listing_type')}
              onChange={(e) => updateFilter('listing_type', e.target.value)}
              className="mt-2 w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2.5 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none"
            >
              <option value="">{lang === 'fr' ? 'Tous (Vente & Location)' : 'All (Sale & Rent)'}</option>
              <option value="sale">{lang === 'fr' ? 'À vendre' : 'For sale'}</option>
              <option value="rent">{lang === 'fr' ? 'À louer' : 'For rent'}</option>
            </select>
          </div>

          {/* État */}
          <div className="border-b border-[#2B2D35] pb-3">
            <p className="font-bold text-white">{lang === 'fr' ? 'État' : 'Condition'}</p>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-gray-300">
                {getParam('condition')
                  ? getConditionLabel(getParam('condition'), lang)
                  : lang === 'fr'
                    ? 'Tous'
                    : 'All'}
              </span>
              <button
                type="button"
                onClick={() => toggleSection('condition')}
                className="font-medium text-[#FA3C00] hover:underline"
              >
                {openSections.condition
                  ? lang === 'fr'
                    ? 'fermer'
                    : 'close'
                  : lang === 'fr'
                    ? 'changer'
                    : 'change'}
              </button>
            </div>
            {openSections.condition && (
              <select
                value={getParam('condition')}
                onChange={(e) => updateFilter('condition', e.target.value)}
                className="mt-2 w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2.5 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none"
              >
                <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                {meta?.conditions.map((c) => (
                  <option key={c.value} value={c.value}>
                    {lang === 'fr' ? c.label_fr : c.label_en}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Marque, modèle, version */}
          <div className="border-b border-[#2B2D35] pb-3">
            <p className="font-bold text-white">
              {lang === 'fr' ? 'Marque, modèle, version' : 'Make, model, variant'}
            </p>
            <div className="mt-1 flex items-center justify-between">
              <span className="truncate pr-2 text-gray-300">
                {selectedBrand
                  ? `${selectedBrand.name}${selectedModel ? ` ${selectedModel.name}` : ''}`
                  : lang === 'fr'
                    ? 'Tous'
                    : 'All'}
              </span>
              <button
                type="button"
                onClick={() => toggleSection('make')}
                className="shrink-0 font-medium text-[#FA3C00] hover:underline"
              >
                {openSections.make
                  ? lang === 'fr'
                    ? 'fermer'
                    : 'close'
                  : lang === 'fr'
                    ? 'changer'
                    : 'change'}
              </button>
            </div>
            {(openSections.make || Boolean(selectedBrand)) && (
              <div className="mt-2 space-y-2">
                <SearchableSelect
                  value={getParam('brand_id')}
                  onChange={(val) => updateFilter('brand_id', val)}
                  options={(meta?.brands ?? []).map((b) => ({ value: String(b.id), label: b.name }))}
                  placeholder={lang === 'fr' ? 'Toutes marques' : 'All makes'}
                  searchPlaceholder={lang === 'fr' ? 'Rechercher une marque...' : 'Search make...'}
                  emptyLabel={lang === 'fr' ? 'Toutes marques' : 'All makes'}
                  noResultsLabel={lang === 'fr' ? 'Aucun résultat' : 'No results'}
                  className="w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2.5 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none"
                />
                <SearchableSelect
                  value={getParam('car_model_id')}
                  onChange={(val) => updateFilter('car_model_id', val)}
                  disabled={!getParam('brand_id')}
                  options={models.map((m) => ({ value: String(m.id), label: m.name }))}
                  placeholder={lang === 'fr' ? 'Tous modèles' : 'All models'}
                  searchPlaceholder={lang === 'fr' ? 'Rechercher un modèle...' : 'Search model...'}
                  emptyLabel={lang === 'fr' ? 'Tous modèles' : 'All models'}
                  noResultsLabel={lang === 'fr' ? 'Aucun résultat' : 'No results'}
                  className="w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2.5 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Prix */}
          <div>
            <p className="mb-1.5 font-bold text-white">{lang === 'fr' ? 'Prix' : 'Price'}</p>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={getParam('price_min')}
                onChange={(e) => updateFilter('price_min', e.target.value)}
                className="w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2 py-2 text-xs text-gray-200 focus:border-[#FA3C00] focus:outline-none"
              >
                <option value="">de</option>
                <option value="2000000">2 000 000</option>
                <option value="4000000">4 000 000</option>
                <option value="6000000">6 000 000</option>
                <option value="10000000">10 000 000</option>
                <option value="15000000">15 000 000</option>
              </select>
              <select
                value={getParam('price_max')}
                onChange={(e) => updateFilter('price_max', e.target.value)}
                className="w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2 py-2 text-xs text-gray-200 focus:border-[#FA3C00] focus:outline-none"
              >
                <option value="">max.</option>
                <option value="5000000">5 000 000</option>
                <option value="8000000">8 000 000</option>
                <option value="12000000">12 000 000</option>
                <option value="20000000">20 000 000</option>
                <option value="35000000">35 000 000</option>
              </select>
            </div>
          </div>

          {/* Première immatriculation */}
          <div>
            <p className="mb-1.5 font-bold text-white">
              {lang === 'fr' ? 'Première immatriculation' : 'First registration'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={getParam('year_min')}
                onChange={(e) => updateFilter('year_min', e.target.value)}
                className="w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2 py-2 text-xs text-gray-200 focus:border-[#FA3C00] focus:outline-none"
              >
                <option value="">de</option>
                {getYearOptions(new Date().getFullYear(), 1900).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <select
                value={getParam('year_max')}
                onChange={(e) => updateFilter('year_max', e.target.value)}
                className="w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2 py-2 text-xs text-gray-200 focus:border-[#FA3C00] focus:outline-none"
              >
                <option value="">max.</option>
                {getYearOptions(new Date().getFullYear(), 1900).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Kilométrage */}
          <div>
            <p className="mb-1.5 font-bold text-white">{lang === 'fr' ? 'Kilométrage' : 'Mileage'}</p>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={getParam('mileage_min')}
                onChange={(e) => updateFilter('mileage_min', e.target.value)}
                className="w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2 py-2 text-xs text-gray-200 focus:border-[#FA3C00] focus:outline-none"
              >
                <option value="">de</option>
                <option value="10000">10 000 km</option>
                <option value="50000">50 000 km</option>
                <option value="100000">100 000 km</option>
              </select>
              <select
                value={getParam('mileage_max')}
                onChange={(e) => updateFilter('mileage_max', e.target.value)}
                className="w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2 py-2 text-xs text-gray-200 focus:border-[#FA3C00] focus:outline-none"
              >
                <option value="">max.</option>
                <option value="50000">50 000 km</option>
                <option value="80000">80 000 km</option>
                <option value="120000">120 000 km</option>
                <option value="180000">180 000 km</option>
              </select>
            </div>
          </div>

          {/* Orange CTA: X Offres */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 280, behavior: 'smooth' })}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-[#FA3C00] py-2.5 text-sm font-bold text-white transition hover:bg-[#D93400]"
          >
            <Search className="h-4 w-4" />
            <span>
              {formattedTotal} {lang === 'fr' ? 'Offres' : 'Offers'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleSaveSearch}
            className="block w-full text-center text-xs font-medium text-[#FA3C00] hover:underline"
          >
            {savedMsg || (lang === 'fr' ? 'Sauvegarder la recherche' : 'Save search')}
          </button>

          {/* Localisation, Carburant, Puissance, Type, EV, Transmission */}
          <div className="space-y-3 border-t border-[#2B2D35] pt-3">
            {/* Localisation */}
            <div>
              <p className="font-bold text-white">{lang === 'fr' ? 'Localisation' : 'Location'}</p>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-gray-300">{getParam('city') || (lang === 'fr' ? 'Tous' : 'All')}</span>
                <button
                  type="button"
                  onClick={() => toggleSection('city')}
                  className="font-medium text-[#FA3C00] hover:underline"
                >
                  {openSections.city ? (lang === 'fr' ? 'fermer' : 'close') : lang === 'fr' ? 'changer' : 'change'}
                </button>
              </div>
              {openSections.city && (
                <select
                  value={getParam('city')}
                  onChange={(e) => updateFilter('city', e.target.value)}
                  className="mt-2 w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2.5 py-2 text-xs text-white"
                >
                  <option value="">{lang === 'fr' ? 'Tout le Cameroun' : 'All Cameroon'}</option>
                  {meta?.cities.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.count})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Carburant */}
            <div>
              <p className="font-bold text-white">{lang === 'fr' ? 'Carburant' : 'Fuel'}</p>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-gray-300">
                  {getParam('fuel_type') ? getFuelLabel(getParam('fuel_type'), lang) : lang === 'fr' ? 'Tous' : 'All'}
                </span>
                <button
                  type="button"
                  onClick={() => toggleSection('fuel')}
                  className="font-medium text-[#FA3C00] hover:underline"
                >
                  {openSections.fuel ? (lang === 'fr' ? 'fermer' : 'close') : lang === 'fr' ? 'changer' : 'change'}
                </button>
              </div>
              {openSections.fuel && (
                <select
                  value={getParam('fuel_type')}
                  onChange={(e) => updateFilter('fuel_type', e.target.value)}
                  className="mt-2 w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2.5 py-2 text-xs text-white"
                >
                  <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                  {meta?.fuel_types.map((f) => (
                    <option key={f.value} value={f.value}>
                      {lang === 'fr' ? f.label_fr : f.label_en}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Puissance */}
            <div>
              <p className="font-bold text-white">{lang === 'fr' ? 'Puissance' : 'Power'}</p>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-gray-300">
                  {getParam('power_min') ? `>= ${getParam('power_min')} Ch` : lang === 'fr' ? 'Tous' : 'All'}
                </span>
                <button
                  type="button"
                  onClick={() => toggleSection('power')}
                  className="font-medium text-[#FA3C00] hover:underline"
                >
                  {openSections.power ? (lang === 'fr' ? 'fermer' : 'close') : lang === 'fr' ? 'changer' : 'change'}
                </button>
              </div>
              {openSections.power && (
                <select
                  value={getParam('power_min')}
                  onChange={(e) => updateFilter('power_min', e.target.value)}
                  className="mt-2 w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2.5 py-2 text-xs text-white"
                >
                  <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                  <option value="100">100+ Ch</option>
                  <option value="150">150+ Ch</option>
                  <option value="200">200+ Ch</option>
                  <option value="250">250+ Ch</option>
                </select>
              )}
            </div>

            {/* Type de véhicule */}
            <div>
              <p className="font-bold text-white">{lang === 'fr' ? 'Type de véhicule' : 'Body type'}</p>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-gray-300">{getParam('body_type') || (lang === 'fr' ? 'Tous' : 'All')}</span>
                <button
                  type="button"
                  onClick={() => toggleSection('body')}
                  className="font-medium text-[#FA3C00] hover:underline"
                >
                  {openSections.body ? (lang === 'fr' ? 'fermer' : 'close') : lang === 'fr' ? 'changer' : 'change'}
                </button>
              </div>
              {openSections.body && (
                <select
                  value={getParam('body_type')}
                  onChange={(e) => updateFilter('body_type', e.target.value)}
                  className="mt-2 w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2.5 py-2 text-xs text-white"
                >
                  <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                  {meta?.body_types.map((bt) => (
                    <option key={bt.value} value={bt.value}>
                      {lang === 'fr' ? bt.label_fr : bt.label_en}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* EV */}
            <div>
              <p className="font-bold text-white">EV</p>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-gray-300">{getParam('ev') === '1' ? 'Électrique / Hybride' : lang === 'fr' ? 'Tous' : 'All'}</span>
                <button
                  type="button"
                  onClick={() => updateFilter('ev', getParam('ev') === '1' ? '' : '1')}
                  className="font-medium text-[#FA3C00] hover:underline"
                >
                  {lang === 'fr' ? 'changer' : 'change'}
                </button>
              </div>
            </div>

            {/* Transmission */}
            <div>
              <p className="font-bold text-white">{lang === 'fr' ? 'Transmission' : 'Transmission'}</p>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-gray-300">
                  {getParam('transmission')
                    ? getTransmissionLabel(getParam('transmission'), lang)
                    : lang === 'fr'
                      ? 'Tous'
                      : 'All'}
                </span>
                <button
                  type="button"
                  onClick={() => toggleSection('trans')}
                  className="font-medium text-[#FA3C00] hover:underline"
                >
                  {openSections.trans ? (lang === 'fr' ? 'fermer' : 'close') : lang === 'fr' ? 'changer' : 'change'}
                </button>
              </div>
              {openSections.trans && (
                <select
                  value={getParam('transmission')}
                  onChange={(e) => updateFilter('transmission', e.target.value)}
                  className="mt-2 w-full rounded-md border border-[#2B2D35] bg-[#131418] px-2.5 py-2 text-xs text-white"
                >
                  <option value="">{lang === 'fr' ? 'Toutes' : 'All'}</option>
                  {meta?.transmissions.map((t) => (
                    <option key={t.value} value={t.value}>
                      {lang === 'fr' ? t.label_fr : t.label_en}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Couleur extérieure */}
          <div className="border-t border-[#2B2D35] pt-3">
            <p className="mb-2.5 font-bold text-white">
              {lang === 'fr' ? 'Couleur extérieure' : 'Exterior colour'}
            </p>
            <div className="grid grid-cols-5 gap-2">
              {COLOR_SWATCHES.map((c) => {
                const active = getParam('color').toLowerCase() === c.name.toLowerCase();
                return (
                  <button
                    key={c.name}
                    type="button"
                    title={c.name}
                    onClick={() => updateFilter('color', active ? '' : c.name)}
                    className={`h-8 w-full rounded-md border transition ${
                      active ? 'ring-2 ring-[#FA3C00] ring-offset-2 ring-offset-[#1C1D22]' : 'border-[#3A3D47]'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
            <div className="mt-3 space-y-1.5 text-gray-300">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={getParam('color').toLowerCase() === 'métallisé'}
                  onChange={(e) => updateFilter('color', e.target.checked ? 'Métallisé' : '')}
                  className="rounded border-[#3A3D47] bg-[#131418] accent-[#7C5DFA]"
                />
                <span>Métallisé</span>
              </label>
            </div>
          </div>

          {/* Label constructeur */}
          <div className="border-t border-[#2B2D35] pt-3">
            <p className="mb-2 font-bold text-white">
              {lang === 'fr' ? 'Label constructeur' : 'Verified seller'}
            </p>
            <label className="flex cursor-pointer items-center gap-2 text-gray-300">
              <input
                type="checkbox"
                checked={getParam('verified') === '1'}
                onChange={(e) => updateFilter('verified', e.target.checked ? '1' : '')}
                className="rounded border-[#3A3D47] bg-[#131418] accent-[#7C5DFA]"
              />
              <span>{lang === 'fr' ? 'Vendeurs certifiés uniquement' : 'Certified sellers only'}</span>
            </label>
          </div>

          {/* Climatisation */}
          <div className="border-t border-[#2B2D35] pt-3">
            <p className="mb-2 font-bold text-white">{lang === 'fr' ? 'Climatisation' : 'Air conditioning'}</p>
            <div className="space-y-1.5 text-gray-300">
              {[
                { val: '', label: lang === 'fr' ? 'Tous' : 'All' },
                { val: 'Climatisation automatique', label: lang === 'fr' ? 'Climatisation automatique' : 'Automatic climate' },
                { val: 'Climatisation', label: lang === 'fr' ? 'Climatisation manuelle ou automatique' : 'Manual or automatic' },
              ].map((opt) => (
                <label key={opt.label} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="ac-filter"
                    checked={getParam('feature') === opt.val}
                    onChange={() => updateFilter('feature', opt.val)}
                    className="accent-[#7C5DFA]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Caractéristiques */}
          <div className="border-t border-[#2B2D35] pt-3">
              <p className="mb-2 font-bold text-white">{lang === 'fr' ? 'Caractéristiques' : 'Features'}</p>
              <div className="space-y-1.5 text-gray-300">
                {(showAllFeatures ? FEATURE_OPTIONS : FEATURE_OPTIONS.slice(0, 6)).map((feat) => (
                  <label key={feat} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={getParam('feature') === feat}
                      onChange={(e) => updateFilter('feature', e.target.checked ? feat : '')}
                      className="rounded border-[#3A3D47] bg-[#131418] accent-[#7C5DFA]"
                    />
                    <span>{feat}</span>
                  </label>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowAllFeatures((v) => !v)}
                className="mt-2 font-medium text-[#FA3C00] hover:underline"
              >
                {showAllFeatures ? (lang === 'fr' ? 'Moins...' : 'Less...') : 'Plus...'}
              </button>
            </div>

          {/* Vendeur */}
          <div className="border-t border-[#2B2D35] pt-3">
            <p className="mb-2 font-bold text-white">{lang === 'fr' ? 'Vendeur' : 'Seller'}</p>
            <div className="space-y-1.5 text-gray-300">
              {[
                { val: '', label: lang === 'fr' ? 'Tous' : 'All' },
                { val: 'concessionnaire', label: lang === 'fr' ? 'Concessionnaire' : 'Dealer' },
                { val: 'particulier', label: lang === 'fr' ? 'Particulier' : 'Private' },
              ].map((s) => (
                <label key={s.label} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="seller-filter"
                    checked={getParam('account_type') === s.val}
                    onChange={() => updateFilter('account_type', s.val)}
                    className="accent-[#7C5DFA]"
                  />
                  <span>{s.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Estimation du professionnel */}
          <div className="border-t border-[#2B2D35] pt-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="font-bold text-white">
                {lang === 'fr' ? 'Estimation du professionnel' : 'Dealer rating'}
              </p>
              <Info className="h-3.5 w-3.5 text-gray-400" />
            </div>
            <div className="space-y-1.5 text-gray-300">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="dealer-rating"
                  checked={getParam('verified') === ''}
                  onChange={() => updateFilter('verified', '')}
                  className="accent-[#7C5DFA]"
                />
                <span>{lang === 'fr' ? 'Tous' : 'All'}</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="dealer-rating"
                  checked={getParam('verified') === '1'}
                  onChange={() => updateFilter('verified', '1')}
                  className="accent-[#7C5DFA]"
                />
                <span>{lang === 'fr' ? 'à partir de' : 'from'}</span>
                <span className="flex items-center text-amber-400">
                  {[1, 2, 3, 4].map((i) => (
                    <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
                  ))}
                  <Star className="h-3 w-3 text-gray-500" />
                </span>
              </label>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/recherche-detaillee?${searchParams.toString()}`)}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-[#7C5DFA] py-2 text-xs font-semibold text-white transition hover:bg-[#7C5DFA]/15"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{lang === 'fr' ? 'Plus de filtres' : 'More filters'}</span>
          </button>
        </aside>

        {/* RIGHT RESULTS COLUMN */}
        <div className="space-y-4">
          {/* Top Results Header Card */}
          <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-5">
            <h1 className="text-xl font-extrabold text-white sm:text-2xl">
              {loading
                ? lang === 'fr'
                  ? 'Recherche en cours...'
                  : 'Searching...'
                : `${formattedTotal} ${lang === 'fr' ? 'Offres' : 'Offers'}`}
            </h1>

            {/* Smart Search Bar */}
            <form
              onSubmit={handleAiSubmit}
              className="mt-3 flex items-center gap-2 rounded-lg border border-[#353742] bg-[#131418] p-1.5 pl-3 focus-within:border-[#7C5DFA]"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-gray-400" />
              <input
                type="text"
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                placeholder={
                  lang === 'fr'
                    ? 'Radar de recul, Toyota Prado, Douala...'
                    : 'Rear camera, Toyota Prado, Douala...'
                }
                className="w-full bg-transparent text-sm italic text-white placeholder-gray-400 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Rechercher"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#7C5DFA] text-white transition hover:bg-[#6A48F0]"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Active Filter Chips */}
            {activeChips.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => updateFilter(chip.key, '')}
                    className="flex items-center gap-1.5 rounded-md border border-[#353742] bg-[#25262E] px-2.5 py-1 text-xs text-gray-200 transition hover:border-[#FA3C00]"
                  >
                    <span>{chip.label}</span>
                    <X className="h-3.5 w-3.5 text-gray-400" />
                  </button>
                ))}
              </div>
            )}

            {/* Sort & Save Row */}
            <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Trier par' : 'Sort by'}
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={getParam('sort')}
                    onChange={(e) => updateFilter('sort', e.target.value)}
                    className="min-w-[230px] rounded-md border border-[#353742] bg-[#131418] px-3 py-2 text-xs font-medium text-white focus:border-[#FA3C00] focus:outline-none"
                  >
                    <option value="">{lang === 'fr' ? 'Triage standard' : 'Standard sort'}</option>
                    <option value="price_asc">{lang === 'fr' ? 'Prix croissant' : 'Price: low to high'}</option>
                    <option value="price_desc">{lang === 'fr' ? 'Prix décroissant' : 'Price: high to low'}</option>
                    <option value="year_desc">{lang === 'fr' ? 'Plus récents' : 'Newest year'}</option>
                    <option value="mileage_asc">{lang === 'fr' ? 'Kilométrage croissant' : 'Lowest mileage'}</option>
                  </select>
                  <Info className="h-4 w-4 text-gray-400" />
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveSearch}
                className="flex items-center gap-2 rounded-md bg-[#FA3C00] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#D93400]"
              >
                <Star className="h-4 w-4" />
                <span>{savedMsg || (lang === 'fr' ? 'Sauvegarder la recherche' : 'Save search')}</span>
              </button>
            </div>
          </div>

          {/* Results List */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-52 animate-pulse rounded-xl border border-[#2B2D35] bg-[#1C1D22]"
                />
              ))}
            </div>
          ) : vehicles.length === 0 ? (
            <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-10 text-center">
              <p className="text-base font-bold text-white">
                {lang === 'fr'
                  ? 'Aucun véhicule ne correspond à vos critères.'
                  : 'No vehicles match your filters.'}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-md bg-[#FA3C00] px-5 py-2 text-sm font-bold text-white hover:bg-[#D93400]"
              >
                {lang === 'fr' ? 'Voir toutes les annonces' : 'Show all listings'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {vehicles.map((v) => (
                <VehicleCard key={v.id} vehicle={v} layout="row" />
              ))}
            </div>
          )}

          {/* Bottom Summary Bar (matching mobile.de sticky/mid-list bar) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2B2D35] bg-[#1C1D22] px-5 py-3.5">
            <span className="text-sm font-extrabold text-white">
              {formattedTotal} {lang === 'fr' ? 'résultats' : 'results'}
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(`/recherche-detaillee?${searchParams.toString()}`)}
                className="flex items-center gap-2 rounded-md border border-[#7C5DFA] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#7C5DFA]/15"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{lang === 'fr' ? 'Plus de filtres' : 'More filters'}</span>
              </button>
              <button
                type="button"
                onClick={handleSaveSearch}
                className="flex items-center gap-2 rounded-md bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#D93400]"
              >
                <Star className="h-3.5 w-3.5" />
                <span>{savedMsg || (lang === 'fr' ? 'Sauvegarder la recherche' : 'Save search')}</span>
              </button>
            </div>
          </div>

          {/* Pagination */}
          {lastPage > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              {Array.from({ length: lastPage }, (_, idx) => idx + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setPage(p);
                    window.scrollTo({ top: 240, behavior: 'smooth' });
                  }}
                  className={`h-9 min-w-9 rounded-md px-3 text-sm font-bold transition ${
                    page === p
                      ? 'bg-[#FA3C00] text-white'
                      : 'border border-[#2B2D35] bg-[#1C1D22] text-gray-200 hover:border-[#FA3C00]'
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
