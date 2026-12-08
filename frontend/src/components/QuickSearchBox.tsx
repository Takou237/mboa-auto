import {
  Cog,
  Plug,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getYearOptions } from '../data/vehicleEquipmentCatalog';
import { apiRequest } from '../lib/api';
import { SearchableSelect } from './SearchableSelect';
import {
  BusSilhouetteIcon,
  CamperSilhouetteIcon,
  CarSilhouetteIcon,
  ExcavatorSilhouetteIcon,
  ForkliftSilhouetteIcon,
  MotoSilhouetteIcon,
  SemiTrailerSilhouetteIcon,
  SemiTruckSilhouetteIcon,
  TractorSilhouetteIcon,
  TrailerSilhouetteIcon,
  TruckSilhouetteIcon,
  VanSilhouetteIcon,
} from './MobileDeIcons';

const PRICE_PRESETS = [
  { value: '3000000', label: '3 000 000 FCFA' },
  { value: '5000000', label: '5 000 000 FCFA' },
  { value: '8000000', label: '8 000 000 FCFA' },
  { value: '10000000', label: '10 000 000 FCFA' },
  { value: '15000000', label: '15 000 000 FCFA' },
  { value: '20000000', label: '20 000 000 FCFA' },
  { value: '30000000', label: '30 000 000 FCFA' },
];

const UTILITY_SUBCATEGORIES = [
  { id: 'truck_over_75', fr: 'Camions plus de 7,5 t', en: 'Trucks over 7.5 t', icon: TruckSilhouetteIcon },
  { id: 'trailer', fr: 'Remorques', en: 'Trailers', icon: TrailerSilhouetteIcon },
  { id: 'van_under_75', fr: "Fourgonnettes jusqu'à 7,5 t", en: 'Vans up to 7.5 t', icon: VanSilhouetteIcon },
  { id: 'semi_truck', fr: 'Camions semi-remorques', en: 'Semi-trailer trucks', icon: SemiTruckSilhouetteIcon },
  { id: 'semi_trailer', fr: 'Semi-remorques', en: 'Semi-trailers', icon: SemiTrailerSilhouetteIcon },
  { id: 'bus', fr: 'Autobus', en: 'Buses', icon: BusSilhouetteIcon },
  { id: 'agri', fr: 'Véhicules agricoles', en: 'Agricultural vehicles', icon: TractorSilhouetteIcon },
  { id: 'construction', fr: 'Engins de chantier', en: 'Construction machines', icon: ExcavatorSilhouetteIcon },
  { id: 'forklift', fr: 'Chariots-élévateurs', en: 'Forklifts', icon: ForkliftSilhouetteIcon },
];

