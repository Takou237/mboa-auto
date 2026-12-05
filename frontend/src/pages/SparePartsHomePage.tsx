import {
  BatteryCharging,
  ChevronLeft,
  ChevronRight,
  Cog,
  Disc,
  Filter,
  Flame,
  Lightbulb,
  MapPin,
  Package,
  PlusCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CarSilhouetteIcon,
  ExcavatorSilhouetteIcon,
  MotoSilhouetteIcon,
  TruckSilhouetteIcon,
} from '../components/MobileDeIcons';
import { useApp } from '../context/AppContext';
import { useHorizontalScroller } from '../hooks/useHorizontalScroller';
import { apiRequest } from '../lib/api';
import { formatFcfa } from '../lib/format';
import type { SparePart, SparePartMeta } from '../types';

export function SparePartsHomePage() {
  const { lang } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [meta, setMeta] = useState<SparePartMeta | null>(null);
  const [featured, setFeatured] = useState<SparePart[]>([]);
  const [parts, setParts] = useState<SparePart[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [vehicleCategory, setVehicleCategory] = useState(searchParams.get('vehicle_category') || '');
  const [partType, setPartType] = useState(searchParams.get('part_type') || '');
  const [manufacturer, setManufacturer] = useState(searchParams.get('manufacturer') || '');
  const [condition, setCondition] = useState(searchParams.get('condition') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [priceMax, setPriceMax] = useState(searchParams.get('price_max') || '');

  // Filtres supplémentaires ("Plus de filtres")
  const [showMoreFilters, setShowMoreFilters] = useState(
    Boolean(
      searchParams.get('compatible_brand') ||
        searchParams.get('oem_reference') ||
        searchParams.get('price_min') ||
        searchParams.get('neighborhood') ||
        searchParams.get('min_qty') ||
        searchParams.get('verified_only') ||
        searchParams.get('sort'),
    ),
  );
  const [compatibleBrand, setCompatibleBrand] = useState(searchParams.get('compatible_brand') || '');
  const [oemReference, setOemReference] = useState(searchParams.get('oem_reference') || '');
  const [priceMin, setPriceMin] = useState(searchParams.get('price_min') || '');
  const [neighborhood, setNeighborhood] = useState(searchParams.get('neighborhood') || '');
  const [minQty, setMinQty] = useState(searchParams.get('min_qty') || '');
  const [verifiedOnly, setVerifiedOnly] = useState(searchParams.get('verified_only') === '1');
  const [sort, setSort] = useState(searchParams.get('sort') || '');

  const catScroller = useHorizontalScroller(8);
  const typeScroller = useHorizontalScroller(meta?.part_types.length ?? 0);
  const featuredScroller = useHorizontalScroller(featured.length);

  useEffect(() => {
    apiRequest<SparePartMeta>('/spare-parts/meta')
      .then(setMeta)
      .catch(() => {});
    apiRequest<{ data: SparePart[] }>('/spare-parts?featured=1&per_page=12')
      .then((res) => setFeatured(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (vehicleCategory) params.set('vehicle_category', vehicleCategory);
    if (partType) params.set('part_type', partType);
    if (manufacturer) params.set('manufacturer', manufacturer);
    if (condition) params.set('condition', condition);
    if (city) params.set('city', city);
    if (priceMax) params.set('price_max', priceMax);
    if (compatibleBrand.trim()) params.set('compatible_brand', compatibleBrand.trim());
    if (oemReference.trim()) params.set('oem_reference', oemReference.trim());
    if (priceMin) params.set('price_min', priceMin);
    if (neighborhood.trim()) params.set('neighborhood', neighborhood.trim());
    if (minQty) params.set('min_qty', minQty);
    if (verifiedOnly) params.set('verified_only', '1');
    if (sort) params.set('sort', sort);
    params.set('per_page', '12');

    setLoading(true);
    apiRequest<{ data: SparePart[]; total: number }>(`/spare-parts?${params.toString()}`)
      .then((res) => {
        setParts(res.data);
        setTotal(res.total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [
    q,
    vehicleCategory,
    partType,
    manufacturer,
    condition,
    city,
    priceMax,
    compatibleBrand,
    oemReference,
    priceMin,
    neighborhood,
    minQty,
    verifiedOnly,
    sort,
  ]);

  const extraFilterCount = [
    compatibleBrand.trim(),
    oemReference.trim(),
    priceMin,
    neighborhood.trim(),
    minQty,
    verifiedOnly ? '1' : '',
    sort,
  ].filter(Boolean).length;

  const hasActiveFilters = Boolean(
    q.trim() ||
      vehicleCategory ||
      partType ||
      manufacturer ||
      condition ||
      city ||
      priceMax ||
      extraFilterCount > 0,
  );

  const applyFiltersToUrl = (overrides: Record<string, string> = {}) => {
    const next = new URLSearchParams();
    const state: Record<string, string> = {
      q: q.trim(),
      vehicle_category: vehicleCategory,
      part_type: partType,
      manufacturer,
      condition,
      city,
      price_max: priceMax,
      compatible_brand: compatibleBrand.trim(),
      oem_reference: oemReference.trim(),
      price_min: priceMin,
      neighborhood: neighborhood.trim(),
      min_qty: minQty,
      verified_only: verifiedOnly ? '1' : '',
      sort,
      ...overrides,
    };
    Object.entries(state).forEach(([k, v]) => {
      if (v) next.set(k, v);
    });
    setSearchParams(next);
  };

  const handleReset = () => {
    setQ('');
    setVehicleCategory('');
    setPartType('');
    setManufacturer('');
    setCondition('');
    setCity('');
    setPriceMax('');
    setCompatibleBrand('');
    setOemReference('');
    setPriceMin('');
    setNeighborhood('');
    setMinQty('');
    setVerifiedOnly(false);
    setSort('');
    setSearchParams({});
  };

  const vehicleSegments = [
    {
      id: 'car' as const,
      label: lang === 'fr' ? 'Pièces voiture' : 'Car parts',
      shortLabel: lang === 'fr' ? 'Voiture' : 'Car',
      icon: CarSilhouetteIcon,
    },
    {
      id: 'moto' as const,
      label: lang === 'fr' ? 'Pièces moto' : 'Moto parts',
      shortLabel: lang === 'fr' ? 'Moto' : 'Moto',
      icon: MotoSilhouetteIcon,
    },
    {
      id: 'utility' as const,
      label: lang === 'fr' ? 'Pièces utilitaire' : 'Utility parts',
      shortLabel: lang === 'fr' ? 'Utilitaire' : 'Utility',
      icon: TruckSilhouetteIcon,
    },
    {
      id: 'heavy_machinery' as const,
      label: lang === 'fr' ? 'Pièces engin lourd' : 'Heavy equipment parts',
      shortLabel: lang === 'fr' ? 'Engin' : 'Heavy',
      icon: ExcavatorSilhouetteIcon,
    },
  ];

  const selectCategory = (nextPartType: string, nextCond = '') => {
    setPartType(nextPartType);
    if (nextCond) setCondition(nextCond);
    applyFiltersToUrl({ part_type: nextPartType, ...(nextCond ? { condition: nextCond } : {}) });
    document.getElementById('spare-parts-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const selectManufacturer = (mfg: string) => {
    setManufacturer(mfg);
    applyFiltersToUrl({ manufacturer: mfg });
    document.getElementById('spare-parts-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const partCategories = [
    {
      title: lang === 'fr' ? 'Moteur & Allumage' : 'Engine & Ignition',
      subtitle: lang === 'fr' ? 'Bougies, courroies, joints' : 'Spark plugs, belts',
      type: 'moteur',
      image: 'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=500&q=75',
      icon: Cog,
    },
    {
      title: lang === 'fr' ? 'Freinage' : 'Braking',
      subtitle: lang === 'fr' ? 'Plaquettes, disques, étriers' : 'Pads, discs, calipers',
      type: 'freinage',
      image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=500&q=75',
      icon: Disc,
    },
    {
      title: lang === 'fr' ? 'Suspension & Direction' : 'Suspension',
      subtitle: lang === 'fr' ? 'Amortisseurs, rotules, bras' : 'Shocks, ball joints',
      type: 'suspension',
      image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=500&q=75',
      icon: Wrench,
    },
    {
      title: lang === 'fr' ? 'Électricité & Batterie' : 'Electrical',
      subtitle: lang === 'fr' ? 'Alternateurs, démarreurs' : 'Alternators, starters',
      type: 'electricite',
      image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=500&q=75',
      icon: BatteryCharging,
    },
    {
      title: lang === 'fr' ? 'Filtration & Entretien' : 'Filtration',
      subtitle: lang === 'fr' ? 'Filtres huile, air, gasoil' : 'Oil, air, fuel filters',
      type: 'filtration',
      image: 'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=500&q=75',
      icon: Filter,
    },
    {
      title: lang === 'fr' ? 'Pneumatiques & Jantes' : 'Tires & Rims',
      subtitle: lang === 'fr' ? 'Neufs et 4x4 toutes saisons' : 'New & 4x4 tires',
      type: 'pneumatiques',
      image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=500&q=75',
      icon: Package,
    },
    {
      title: lang === 'fr' ? 'Carrosserie' : 'Bodywork',
      subtitle: lang === 'fr' ? 'Pare-chocs, ailes, rétros' : 'Bumpers, fenders',
      type: 'carrosserie',
      image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=500&q=75',
      icon: ShieldCheck,
    },
    {
      title: lang === 'fr' ? 'Éclairage & Optiques' : 'Lighting',
      subtitle: lang === 'fr' ? 'Phares LED, feux arrière' : 'Headlights, taillights',
      type: 'eclairage',
      image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=500&q=75',
      icon: Lightbulb,
    },
  ];

  const popularPacks = [
    {
      title: lang === 'fr' ? 'Pack révision complète' : 'Full service kit',
      tags: ['Filtres huile/air', 'Bougies', 'Qualité OEM'],
      onClick: () => selectCategory('filtration', 'neuf'),
      image: 'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=600&q=75',
    },
    {
      title: lang === 'fr' ? 'Freinage haute sécurité' : 'High safety braking',
      tags: ['Plaquettes céramique', 'Disques ventilés', 'Brembo / Bosch'],
      onClick: () => selectCategory('freinage'),
      image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=600&q=75',
    },
    {
      title: lang === 'fr' ? 'Pièces 4x4 & Pistes' : '4x4 & Off-road parts',
      tags: ['Amortisseurs renforcés', 'Hilux / Prado', 'KYB / Monroe'],
      onClick: () => selectCategory('suspension'),
      image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=600&q=75',
    },
  ];

  const selectClass =
    'w-full rounded-md border border-[#3B3E47] bg-[#1C1D22] px-3 py-2 text-sm text-gray-100 focus:border-[#FA3C00] focus:outline-none';

  return (
    <div className="bg-[#121316] pb-16 text-gray-100">
      {/* Hero Banner */}
      <section className="relative h-64 w-full overflow-hidden sm:h-72">
        <img
          src="https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1600&q=80"
          alt="Pièces détachées MboaAuto"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#121316]/95 via-[#121316]/65 to-transparent" />
        <div className="relative mx-auto flex h-full max-w-[1140px] flex-col justify-center px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FA3C00]/40 bg-[#FA3C00]/15 px-3 py-1 text-[11px] font-bold text-[#FA3C00]">
                <Wrench className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'Espace Pièces Détachées' : 'Spare Parts Marketplace'}
              </span>
              <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                {lang === 'fr' ? 'Toutes vos pièces auto au Cameroun.' : 'All auto spare parts in Cameroon.'}
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-gray-200">
                {lang === 'fr'
                  ? 'Pièces neuves, OEM et d’occasion vérifiées à Douala, Yaoundé et partout au pays.'
                  : 'Verified new, OEM and used spare parts across Cameroon.'}
              </p>
            </div>
            <Link
              to="/pieces-detachees/publier"
              className="inline-flex items-center gap-2 rounded-lg bg-[#FA3C00] px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#D93400]"
            >
              <PlusCircle className="h-4 w-4" />
              <span>{lang === 'fr' ? 'Vendre une pièce détachée' : 'Sell a spare part'}</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1140px] space-y-10 px-4 sm:px-6">
        {/* Zone de recherche dédiée façon mobile.de avec logos véhicules + Plus de filtres */}
        <div className="-mt-10 relative z-10 flex flex-col overflow-hidden rounded-2xl border border-[#2B2D35] bg-[#1C1D22] shadow-2xl md:flex-row">
          {/* Segments verticaux à gauche : Voiture, Moto, Utilitaire, Engin lourd */}
          <div
            role="tablist"
            aria-label={lang === 'fr' ? 'Catégories de véhicules pour pièces' : 'Vehicle categories for parts'}
            className="flex border-b border-[#2B2D35] md:w-[82px] md:flex-col md:border-b-0 md:border-r"
          >
            {vehicleSegments.map((seg) => {
              const Icon = seg.icon;
              const active = vehicleCategory === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    const nextVal = active ? '' : seg.id;
                    setVehicleCategory(nextVal);
                    applyFiltersToUrl({ vehicle_category: nextVal });
                  }}
                  title={seg.label}
                  className={`flex flex-1 flex-col items-center justify-center gap-1 border-b-2 py-3 transition md:border-b-0 md:border-l-[3px] md:py-4 ${
                    active
                      ? 'border-[#FA3C00] bg-[#25262D] text-[#FA3C00]'
                      : 'border-transparent text-gray-400 hover:bg-[#23242A] hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-8" />
                  <span className="text-[10px] font-semibold leading-none">{seg.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFiltersToUrl();
              document.getElementById('spare-parts-catalog')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="flex-1 p-5 sm:p-6"
          >
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Pièce, référence OEM ou modèle' : 'Part, OEM ref or model'}
                </label>
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="ex. Plaquettes RAV4, Bosch, 0986049..."
                  className={selectClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Type de pièce' : 'Part type'}
                </label>
                <select value={partType} onChange={(e) => setPartType(e.target.value)} className={selectClass}>
                  <option value="">{lang === 'fr' ? 'Tous les types' : 'All types'}</option>
                  {(meta?.part_types ?? []).map((t) => (
                    <option key={t.value} value={t.value}>
                      {lang === 'fr' ? t.label_fr : t.label_en} ({t.count})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Fabricant' : 'Manufacturer'}
                </label>
                <select value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} className={selectClass}>
                  <option value="">{lang === 'fr' ? 'Tous fabricants' : 'All manufacturers'}</option>
                  {(meta?.manufacturers ?? []).map((m) => (
                    <option key={m.name} value={m.name}>
                      {m.name} ({m.count})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'État' : 'Condition'}
                </label>
                <select value={condition} onChange={(e) => setCondition(e.target.value)} className={selectClass}>
                  <option value="">{lang === 'fr' ? 'Tous états' : 'All conditions'}</option>
                  {(meta?.conditions ?? []).map((c) => (
                    <option key={c.value} value={c.value}>
                      {lang === 'fr' ? c.label_fr : c.label_en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Ville' : 'City'}
                </label>
                <select value={city} onChange={(e) => setCity(e.target.value)} className={selectClass}>
                  <option value="">{lang === 'fr' ? 'Toutes les villes' : 'All cities'}</option>
                  {(meta?.cities ?? []).map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  {lang === 'fr' ? 'Prix maximum' : 'Max price'}
                </label>
                <select value={priceMax} onChange={(e) => setPriceMax(e.target.value)} className={selectClass}>
                  <option value="">{lang === 'fr' ? 'Tous prix' : 'Any price'}</option>
                  <option value="30000">30 000 FCFA</option>
                  <option value="50000">50 000 FCFA</option>
                  <option value="100000">100 000 FCFA</option>
                  <option value="150000">150 000 FCFA</option>
                  <option value="250000">250 000 FCFA</option>
                  <option value="500000">500 000 FCFA</option>
                </select>
              </div>

              <div className="sm:col-span-2 flex items-end">
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-[#FA3C00] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#D93400]"
                >
                  <Search className="h-4 w-4" />
                  <span>
                    {new Intl.NumberFormat('fr-FR').format(total)}{' '}
                    {lang === 'fr' ? 'pièces' : 'parts'}
                  </span>
                </button>
              </div>
            </div>

            {/* Panneau extensible "Plus de filtres" */}
            {showMoreFilters && (
              <div className="mt-4 grid gap-3.5 border-t border-[#2B2D35] pt-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-300">
                    {lang === 'fr' ? 'Marque compatible' : 'Compatible brand'}
                  </label>
                  <input
                    type="text"
                    value={compatibleBrand}
                    onChange={(e) => setCompatibleBrand(e.target.value)}
                    placeholder="ex. Toyota, Yamaha, Caterpillar..."
                    className={selectClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-300">
                    {lang === 'fr' ? 'Référence OEM' : 'OEM reference'}
                  </label>
                  <input
                    type="text"
                    value={oemReference}
                    onChange={(e) => setOemReference(e.target.value)}
                    placeholder="ex. P85112, 0986049120..."
                    className={selectClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-300">
                    {lang === 'fr' ? 'Prix minimum' : 'Min price'}
                  </label>
                  <select value={priceMin} onChange={(e) => setPriceMin(e.target.value)} className={selectClass}>
                    <option value="">{lang === 'fr' ? 'Aucun minimum' : 'No minimum'}</option>
                    <option value="10000">10 000 FCFA</option>
                    <option value="25000">25 000 FCFA</option>
                    <option value="50000">50 000 FCFA</option>
                    <option value="100000">100 000 FCFA</option>
                    <option value="200000">200 000 FCFA</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-300">
                    {lang === 'fr' ? 'Quartier / Zone' : 'Neighborhood'}
                  </label>
                  <input
                    type="text"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="ex. Akwa, Ndokotti, Bastos..."
                    className={selectClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-300">
                    {lang === 'fr' ? 'Quantité disponible' : 'Available stock'}
                  </label>
                  <select value={minQty} onChange={(e) => setMinQty(e.target.value)} className={selectClass}>
                    <option value="">{lang === 'fr' ? 'Peu importe' : 'Any'}</option>
                    <option value="1">{lang === 'fr' ? 'En stock (1+)' : 'In stock (1+)'}</option>
                    <option value="5">{lang === 'fr' ? 'Lot / Pro (5+)' : 'Bulk / Pro (5+)'}</option>
                    <option value="10">{lang === 'fr' ? 'Gros stock (10+)' : 'Large stock (10+)'}</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-300">
                    {lang === 'fr' ? 'Trier par' : 'Sort by'}
                  </label>
                  <select value={sort} onChange={(e) => setSort(e.target.value)} className={selectClass}>
                    <option value="">{lang === 'fr' ? 'Pertinence & À la une' : 'Relevance & Featured'}</option>
                    <option value="price_asc">{lang === 'fr' ? 'Prix croissant' : 'Price: low to high'}</option>
                    <option value="price_desc">{lang === 'fr' ? 'Prix décroissant' : 'Price: high to low'}</option>
                    <option value="views_desc">{lang === 'fr' ? 'Plus consultées' : 'Most viewed'}</option>
                  </select>
                </div>

                <div className="sm:col-span-2 flex items-end pb-1.5">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-200">
                    <input
                      type="checkbox"
                      checked={verifiedOnly}
                      onChange={(e) => setVerifiedOnly(e.target.checked)}
                      className="h-4 w-4 rounded border-[#3A3D47] bg-[#131418] accent-[#FA3C00]"
                    />
                    <span>
                      {lang === 'fr' ? 'Vendeurs vérifiés uniquement' : 'Verified sellers only'}
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* Bottom bar façon auto */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-gray-300">
              <div className="flex flex-wrap items-center gap-2">
                {vehicleCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      setVehicleCategory('');
                      applyFiltersToUrl({ vehicle_category: '' });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#FA3C00]/40 bg-[#FA3C00]/15 px-3 py-1 text-[11px] font-semibold text-[#FA3C00] hover:bg-[#FA3C00]/25"
                  >
                    <span>
                      {vehicleSegments.find((s) => s.id === vehicleCategory)?.label}
                    </span>
                    <span aria-hidden="true">×</span>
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

                <button
                  type="button"
                  onClick={() => setShowMoreFilters((prev) => !prev)}
                  className={`flex items-center gap-1.5 font-medium transition ${
                    showMoreFilters || extraFilterCount > 0
                      ? 'text-[#FA3C00]'
                      : 'hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>{lang === 'fr' ? 'Plus de filtres' : 'More filters'}</span>
                  {extraFilterCount > 0 && (
                    <span className="rounded-full bg-[#FA3C00] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {extraFilterCount}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Catégories de pièces détachées (1 ligne défilable) */}
        <section className="relative rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold text-white">
            {lang === 'fr' ? 'Catégories de pièces détachées' : 'Spare part categories'}
          </h2>
          <div className="relative">
            {catScroller.canLeft && (
              <button
                type="button"
                onClick={() => catScroller.scrollByDir(-1)}
                aria-label="Précédent"
                className="absolute -left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <div
              ref={catScroller.ref}
              onMouseDown={catScroller.onMouseDown}
              onClickCapture={catScroller.onClickCapture}
              className="flex cursor-grab select-none flex-nowrap gap-4 overflow-x-auto overscroll-x-contain pb-1 active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {partCategories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.type}
                    type="button"
                    onClick={() => selectCategory(cat.type)}
                    className="group w-[235px] shrink-0 overflow-hidden rounded-xl border border-[#2B2D35] bg-[#131418] p-4 text-left transition hover:border-[#FA3C00]"
                  >
                    <div className="h-28 overflow-hidden rounded-lg bg-black/20">
                      <img
                        src={cat.image}
                        alt={cat.title}
                        draggable={false}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-3 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-white">{cat.title}</p>
                        <p className="text-xs text-gray-400">{cat.subtitle}</p>
                      </div>
                      <Icon className="h-5 w-5 shrink-0 text-[#FA3C00]" />
                    </div>
                  </button>
                );
              })}
            </div>
            {catScroller.canRight && (
              <button
                type="button"
                onClick={() => catScroller.scrollByDir(1)}
                aria-label="Suivant"
                className="absolute -right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </section>

        {/* Catégories populaires */}
        <section className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <Flame className="h-5 w-5 text-[#FA3C00]" />
            <h2 className="text-xl font-bold text-white">
              {lang === 'fr' ? 'Catégories populaires' : 'Popular categories'}
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {popularPacks.map((pack) => (
              <button
                key={pack.title}
                type="button"
                onClick={pack.onClick}
                className="group overflow-hidden rounded-xl border border-[#2B2D35] bg-[#131418] text-left transition hover:border-[#FA3C00]"
              >
                <div className="h-36 overflow-hidden">
                  <img
                    src={pack.image}
                    alt={pack.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <p className="text-base font-bold text-white group-hover:text-[#FA3C00]">{pack.title}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {pack.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded border border-[#2B2D35] bg-[#1C1D22] px-2 py-0.5 text-[11px] text-gray-300"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Types de pièces */}
        {meta && (
          <section className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
            <h2 className="mb-4 text-xl font-bold text-white">
              {lang === 'fr' ? 'Types de pièces' : 'Part types'}
            </h2>
            <div className="relative">
              {typeScroller.canLeft && (
                <button
                  type="button"
                  onClick={() => typeScroller.scrollByDir(-1)}
                  aria-label="Précédent"
                  className="absolute -left-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white transition hover:border-[#FA3C00]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
              <div
                ref={typeScroller.ref}
                onMouseDown={typeScroller.onMouseDown}
                onClickCapture={typeScroller.onClickCapture}
                className="flex cursor-grab select-none flex-nowrap gap-3 overflow-x-auto overscroll-x-contain pb-1 active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {meta.part_types.map((pt) => (
                  <button
                    key={pt.value}
                    type="button"
                    onClick={() => selectCategory(pt.value)}
                    className={`shrink-0 rounded-xl border px-4 py-3 text-left transition ${
                      partType === pt.value
                        ? 'border-[#FA3C00] bg-[#FA3C00]/15 text-white'
                        : 'border-[#2B2D35] bg-[#131418] text-gray-200 hover:border-[#FA3C00]'
                    }`}
                  >
                    <p className="text-xs font-bold">{lang === 'fr' ? pt.label_fr : pt.label_en}</p>
                    <p className="mt-0.5 text-[11px] text-gray-400">
                      {pt.count} {lang === 'fr' ? 'disponibles' : 'available'}
                    </p>
                  </button>
                ))}
              </div>
              {typeScroller.canRight && (
                <button
                  type="button"
                  onClick={() => typeScroller.scrollByDir(1)}
                  aria-label="Suivant"
                  className="absolute -right-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white transition hover:border-[#FA3C00]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </section>
        )}

        {/* Annonces de pièces à la une (1 seule ligne défilable) */}
        {featured.length > 0 && !hasActiveFilters && (
          <section className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#FA3C00]" />
                <h2 className="text-xl font-bold text-white">
                  {lang === 'fr' ? 'Annonces de pièces à la une' : 'Featured spare parts'}
                </h2>
              </div>
              <Link
                to="/pieces-detachees/publier"
                className="text-xs font-bold text-[#FA3C00] hover:underline"
              >
                + {lang === 'fr' ? 'Publier une pièce' : 'Post a part'}
              </Link>
            </div>
            <div className="relative">
              {featuredScroller.canLeft && (
                <button
                  type="button"
                  onClick={() => featuredScroller.scrollByDir(-1)}
                  aria-label="Précédent"
                  className="absolute -left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00]"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}
              <div
                ref={featuredScroller.ref}
                onMouseDown={featuredScroller.onMouseDown}
                onClickCapture={featuredScroller.onClickCapture}
                className="flex cursor-grab select-none flex-nowrap gap-4 overflow-x-auto overscroll-x-contain pb-1 active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {featured.map((part) => (
                  <div key={part.id} className="w-[260px] shrink-0 sm:w-[270px]">
                    <SparePartCard part={part} lang={lang} />
                  </div>
                ))}
              </div>
              {featuredScroller.canRight && (
                <button
                  type="button"
                  onClick={() => featuredScroller.scrollByDir(1)}
                  aria-label="Suivant"
                  className="absolute -right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00]"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>
          </section>
        )}

        {/* Catalogue filtré / toutes les pièces */}
        <section id="spare-parts-catalog" className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-white">
              {hasActiveFilters
                ? `${total} ${lang === 'fr' ? 'pièce(s) trouvée(s)' : 'part(s) found'}`
                : lang === 'fr'
                  ? 'Toutes les pièces détachées'
                  : 'All spare parts'}
            </h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-semibold text-[#FA3C00] hover:underline"
              >
                {lang === 'fr' ? 'Voir toutes les pièces' : 'Show all parts'}
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-64 animate-pulse rounded-xl bg-[#131418]" />
              ))}
            </div>
          ) : parts.length === 0 ? (
            <div className="rounded-xl border border-[#2B2D35] bg-[#131418] p-10 text-center">
              <p className="text-sm font-bold text-white">
                {lang === 'fr' ? 'Aucune pièce ne correspond à votre recherche.' : 'No spare parts match your search.'}
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-3 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white"
              >
                {lang === 'fr' ? 'Réinitialiser les filtres' : 'Reset filters'}
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {parts.map((part) => (
                <SparePartCard key={part.id} part={part} lang={lang} />
              ))}
            </div>
          )}
        </section>

        {/* Fabricants de pièces avec compteur */}
        {meta && (
          <section className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
            <h2 className="mb-4 text-xl font-bold text-white">
              {lang === 'fr' ? 'Fabricants de pièces' : 'Part manufacturers'}
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {meta.manufacturers.map((m) => (
                <button
                  key={m.name}
                  type="button"
                  onClick={() => selectManufacturer(m.name)}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                    manufacturer === m.name
                      ? 'border-[#FA3C00] bg-[#FA3C00]/15 text-white'
                      : 'border-[#2B2D35] bg-[#131418] text-gray-200 hover:border-[#FA3C00]'
                  }`}
                >
                  <span className="font-bold">{m.name}</span>
                  <span className="rounded-full bg-[#23252C] px-2 py-0.5 text-[11px] font-semibold text-gray-300">
                    {m.count}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function SparePartCard({ part, lang }: { part: SparePart; lang: 'fr' | 'en' }) {
  const condLabel =
    part.condition === 'neuf'
      ? lang === 'fr'
        ? 'Neuf'
        : 'New'
      : part.condition === 'reconditionne'
        ? lang === 'fr'
          ? 'Reconditionné'
          : 'Refurbished'
        : lang === 'fr'
          ? 'Occasion'
          : 'Used';

  return (
    <Link
      to={`/pieces-detachees/${part.id}`}
      draggable={false}
      className="group flex flex-col overflow-hidden rounded-xl border border-[#2B2D35] bg-[#131418] transition hover:border-[#FA3C00]"
    >
      <div className="relative h-40 w-full overflow-hidden bg-[#1C1D22]">
        <img
          src={
            part.image_url ||
            'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=700&q=80'
          }
          alt={part.title}
          draggable={false}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <span className="absolute left-2.5 top-2.5 rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow">
          {condLabel}
        </span>
        {part.is_featured && (
          <span className="absolute right-2.5 top-2.5 rounded bg-[#FA3C00] px-2 py-0.5 text-[10px] font-bold text-white shadow">
            Top
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#FA3C00]">
            {part.manufacturer}
          </p>
          <h3 className="mt-1 line-clamp-2 text-sm font-bold text-white group-hover:text-[#FA3C00]">
            {part.title}
          </h3>
          <p className="mt-1.5 text-lg font-extrabold text-white">{formatFcfa(part.price_fcfa)}</p>
          {part.compatible_models && (
            <p className="mt-1 line-clamp-1 text-[11px] text-gray-400">
              {part.compatible_models}
            </p>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-[#2B2D35] pt-2.5 text-xs text-gray-400">
          <span className="flex items-center gap-1 font-medium text-gray-200">
            <MapPin className="h-3.5 w-3.5 text-[#FA3C00]" />
            {part.city}
          </span>
          <span>Qté: {part.quantity}</span>
        </div>
      </div>
    </Link>
  );
}
