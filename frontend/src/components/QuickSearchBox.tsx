import { Bike, Car, RotateCcw, Search, SlidersHorizontal, Sparkles, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

const PRICE_PRESETS = [
  { value: '3000000', label: '3 000 000 FCFA' },
  { value: '5000000', label: '5 000 000 FCFA' },
  { value: '8000000', label: '8 000 000 FCFA' },
  { value: '10000000', label: '10 000 000 FCFA' },
  { value: '15000000', label: '15 000 000 FCFA' },
  { value: '20000000', label: '20 000 000 FCFA' },
  { value: '30000000', label: '30 000 000 FCFA' },
];

export function QuickSearchBox() {
  const { lang, meta } = useApp();
  const navigate = useNavigate();

  const [vehicleType, setVehicleType] = useState<'car' | 'pickup' | 'moto' | 'utility'>('car');
  const [bodyType, setBodyType] = useState('');
  const [brandId, setBrandId] = useState('');
  const [carModelId, setCarModelId] = useState('');
  const [yearMin, setYearMin] = useState('');
  const [mileageMax, setMileageMax] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [city, setCity] = useState('');
  const [matchingCount, setMatchingCount] = useState<number | null>(null);

  const selectedBrand = meta?.brands.find((b) => String(b.id) === brandId);
  const models = selectedBrand?.car_models ?? [];

  useEffect(() => {
    const params = new URLSearchParams();
    params.set('vehicle_type', vehicleType);
    if (bodyType) params.set('body_type', bodyType);
    if (brandId) params.set('brand_id', brandId);
    if (carModelId) params.set('car_model_id', carModelId);
    if (yearMin) params.set('year_min', yearMin);
    if (mileageMax) params.set('mileage_max', mileageMax);
    if (priceMax) params.set('price_max', priceMax);
    if (city) params.set('city', city);
    params.set('per_page', '1');

    apiRequest<{ total: number }>(`/vehicles?${params.toString()}`)
      .then((res) => setMatchingCount(res.total))
      .catch(() => {});
  }, [vehicleType, bodyType, brandId, carModelId, yearMin, mileageMax, priceMax, city]);

  const handleReset = () => {
    setBodyType('');
    setBrandId('');
    setCarModelId('');
    setYearMin('');
    setMileageMax('');
    setPriceMax('');
    setCity('');
  };

  const buildParams = () => {
    const params = new URLSearchParams();
    params.set('vehicle_type', vehicleType);
    if (bodyType) params.set('body_type', bodyType);
    if (brandId) params.set('brand_id', brandId);
    if (carModelId) params.set('car_model_id', carModelId);
    if (yearMin) params.set('year_min', yearMin);
    if (mileageMax) params.set('mileage_max', mileageMax);
    if (priceMax) params.set('price_max', priceMax);
    if (city) params.set('city', city);
    return params;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/recherche?${buildParams().toString()}`);
  };

  const segments = [
    { id: 'car' as const, label: lang === 'fr' ? 'Voitures' : 'Cars', icon: Car },
    { id: 'moto' as const, label: lang === 'fr' ? 'Motos' : 'Motorbikes', icon: Bike },
    { id: 'pickup' as const, label: '4x4 / Pick-up', icon: Truck },
    { id: 'utility' as const, label: lang === 'fr' ? 'Utilitaires' : 'Trucks', icon: Truck },
  ];

  const selectClass =
    'w-full rounded-md border border-[#3B3E47] bg-[#1C1D22] px-3 py-2 text-sm text-gray-100 focus:border-[#FA3C00] focus:outline-none';

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-[#2B2D35] bg-[#1C1D22] shadow-lg md:flex-row">
      {/* Segments verticaux à gauche façon mobile.de dark */}
      <div
        role="tablist"
        aria-label="Catégories de véhicules"
        className="flex border-b border-[#2B2D35] md:w-[74px] md:flex-col md:border-b-0 md:border-r"
      >
        {segments.map((seg) => {
          const Icon = seg.icon;
          const active = vehicleType === seg.id;
          return (
            <button
              key={seg.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setVehicleType(seg.id)}
              title={seg.label}
              className={`flex flex-1 items-center justify-center border-b-2 py-3.5 transition md:border-b-0 md:border-l-[3px] md:py-5 ${
                active
                  ? 'border-[#FA3C00] bg-[#25262D] text-[#FA3C00]'
                  : 'border-transparent text-gray-400 hover:bg-[#23242A] hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5" />
            </button>
          );
        })}
      </div>

      {/* Grille 2 lignes x 4 colonnes */}
      <form onSubmit={handleSubmit} className="flex-1 p-5 sm:p-6">
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-300">
              {lang === 'fr' ? 'Catégorie' : 'Category'}
            </label>
            <select value={bodyType} onChange={(e) => setBodyType(e.target.value)} className={selectClass}>
              <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
              {meta?.body_types.map((b) => (
                <option key={b.value} value={b.value}>
                  {lang === 'fr' ? b.label_fr : b.label_en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-300">
              {lang === 'fr' ? 'Marque' : 'Make'}
            </label>
            <select
              value={brandId}
              onChange={(e) => {
                setBrandId(e.target.value);
                setCarModelId('');
              }}
              className={selectClass}
            >
              <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
              {meta?.brands.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-300">
              {lang === 'fr' ? 'Modèle' : 'Model'}
            </label>
            <select
              value={carModelId}
              onChange={(e) => setCarModelId(e.target.value)}
              disabled={!brandId}
              className={`${selectClass} disabled:opacity-50`}
            >
              <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
              {models.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-300">
              {lang === 'fr' ? 'Année minimum' : 'Min. year'}
            </label>
            <select value={yearMin} onChange={(e) => setYearMin(e.target.value)} className={selectClass}>
              <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
              {[2024, 2022, 2020, 2018, 2016, 2014, 2010].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-300">
              {lang === 'fr' ? 'Kilométrage max.' : 'Max mileage'}
            </label>
            <select value={mileageMax} onChange={(e) => setMileageMax(e.target.value)} className={selectClass}>
              <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
              {[20000, 50000, 80000, 100000, 150000, 200000].map((km) => (
                <option key={km} value={km}>{new Intl.NumberFormat('fr-FR').format(km)} km</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-300">
              {lang === 'fr' ? 'Prix max.' : 'Max price'}
            </label>
            <select value={priceMax} onChange={(e) => setPriceMax(e.target.value)} className={selectClass}>
              <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
              {PRICE_PRESETS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-300">
              {lang === 'fr' ? 'Ville' : 'City'}
            </label>
            <select value={city} onChange={(e) => setCity(e.target.value)} className={selectClass}>
              <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
              {meta?.cities.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#FA3C00] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#D93400]"
            >
              <Search className="h-4 w-4" />
              <span>
                {matchingCount ?? meta?.total_active ?? 0} {lang === 'fr' ? 'Offres' : 'Offers'}
              </span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-5 text-xs text-gray-300">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 font-medium hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{lang === 'fr' ? 'Réinitialiser' : 'Reset'}</span>
          </button>

          <Link to={`/recherche-detaillee?${buildParams().toString()}`} className="flex items-center gap-1.5 font-medium hover:text-white">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{lang === 'fr' ? 'Plus de filtres' : 'More filters'}</span>
          </Link>
        </div>
      </form>
    </div>
  );
}

export function HeroAiSearchBar() {
  const { lang } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(query.trim() ? `/recherche?q=${encodeURIComponent(query.trim())}` : '/recherche');
  };

  return (
    <div className="mx-auto max-w-[920px] rounded-2xl border border-[#2B2D35] bg-[#1C1D22] px-6 py-5 shadow-2xl">
      <p className="text-center text-base font-bold text-white sm:text-lg">
        {lang === 'fr'
          ? 'Des milliers de véhicules. Une simple recherche.'
          : 'Thousands of vehicles. One simple search.'}
      </p>
      <form onSubmit={onSubmit} className="mt-3.5 flex items-center gap-2 rounded-lg border border-[#3B3E47] bg-[#141519] px-3 py-1.5">
        <Sparkles className="h-4 w-4 shrink-0 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            lang === 'fr'
              ? "Toyota RAV4 jusqu'à 15 000 000 FCFA et 80 000 km à Douala"
              : 'Toyota RAV4 up to 15,000,000 FCFA and 80,000 km in Douala'
          }
          className="w-full bg-transparent py-1.5 text-sm italic text-gray-200 placeholder:text-gray-400 focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Rechercher"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#FA3C00] text-white transition hover:bg-[#D93400]"
        >
          <Search className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