export function QuickSearchBox() {
  const { lang, meta } = useApp();
  const navigate = useNavigate();

  const [vehicleType, setVehicleType] = useState<'car' | 'moto' | 'pickup' | 'utility' | 'heavy_machinery' | 'spare_parts'>('car');
  const [listingType, setListingType] = useState<'' | 'sale' | 'rent'>('');
  const [bodyType, setBodyType] = useState('');
  const [brandId, setBrandId] = useState('');
  const [carModelId, setCarModelId] = useState('');
  const [yearMin, setYearMin] = useState('');
  const [mileageMax, setMileageMax] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [transmission, setTransmission] = useState('');
  const [city, setCity] = useState('');
  const [evOnly, setEvOnly] = useState(false);
  const [utilitySubcat, setUtilitySubcat] = useState<string | null>(null);
  const [priceMode, setPriceMode] = useState<'net' | 'brut'>('net');
  const [matchingCount, setMatchingCount] = useState<number | null>(null);

  // Spare parts filters
  const [partQuery, setPartQuery] = useState('');
  const [partCategory, setPartCategory] = useState('');
  const [partVehicleCat, setPartVehicleCat] = useState('');
  const [partBrand, setPartBrand] = useState('');
  const [partCondition, setPartCondition] = useState('');

  const selectedBrand = meta?.brands.find((b) => String(b.id) === brandId);
  const models = selectedBrand?.car_models ?? [];

  const buildParams = () => {
    const params = new URLSearchParams();
    params.set('vehicle_type', vehicleType);
    if (vehicleType === 'spare_parts') {
      if (partQuery.trim()) params.set('q', partQuery.trim());
      if (partCategory) params.set('category', partCategory);
      if (partVehicleCat) params.set('vehicle_category', partVehicleCat);
      if (partBrand) params.set('compatible_brand', partBrand);
      if (partCondition) params.set('condition', partCondition);
      if (priceMax) params.set('price_max', priceMax);
      if (city) params.set('city', city);
      return params;
    }
    if (listingType) params.set('listing_type', listingType);
    if (bodyType) params.set('body_type', bodyType);
    if (brandId) params.set('brand_id', brandId);
    if (carModelId) params.set('car_model_id', carModelId);
    if (yearMin) params.set('year_min', yearMin);
    if (mileageMax) params.set('mileage_max', mileageMax);
    if (priceMax) params.set('price_max', priceMax);
    if (transmission) params.set('transmission', transmission);
    if (city) params.set('city', city);
    if (evOnly) params.set('ev', '1');
    return params;
  };

  useEffect(() => {
    const params = buildParams();
    params.set('per_page', '1');

    if (vehicleType === 'spare_parts') {
      params.delete('vehicle_type');
      apiRequest<{ total: number }>(`/spare-parts?${params.toString()}`)
        .then((res) => setMatchingCount(res.total))
        .catch(() => {});
      return;
    }

    apiRequest<{ total: number }>(`/vehicles?${params.toString()}`)
      .then((res) => setMatchingCount(res.total))
      .catch(() => {});
  }, [vehicleType, listingType, bodyType, brandId, carModelId, yearMin, mileageMax, priceMax, transmission, city, evOnly, partQuery, partCategory, partVehicleCat, partBrand, partCondition]);

  const handleReset = () => {
    setListingType('');
    setBodyType('');
    setBrandId('');
    setCarModelId('');
    setYearMin('');
    setMileageMax('');
    setPriceMax('');
    setTransmission('');
    setCity('');
    setEvOnly(false);
    setPartQuery('');
    setPartCategory('');
    setPartVehicleCat('');
    setPartBrand('');
    setPartCondition('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = buildParams();
    if (vehicleType === 'spare_parts') {
      params.delete('vehicle_type');
      navigate(`/pieces-detachees?${params.toString()}`);
      return;
    }
    navigate(`/recherche?${params.toString()}`);
  };

  const selectedUtilityObj = UTILITY_SUBCATEGORIES.find((u) => u.id === utilitySubcat);

  const segments = [
    { id: 'car' as const, label: lang === 'fr' ? 'Voitures' : 'Cars', icon: CarSilhouetteIcon },
    { id: 'moto' as const, label: lang === 'fr' ? 'Motos' : 'Motorbikes', icon: MotoSilhouetteIcon },
    { id: 'pickup' as const, label: '4x4 / Pick-up', icon: CamperSilhouetteIcon },
    {
      id: 'utility' as const,
      label: lang === 'fr' ? 'Utilitaires' : 'Trucks',
      icon: selectedUtilityObj?.icon ?? TruckSilhouetteIcon,
    },
    {
      id: 'heavy_machinery' as const,
      label: lang === 'fr' ? 'Engins lourds' : 'Heavy equip.',
      icon: ExcavatorSilhouetteIcon,
    },
    {
      id: 'spare_parts' as const,
      label: lang === 'fr' ? 'Pièces détachées' : 'Spare parts',
      icon: ({ className }: { className?: string }) => <Cog className={className} />,
    },
  ];

  const selectClass =
    'w-full rounded-md border border-[#3B3E47] bg-[#1C1D22] px-3 py-2 text-sm text-gray-100 focus:border-[#FA3C00] focus:outline-none';

  const makeSelect = (
    <div>
      <label className="mb-1 block text-xs font-medium text-gray-300">
        {lang === 'fr' ? 'Marque' : 'Make'}
      </label>
      <SearchableSelect
        value={brandId}
        onChange={(val) => {
          setBrandId(val);
          setCarModelId('');
        }}
        options={(meta?.brands ?? []).map((b) => ({ value: String(b.id), label: b.name }))}
        placeholder={lang === 'fr' ? 'Toutes' : 'All'}
        searchPlaceholder={lang === 'fr' ? 'Rechercher une marque...' : 'Search make...'}
        emptyLabel={lang === 'fr' ? 'Toutes' : 'All'}
        noResultsLabel={lang === 'fr' ? 'Aucun résultat' : 'No results'}
        className={selectClass}
      />
    </div>
  );

  const modelSelect = (
    <div>
      <label className="mb-1 block text-xs font-medium text-gray-300">
        {lang === 'fr' ? 'Modèle' : 'Model'}
      </label>
      <SearchableSelect
        value={carModelId}
        onChange={setCarModelId}
        disabled={!brandId}
        options={models.map((m) => ({ value: String(m.id), label: m.name }))}
        placeholder={lang === 'fr' ? 'Tous' : 'All'}
        searchPlaceholder={lang === 'fr' ? 'Rechercher un modèle...' : 'Search model...'}
        emptyLabel={lang === 'fr' ? 'Tous' : 'All'}
        noResultsLabel={lang === 'fr' ? 'Aucun résultat' : 'No results'}
        className={selectClass}
      />
    </div>
  );

  const yearSelect = (
    <div>
      <label className="mb-1 block text-xs font-medium text-gray-300">
        {lang === 'fr' ? 'Année minimum' : 'Min. year'}
      </label>
      <select value={yearMin} onChange={(e) => setYearMin(e.target.value)} className={selectClass}>
        <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
        {getYearOptions(new Date().getFullYear(), 1900).map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </div>
  );

  const mileageSelect = (
    <div>
      <label className="mb-1 block text-xs font-medium text-gray-300">
        {lang === 'fr' ? 'Kilométrage max.' : 'Max mileage'}
      </label>
      <select value={mileageMax} onChange={(e) => setMileageMax(e.target.value)} className={selectClass}>
        <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
        {[20000, 50000, 80000, 100000, 150000, 200000].map((km) => (
          <option key={km} value={km}>
            {new Intl.NumberFormat('fr-FR').format(km)} km
          </option>
        ))}
      </select>
    </div>
  );

  const priceSelect = (
    <div>
      <label className="mb-1 block text-xs font-medium text-gray-300">
        {lang === 'fr' ? 'Prix max.' : 'Max price'}
      </label>
      <select value={priceMax} onChange={(e) => setPriceMax(e.target.value)} className={selectClass}>
        <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
        {PRICE_PRESETS.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
      </select>
    </div>
  );

  const citySelect = (
    <div>
      <label className="mb-1 block text-xs font-medium text-gray-300">
        {lang === 'fr' ? 'Ville' : 'City'}
      </label>
      <select value={city} onChange={(e) => setCity(e.target.value)} className={selectClass}>
        <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
        {meta?.cities.map((c) => (
          <option key={c.name} value={c.name}>
            {c.name}
          </option>
        ))}
      </select>
    </div>
  );

  const submitButton = (
    <div className="flex items-end">
      <button
        type="submit"
        className="flex w-full items-center justify-center gap-2 rounded-md bg-[#FA3C00] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#D93400]"
      >
        <Search className="h-4 w-4" />
        <span>
          {new Intl.NumberFormat('fr-FR').format(matchingCount ?? meta?.total_active ?? 0)}{' '}
          {lang === 'fr' ? 'Offres' : 'Offers'}
        </span>
      </button>
    </div>
  );

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-[#2B2D35] bg-[#1C1D22] shadow-lg">
      {/* Segments horizontaux en haut */}
      <div
        role="tablist"
        aria-label="Catégories de recherche"
        className="flex overflow-x-auto border-b border-[#2B2D35] bg-[#16171C] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
              onClick={() => {
                if (seg.id === 'utility' && vehicleType === 'utility') {
                  setUtilitySubcat(null);
                } else {
                  setVehicleType(seg.id);
                }
              }}
              title={seg.label}
              className={`flex min-w-[100px] flex-1 shrink-0 flex-col items-center justify-center gap-1.5 border-b-[3px] px-3 py-3 text-center transition sm:flex-row sm:gap-2 sm:py-3.5 ${
                active
                  ? 'border-[#FA3C00] bg-[#25262D] text-[#FA3C00]'
                  : 'border-transparent text-gray-400 hover:bg-[#23242A] hover:text-white'
              }`}
            >
              <Icon className="h-5 w-7 shrink-0" />
              <span className="whitespace-nowrap text-[11px] font-bold sm:text-xs">{seg.label}</span>
            </button>
          );
        })}
      </div>

      {/* Utilitaires Step 1: Grille 2x5 des 9 catégories d'utilitaires */}
      {vehicleType === 'utility' && !utilitySubcat ? (
        <div className="grid flex-1 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
          {UTILITY_SUBCATEGORIES.map((sub, idx) => {
            const SubIcon = sub.icon;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setUtilitySubcat(sub.id)}
                className={`flex flex-col items-center justify-center gap-2 border-[#2B2D35] px-3 py-6 text-center transition hover:bg-[#25262D] ${
                  idx < 5 ? 'border-b' : ''
                } ${idx % 5 !== 4 ? 'lg:border-r' : ''}`}
              >
                <SubIcon className="h-7 w-11 text-[#FA3C00]" />
                <span className="text-xs font-medium text-gray-200">
                  {lang === 'fr' ? sub.fr : sub.en}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex-1 p-5 sm:p-6">
          {vehicleType === 'car' && (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {makeSelect}
              {modelSelect}
              {yearSelect}
              {mileageSelect}
              {priceSelect}
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Transmission' : 'Transmission'}
                </label>
                <select
                  value={transmission}
                  onChange={(e) => setTransmission(e.target.value)}
                  className={selectClass}
                >
                  <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                  {meta?.transmissions.map((t) => (
                    <option key={t.value} value={t.value}>
                      {lang === 'fr' ? t.label_fr : t.label_en}
                    </option>
                  ))}
                </select>
              </div>
              {citySelect}
              {submitButton}
            </div>
          )}

          {(vehicleType === 'moto' || vehicleType === 'pickup' || vehicleType === 'heavy_machinery') && (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {vehicleType === 'heavy_machinery'
                    ? lang === 'fr'
                      ? "Type d'engin"
                      : 'Machinery type'
                    : lang === 'fr'
                      ? 'Catégorie'
                      : 'Category'}
                </label>
                <select
                  value={bodyType}
                  onChange={(e) => setBodyType(e.target.value)}
                  className={selectClass}
                >
                  <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                  {(vehicleType === 'heavy_machinery'
                    ? meta?.heavy_machinery_body_types ?? []
                    : meta?.body_types ?? []
                  ).map((b) => (
                    <option key={b.value} value={b.value}>
                      {lang === 'fr' ? b.label_fr : b.label_en}
                    </option>
                  ))}
                </select>
              </div>
              {makeSelect}
              {modelSelect}
              {yearSelect}
              {mileageSelect}
              {priceSelect}
              {citySelect}
              {submitButton}
            </div>
          )}

          {vehicleType === 'spare_parts' && (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Pièce recherchée' : 'Part keyword'}
                </label>
                <input
                  type="text"
                  value={partQuery}
                  onChange={(e) => setPartQuery(e.target.value)}
                  placeholder={lang === 'fr' ? 'Moteur, plaquettes, phare...' : 'Engine, brake pads...'}
                  className={selectClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Catégorie de pièce' : 'Part category'}
                </label>
                <select value={partCategory} onChange={(e) => setPartCategory(e.target.value)} className={selectClass}>
                  <option value="">{lang === 'fr' ? 'Toutes' : 'All'}</option>
                  <option value="Moteur & Transmission">{lang === 'fr' ? 'Moteur & Transmission' : 'Engine & Transmission'}</option>
                  <option value="Freinage">Freinage</option>
                  <option value="Suspension & Direction">Suspension & Direction</option>
                  <option value="Carrosserie & Vitrage">Carrosserie & Vitrage</option>
                  <option value="Électrique & Éclairage">Électrique & Éclairage</option>
                  <option value="Filtration & Vidange">Filtration & Vidange</option>
                  <option value="Pneus & Jantes">Pneus & Jantes</option>
                  <option value="Intérieur & Accessoires">Intérieur & Accessoires</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Type de véhicule' : 'Vehicle category'}
                </label>
                <select value={partVehicleCat} onChange={(e) => setPartVehicleCat(e.target.value)} className={selectClass}>
                  <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                  <option value="car">{lang === 'fr' ? 'Voiture' : 'Car'}</option>
                  <option value="moto">Moto</option>
                  <option value="utility">{lang === 'fr' ? 'Utilitaire' : 'Utility'}</option>
                  <option value="heavy_machinery">{lang === 'fr' ? 'Engin lourd' : 'Heavy machinery'}</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Marque compatible' : 'Compatible make'}
                </label>
                <SearchableSelect
                  value={partBrand}
                  onChange={setPartBrand}
                  options={(meta?.brands ?? []).map((b) => ({ value: b.name, label: b.name }))}
                  placeholder={lang === 'fr' ? 'Toutes' : 'All'}
                  searchPlaceholder={lang === 'fr' ? 'Rechercher une marque...' : 'Search make...'}
                  emptyLabel={lang === 'fr' ? 'Toutes' : 'All'}
                  noResultsLabel={lang === 'fr' ? 'Aucun résultat' : 'No results'}
                  className={selectClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'État' : 'Condition'}
                </label>
                <select value={partCondition} onChange={(e) => setPartCondition(e.target.value)} className={selectClass}>
                  <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                  <option value="neuf">{lang === 'fr' ? 'Neuf' : 'New'}</option>
                  <option value="occasion">{lang === 'fr' ? 'Occasion' : 'Used'}</option>
                  <option value="reconditionne">{lang === 'fr' ? 'Reconditionné' : 'Refurbished'}</option>
                </select>
              </div>
              {priceSelect}
              {citySelect}
              {submitButton}
            </div>
          )}

          {vehicleType === 'utility' && utilitySubcat && (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {makeSelect}
              {modelSelect}
              {yearSelect}
              {mileageSelect}
              <div>
                <label className="mb-2 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Type de prix' : 'Price type'}
                </label>
                <div className="flex items-center gap-5 pt-1 text-xs text-gray-200">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="price-mode"
                      checked={priceMode === 'net'}
                      onChange={() => setPriceMode('net')}
                      className="accent-[#7C5DFA]"
                    />
                    <span>Net</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="price-mode"
                      checked={priceMode === 'brut'}
                      onChange={() => setPriceMode('brut')}
                      className="accent-[#7C5DFA]"
                    />
                    <span>Brut</span>
                  </label>
                </div>
              </div>
              {priceSelect}
              {citySelect}
              {submitButton}
            </div>
          )}

          {vehicleType === 'spare_parts' && (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Pièce recherchée' : 'Part keyword'}
                </label>
                <input
                  type="text"
                  value={partQuery}
                  onChange={(e) => setPartQuery(e.target.value)}
                  placeholder={lang === 'fr' ? 'Moteur, plaquettes, phare...' : 'Engine, brake pads...'}
                  className={selectClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Catégorie de pièce' : 'Part category'}
                </label>
                <select value={partCategory} onChange={(e) => setPartCategory(e.target.value)} className={selectClass}>
                  <option value="">{lang === 'fr' ? 'Toutes' : 'All'}</option>
                  <option value="Moteur & Transmission">{lang === 'fr' ? 'Moteur & Transmission' : 'Engine & Transmission'}</option>
                  <option value="Freinage">Freinage</option>
                  <option value="Suspension & Direction">Suspension & Direction</option>
                  <option value="Carrosserie & Vitrage">Carrosserie & Vitrage</option>
                  <option value="Électrique & Éclairage">Électrique & Éclairage</option>
                  <option value="Filtration & Vidange">Filtration & Vidange</option>
                  <option value="Pneus & Jantes">Pneus & Jantes</option>
                  <option value="Intérieur & Accessoires">Intérieur & Accessoires</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Type de véhicule' : 'Vehicle category'}
                </label>
                <select value={partVehicleCat} onChange={(e) => setPartVehicleCat(e.target.value)} className={selectClass}>
                  <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                  <option value="car">{lang === 'fr' ? 'Voiture' : 'Car'}</option>
                  <option value="moto">Moto</option>
                  <option value="utility">{lang === 'fr' ? 'Utilitaire' : 'Utility'}</option>
                  <option value="heavy_machinery">{lang === 'fr' ? 'Engin lourd' : 'Heavy machinery'}</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Marque compatible' : 'Compatible make'}
                </label>
                <SearchableSelect
                  value={partBrand}
                  onChange={setPartBrand}
                  options={(meta?.brands ?? []).map((b) => ({ value: b.name, label: b.name }))}
                  placeholder={lang === 'fr' ? 'Toutes' : 'All'}
                  searchPlaceholder={lang === 'fr' ? 'Rechercher une marque...' : 'Search make...'}
                  emptyLabel={lang === 'fr' ? 'Toutes' : 'All'}
                  noResultsLabel={lang === 'fr' ? 'Aucun résultat' : 'No results'}
                  className={selectClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'État' : 'Condition'}
                </label>
                <select value={partCondition} onChange={(e) => setPartCondition(e.target.value)} className={selectClass}>
                  <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                  <option value="neuf">{lang === 'fr' ? 'Neuf' : 'New'}</option>
                  <option value="occasion">{lang === 'fr' ? 'Occasion' : 'Used'}</option>
                  <option value="reconditionne">{lang === 'fr' ? 'Reconditionné' : 'Refurbished'}</option>
                </select>
              </div>
              {priceSelect}
              {citySelect}
              {submitButton}
            </div>
          )}

          {/* Bottom bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-gray-300">
            <div className="flex flex-wrap items-center gap-4">
              {vehicleType !== 'spare_parts' && (
                <div className="inline-flex overflow-hidden rounded-md border border-[#353742] bg-[#131418]">
                  {[
                    { id: '' as const, label: lang === 'fr' ? 'Tous' : 'All' },
                    { id: 'sale' as const, label: lang === 'fr' ? 'À vendre' : 'Buy' },
                    { id: 'rent' as const, label: lang === 'fr' ? 'À louer' : 'Rent' },
                  ].map((opt) => (
                    <button
                      key={opt.id || 'all'}
                      type="button"
                      onClick={() => setListingType(opt.id)}
                      className={`px-2.5 py-1 text-xs font-semibold transition ${
                        listingType === opt.id
                          ? 'bg-[#FA3C00] text-white'
                          : 'text-gray-300 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
              {vehicleType === 'car' && (
                <label className="flex cursor-pointer items-center gap-2 text-gray-200">
                  <input
                    type="checkbox"
                    checked={evOnly}
                    onChange={(e) => setEvOnly(e.target.checked)}
                    className="h-4 w-4 rounded border-[#3A3D47] bg-[#131418] accent-[#7C5DFA]"
                  />
                  <span>{lang === 'fr' ? 'Voitures électriques' : 'Electric cars'}</span>
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-[#7C5DFA] text-white">
                    <Plug className="h-3 w-3" />
                  </span>
                </label>
              )}
              {vehicleType === 'utility' && selectedUtilityObj && (
                <button
                  type="button"
                  onClick={() => setUtilitySubcat(null)}
                  className="text-xs font-medium text-[#FA3C00] hover:underline"
                >
                  ← {lang === 'fr' ? 'Changer de catégorie utilitaire' : 'Change utility category'} (
                  {lang === 'fr' ? selectedUtilityObj.fr : selectedUtilityObj.en})
                </button>
              )}
            </div>

            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-1.5 font-medium hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{lang === 'fr' ? 'Réinitialiser' : 'Reset'}</span>
              </button>

              <Link
                to={`/recherche-detaillee?${buildParams().toString()}`}
                className="flex items-center gap-1.5 font-medium hover:text-white"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{lang === 'fr' ? 'Plus de filtres' : 'More filters'}</span>
              </Link>
            </div>
          </div>
        </form>
      )}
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
