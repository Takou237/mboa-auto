import {
  Car,
  ChevronLeft,
  ChevronRight,
  Cog,
  Info,
  MinusCircle,
  PlusCircle,
  RotateCcw,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getYearOptions } from '../data/vehicleEquipmentCatalog';
import { apiRequest } from '../lib/api';
import { SearchableSelect } from '../components/SearchableSelect';
import { formatFcfa, getConditionLabel, getFuelLabel, getTransmissionLabel } from '../lib/format';
import { getSparePartImage } from '../lib/sparePartImage';
import type { SparePart, SparePartMeta, Vehicle } from '../types';

const COLOR_OPTIONS = [
  { name: 'beige', hex: '#D8C3A5' },
  { name: 'bleu', hex: '#3B82F6' },
  { name: 'brun', hex: '#78350F' },
  { name: 'jaune', hex: '#FACC15' },
  { name: 'or', hex: '#CA8A04' },
  { name: 'vert', hex: '#65A30D' },
  { name: 'gris', hex: '#9CA3AF' },
  { name: 'orange', hex: '#F97316' },
  { name: 'rouge', hex: '#EF4444' },
  { name: 'Noir', hex: '#18181B' },
  { name: 'argent', hex: '#E5E7EB' },
  { name: 'violet', hex: '#7C5DFA' },
  { name: 'blanc', hex: '#FFFFFF' },
];

const BODY_TYPE_CARDS_BY_CATEGORY: Record<string, { value: string; fr: string; en: string }[]> = {
  car: [
    { value: 'suv', fr: 'SUV / 4x4', en: 'SUV / 4x4' },
    { value: 'berline', fr: 'Berline', en: 'Sedan' },
    { value: 'citadine', fr: 'Citadine', en: 'City car' },
    { value: 'coupe', fr: 'Coupé / Sport', en: 'Coupe / Sport' },
    { value: 'break', fr: 'Break', en: 'Wagon' },
    { value: 'monospace', fr: 'Monospace', en: 'MPV' },
    { value: 'cabriolet', fr: 'Cabriolet', en: 'Convertible' },
  ],
  moto: [
    { value: 'moto', fr: 'Moto Sport / Route', en: 'Sport / Road Bike' },
    { value: 'scooter', fr: 'Scooter / Urbain', en: 'Scooter / Urban' },
    { value: 'roadster', fr: 'Roadster / Naked', en: 'Roadster / Naked' },
    { value: 'trail', fr: 'Trail / Enduro / Cross', en: 'Trail / Enduro' },
    { value: 'custom', fr: 'Cruiser / Custom', en: 'Cruiser / Custom' },
    { value: 'quad', fr: 'Quad / Tricycle', en: 'Quad / Trike' },
  ],
  pickup: [
    { value: 'pickup', fr: 'Pick-up Double cabine', en: 'Double Cab Pick-up' },
    { value: 'pickup_simple', fr: 'Pick-up Simple cabine', en: 'Single Cab Pick-up' },
    { value: 'suv', fr: '4x4 Tout-terrain', en: 'Off-road 4x4' },
    { value: 'chassis', fr: 'Châssis-cabine', en: 'Chassis Cab' },
  ],
  utility: [
    { value: 'utilitaire', fr: 'Fourgon / Van', en: 'Van / Panel Van' },
    { value: 'camion_benne', fr: 'Camion benne', en: 'Dump Truck' },
    { value: 'camion_frigo', fr: 'Camion frigorifique', en: 'Refrigerated Truck' },
    { value: 'plateau', fr: 'Camion plateau', en: 'Flatbed Truck' },
    { value: 'minibus', fr: 'Minibus / Transport', en: 'Minibus / Shuttle' },
    { value: 'tracteur', fr: 'Tracteur routier', en: 'Semi-Truck' },
  ],
  heavy_machinery: [
    { value: 'pelle', fr: 'Pelle sur chenilles', en: 'Crawler Excavator' },
    { value: 'pelle_pneus', fr: 'Pelle sur pneus', en: 'Wheeled Excavator' },
    { value: 'chargeuse', fr: 'Chargeuse sur pneus', en: 'Wheel Loader' },
    { value: 'bulldozer', fr: 'Bulldozer', en: 'Bulldozer' },
    { value: 'niveleuse', fr: 'Niveleuse', en: 'Motor Grader' },
    { value: 'grue', fr: 'Grue mobile', en: 'Mobile Crane' },
    { value: 'compacteur', fr: 'Compacteur', en: 'Compactor' },
    { value: 'chariot', fr: 'Chariot élévateur', en: 'Forklift' },
  ],
};

const MOTO_EXTRAS_LIST = [
  'ABS',
  'Démarrage électrique',
  'Frein à disque avant/arrière',
  'Top-case / Coffre',
  'Bulle haute / Pare-brise',
  'Protège-mains',
  'Éclairage LED',
  'Alarme antivol',
  'Béquille centrale',
  'Port USB',
  'Échappement sport',
];

const PICKUP_EXTRAS_LIST = [
  'Transmission 4x4 / 4WD',
  'Blocage de différentiel',
  'Treuil électrique',
  'Snorkel',
  'Galerie de toit',
  'Attelage remorque',
  'Marchepieds',
  'Couvre-benne / Hard-top',
  'Caméra de recul',
  'ABS',
  'Jantes alliage',
  'Phares LED',
];

const UTILITY_EXTRAS_LIST = [
  'Hayon élévateur',
  'Cloison de séparation',
  'Porte latérale coulissante',
  'Galerie de toit',
  'Attelage remorque',
  'Caméra de recul',
  'Radars de recul',
  'Climatisation',
  'Direction assistée',
  'ABS',
  'ESP',
];

const HEAVY_EXTRAS_LIST = [
  'Godet de terrassement',
  'Ligne hydraulique auxiliaire',
  'Brise-roche hydraulique (BRH)',
  'Attache rapide',
  'Cabine climatisée',
  'Cabine ROPS / FOPS',
  'Chenilles acier',
  'Chenilles caoutchouc',
  'Caméra de recul',
  'Gyrophare & alarme de recul',
];

const DETAILED_HERO_SLIDES = [
  {
    image: 'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1600&q=80',
    titleFr: 'Sois mobile.',
    titleEn: 'Go mobile.',
    subFr: 'Trouve ce qu’il te faut sur le plus grand marché automobile du Cameroun.',
    subEn: 'Find what’s best for you on Cameroon’s biggest vehicle marketplace.',
  },
  {
    image: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1600&q=80',
    titleFr: 'Motos & Deux-roues.',
    titleEn: 'Motorbikes & Scooters.',
    subFr: 'Filtrez par cylindrée, catégorie et équipements adaptés aux deux-roues.',
    subEn: 'Filter by engine size, category and motorbike-specific equipment.',
  },
  {
    image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1600&q=80',
    titleFr: 'Pièces détachées OEM.',
    titleEn: 'OEM Spare Parts.',
    subFr: 'Moteurs, freinage, suspension et carrosserie disponibles partout au Cameroun.',
    subEn: 'Engines, brakes, suspension and body parts across Cameroon.',
  },
  {
    image: 'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=1600&q=80',
    titleFr: 'Utilitaires & Engins.',
    titleEn: 'Utility & Heavy Machinery.',
    subFr: 'Pelles, camions, fourgons et équipements de chantier vérifiés.',
    subEn: 'Verified excavators, trucks, vans and construction equipment.',
  },
];

const EXTRAS_LIST = [
  'ABS',
  'Accès handicapés',
  'Antidémarrage',
  "Assistance au freinage d'urgence",
  'Assistance de démarrage en côte',
  "Assistant d'angle mort",
  'Assistant de vision nocturne',
  'Assistant feux de route',
  'Avertisseur de franchissement de ligne',
  'Capteur de lumière',
  'Capteur de pluie',
  'Contrôle de la pression des pneus',
  'Direction assistée',
  'Éclairage adaptatif',
  'ESP',
  'Fermeture centralisée',
  'Feux de jour LED',
  'Galerie de toit',
  'Hayon électrique',
  'Jantes alliage',
  'Pack sport',
  'Phare antibrouillard',
  'Phares LED',
  'Phares au xénon',
  'Roue de secours',
  'Suspension pneumatique',
  'Système Stop & Start',
  'Toit ouvrant',
  'Toit panoramique',
  'Verrouillage centralisé sans clé',
  'Vitres teintées',
];

const INTERIOR_FEATURES = [
  'Accoudoir',
  'Affichage tête haute',
  'Android Auto',
  'Apple CarPlay',
  'Bluetooth',
  'Chargement par induction pour smartphones',
  'Cockpit numérique',
  'Commande vocale',
  "Éclairage d'ambiance",
  'Écran tactile',
  'GPS',
  'Isofix',
  'Kit mains libres',
  'Ordinateur de bord',
  'Port USB',
  'Réglage électrique des sièges',
  'Rétroviseur extérieur électrique',
  'Rétroviseurs extérieurs rabattables électriquement',
  'Sièges chauffants',
  'Sièges sport',
  "Système d'alarme",
  'Système de sonorisation',
  'Vitres électriques',
  'Volant en cuir',
  'Volant multifonction',
];

const INTERIOR_COLORS = [
  { name: 'beige', hex: '#D8C3A5' },
  { name: 'Noir', hex: '#18181B' },
  { name: 'bleu', hex: '#3B82F6' },
  { name: 'brun', hex: '#78350F' },
  { name: 'gris', hex: '#9CA3AF' },
  { name: 'rouge', hex: '#EF4444' },
];

const SECTION_TABS = [
  { id: 'donnees-principales', fr: 'Données principales', en: 'Basic data' },
  { id: 'donnees-techniques', fr: 'Données techniques', en: 'Technical data' },
  { id: 'exterieur', fr: 'Extérieur', en: 'Exterior' },
  { id: 'interieur', fr: 'Intérieur', en: 'Interior' },
  { id: 'details-offre', fr: "Détails de l'offre", en: 'Offer details' },
];

const SPARE_PART_SECTION_TABS = [
  { id: 'sp-identification', fr: 'Identification & Type', en: 'Identification & Type' },
  { id: 'sp-compatibilite', fr: 'Compatibilité & Budget', en: 'Compatibility & Budget' },
  { id: 'sp-etat-vendeur', fr: 'État, Lieu & Vendeur', en: 'Condition, Location & Seller' },
];

const SPARE_PART_TYPES_FALLBACK = [
  { value: 'moteur', label_fr: 'Moteur & Allumage', label_en: 'Engine & Ignition' },
  { value: 'freinage', label_fr: 'Freinage', label_en: 'Braking' },
  { value: 'suspension', label_fr: 'Suspension & Direction', label_en: 'Suspension & Steering' },
  { value: 'carrosserie', label_fr: 'Carrosserie', label_en: 'Bodywork' },
  { value: 'electricite', label_fr: 'Électricité & Batterie', label_en: 'Electrical & Battery' },
  { value: 'filtration', label_fr: 'Filtration & Entretien', label_en: 'Filtration & Service' },
  { value: 'pneumatiques', label_fr: 'Pneumatiques & Jantes', label_en: 'Tires & Rims' },
  { value: 'transmission', label_fr: 'Transmission & Embrayage', label_en: 'Transmission & Clutch' },
  { value: 'refroidissement', label_fr: 'Refroidissement & Clim', label_en: 'Cooling & A/C' },
  { value: 'echappement', label_fr: 'Échappement', label_en: 'Exhaust' },
  { value: 'eclairage', label_fr: 'Éclairage & Optiques', label_en: 'Lighting' },
  { value: 'interieur', label_fr: 'Habitacle & Intérieur', label_en: 'Interior' },
];

const SPARE_PART_MANUFACTURERS_FALLBACK = [
  'Bosch',
  'Valeo',
  'Brembo',
  'Monroe',
  'Mann-Filter',
  'Michelin',
  'Denso',
  'KYB',
  'NGK',
  'Mahle',
  'Continental',
  'SKF',
  'Origine OEM',
];

export function DetailedSearchPage() {
  const { lang, meta, token, setAuthModalOpen } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [total, setTotal] = useState<number>(meta?.total_active ?? 0);
  const [activeTab, setActiveTab] = useState('donnees-principales');
  const [savedMsg, setSavedMsg] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [hideFeedback, setHideFeedback] = useState(false);
  const [powerUnit, setPowerUnit] = useState<'ch' | 'kw'>('ch');
  const [heroSlide, setHeroSlide] = useState(0);
  const [spareMeta, setSpareMeta] = useState<SparePartMeta | null>(null);
  const [promoVehicle, setPromoVehicle] = useState<Vehicle | null>(null);
  const [promoPart, setPromoPart] = useState<SparePart | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % DETAILED_HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const getParam = (k: string) => searchParams.get(k) || '';

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key === 'brand_id') next.delete('car_model_id');
    setSearchParams(next, { replace: true });
  };

  const resetAll = () => {
    setSearchParams({}, { replace: true });
  };

  const activeCategory = getParam('vehicle_type') || 'car';
  const isSpareParts = activeCategory === 'spare_parts';
  const isMoto = activeCategory === 'moto';
  const isHeavy = activeCategory === 'heavy_machinery';
  const isUtility = activeCategory === 'utility';
  const isPickup = activeCategory === 'pickup';

  const activeBodyTypeCards =
    BODY_TYPE_CARDS_BY_CATEGORY[activeCategory] || BODY_TYPE_CARDS_BY_CATEGORY.car;

  const activeExtrasList = isMoto
    ? MOTO_EXTRAS_LIST
    : isPickup
      ? PICKUP_EXTRAS_LIST
      : isUtility
        ? UTILITY_EXTRAS_LIST
        : isHeavy
          ? HEAVY_EXTRAS_LIST
          : EXTRAS_LIST;

  const visibleSectionTabs = isSpareParts
    ? SPARE_PART_SECTION_TABS
    : isMoto || isHeavy
      ? SECTION_TABS.filter((t) => t.id !== 'interieur')
      : SECTION_TABS;

  const CATEGORY_OPTIONS = [
    { id: 'car', fr: 'Voitures', en: 'Cars' },
    { id: 'moto', fr: 'Motos', en: 'Motorbikes' },
    { id: 'pickup', fr: '4x4 / Pick-up', en: '4x4 / Pick-up' },
    { id: 'utility', fr: 'Utilitaires', en: 'Utility' },
    { id: 'heavy_machinery', fr: 'Engins lourds', en: 'Heavy machinery' },
    { id: 'spare_parts', fr: 'Pièces détachées', en: 'Spare parts' },
  ];

  const activeCategoryObj = CATEGORY_OPTIONS.find((c) => c.id === activeCategory) || CATEGORY_OPTIONS[0];

  useEffect(() => {
    apiRequest<SparePartMeta>('/spare-parts/meta')
      .then(setSpareMeta)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setActiveTab(isSpareParts ? 'sp-identification' : 'donnees-principales');
    if (isSpareParts) {
      setPromoVehicle(null);
      apiRequest<{ data: SparePart[] }>('/spare-parts?featured=1&per_page=1')
        .then((res) => {
          if (res.data.length > 0) {
            setPromoPart(res.data[0]);
          } else {
            return apiRequest<{ data: SparePart[] }>('/spare-parts?per_page=1').then((r2) => {
              setPromoPart(r2.data[0] ?? null);
            });
          }
        })
        .catch(() => setPromoPart(null));
      return;
    }

    setPromoPart(null);
    apiRequest<{ data: Vehicle[] }>(`/vehicles?vehicle_type=${encodeURIComponent(activeCategory)}&featured=1&per_page=1`)
      .then((res) => {
        if (res.data.length > 0) {
          setPromoVehicle(res.data[0]);
        } else {
          return apiRequest<{ data: Vehicle[] }>(`/vehicles?vehicle_type=${encodeURIComponent(activeCategory)}&per_page=1`).then((r2) => {
            setPromoVehicle(r2.data[0] ?? null);
          });
        }
      })
      .catch(() => setPromoVehicle(null));
  }, [activeCategory, isSpareParts]);

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    params.set('per_page', '1');
    if (isSpareParts) {
      params.delete('vehicle_type');
      apiRequest<{ total: number }>(`/spare-parts?${params.toString()}`)
        .then((res) => setTotal(res.total))
        .catch(() => {});
      return;
    }
    apiRequest<{ total: number }>(`/vehicles?${params.toString()}`)
      .then((res) => setTotal(res.total))
      .catch(() => {});
  }, [searchParams, isSpareParts]);

  const handleSearch = () => {
    const params = new URLSearchParams(searchParams);
    if (isSpareParts) {
      params.delete('vehicle_type');
      navigate(`/pieces-detachees/recherche?${params.toString()}`);
      return;
    }
    navigate(`/recherche?${params.toString()}`);
  };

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
        .join(' • ') || (lang === 'fr' ? 'Recherche détaillée Cameroun' : 'Detailed search Cameroon');

    await apiRequest('/saved-searches', {
      method: 'POST',
      body: JSON.stringify({ name: label, filters_json: filtersObj }),
    });
    setSavedMsg(lang === 'fr' ? 'Recherche enregistrée !' : 'Search saved!');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const scrollToSection = (id: string) => {
    setActiveTab(id);
    const el = document.getElementById(id);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 84;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const selectedBrand = meta?.brands.find((b) => String(b.id) === getParam('brand_id'));
  const models = selectedBrand?.car_models ?? [];
  const selectedModel = models.find((m) => String(m.id) === getParam('car_model_id'));
  const formattedTotal = new Intl.NumberFormat('fr-FR').format(total);

  // Active filter chips for floating bottom bar
  const activeChips: { key: string; label: string }[] = [];
  if (getParam('vehicle_type')) activeChips.push({ key: 'vehicle_type', label: getParam('vehicle_type') === 'heavy_machinery' ? (lang === 'fr' ? 'Engins lourds' : 'Heavy machinery') : getParam('vehicle_type') });
  if (getParam('listing_type')) activeChips.push({ key: 'listing_type', label: getParam('listing_type') === 'rent' ? (lang === 'fr' ? 'À louer' : 'For rent') : (lang === 'fr' ? 'À vendre' : 'For sale') });
  if (selectedBrand) activeChips.push({ key: 'brand_id', label: `${lang === 'fr' ? 'Marque' : 'Make'}: ${selectedBrand.name}` });
  if (selectedModel) activeChips.push({ key: 'car_model_id', label: `${lang === 'fr' ? 'Modèle' : 'Model'}: ${selectedModel.name}` });
  if (getParam('body_type')) activeChips.push({ key: 'body_type', label: `${lang === 'fr' ? 'Type' : 'Type'}: ${getParam('body_type')}` });
  if (getParam('price_max')) activeChips.push({ key: 'price_max', label: `${lang === 'fr' ? 'Prix max' : 'Max price'}: ${formatFcfa(Number(getParam('price_max')))}` });
  if (getParam('year_min')) activeChips.push({ key: 'year_min', label: `${lang === 'fr' ? 'Année dès' : 'From'}: ${getParam('year_min')}` });
  if (getParam('mileage_max')) activeChips.push({ key: 'mileage_max', label: `Km max: ${getParam('mileage_max')}` });
  if (getParam('condition')) activeChips.push({ key: 'condition', label: getConditionLabel(getParam('condition'), lang) });
  if (getParam('city')) activeChips.push({ key: 'city', label: `${lang === 'fr' ? 'Ville' : 'City'}: ${getParam('city')}` });
  if (getParam('fuel_type')) activeChips.push({ key: 'fuel_type', label: getFuelLabel(getParam('fuel_type'), lang) });
  if (getParam('transmission')) activeChips.push({ key: 'transmission', label: getTransmissionLabel(getParam('transmission'), lang) });
  if (getParam('color')) activeChips.push({ key: 'color', label: `${lang === 'fr' ? 'Couleur' : 'Color'}: ${getParam('color')}` });
  if (getParam('feature')) activeChips.push({ key: 'feature', label: getParam('feature') });
  if (getParam('part_type')) activeChips.push({ key: 'part_type', label: `${lang === 'fr' ? 'Type pièce' : 'Part type'}: ${getParam('part_type')}` });
  if (getParam('vehicle_category')) activeChips.push({ key: 'vehicle_category', label: `${lang === 'fr' ? 'Véhicule' : 'Vehicle'}: ${getParam('vehicle_category')}` });
  if (getParam('compatible_brand')) activeChips.push({ key: 'compatible_brand', label: `${lang === 'fr' ? 'Marque compat.' : 'Compat. make'}: ${getParam('compatible_brand')}` });
  if (getParam('manufacturer')) activeChips.push({ key: 'manufacturer', label: `${lang === 'fr' ? 'Équipementier' : 'Maker'}: ${getParam('manufacturer')}` });
  if (getParam('oem_reference')) activeChips.push({ key: 'oem_reference', label: `OEM: ${getParam('oem_reference')}` });
  if (getParam('price_min')) activeChips.push({ key: 'price_min', label: `${lang === 'fr' ? 'Prix min' : 'Min price'}: ${formatFcfa(Number(getParam('price_min')))}` });
  if (getParam('min_qty')) activeChips.push({ key: 'min_qty', label: `${lang === 'fr' ? 'Qté min' : 'Min qty'}: ${getParam('min_qty')}` });
  if (getParam('neighborhood')) activeChips.push({ key: 'neighborhood', label: `${lang === 'fr' ? 'Quartier' : 'Area'}: ${getParam('neighborhood')}` });
  if (getParam('verified_only') === '1') activeChips.push({ key: 'verified_only', label: lang === 'fr' ? 'Vendeurs vérifiés' : 'Verified sellers' });
  if (getParam('featured') === '1') activeChips.push({ key: 'featured', label: lang === 'fr' ? 'À la une' : 'Featured' });
  if (getParam('q')) activeChips.push({ key: 'q', label: `"${getParam('q')}"` });

  const inputCls =
    'w-full rounded-md border border-[#353742] bg-[#131418] px-3 py-2.5 text-xs text-white placeholder-gray-400 focus:border-[#FA3C00] focus:outline-none';

  const sparePartTypes = spareMeta?.part_types ?? SPARE_PART_TYPES_FALLBACK;
  const spareManufacturers = spareMeta?.manufacturers ?? SPARE_PART_MANUFACTURERS_FALLBACK;

  const promoCard = isSpareParts ? (
    promoPart ? (
      <Link
        to={`/pieces-detachees/${promoPart.id}`}
        className="group block overflow-hidden rounded-xl border border-[#2B2D35] bg-[#131418] transition hover:border-[#FA3C00]"
      >
        <div className="relative h-36 overflow-hidden bg-[#18191E]">
          <img
            src={getSparePartImage(promoPart)}
            alt={promoPart.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
          <span className="absolute left-2.5 top-2.5 rounded bg-[#FA3C00] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
            {lang === 'fr' ? 'Annonce pièce à la une' : 'Featured part'}
          </span>
        </div>
        <div className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#FA3C00]">
            {promoPart.manufacturer || promoPart.part_type} · {promoPart.city}
          </p>
          <p className="mt-1 line-clamp-2 text-sm font-extrabold text-white group-hover:text-[#FA3C00]">
            {promoPart.title}
          </p>
          <p className="mt-1.5 text-base font-black text-white">
            {formatFcfa(promoPart.price_fcfa)}
          </p>
          <span className="mt-3 block w-full rounded-md bg-white py-2 text-center text-xs font-bold text-[#121316] transition group-hover:bg-[#FA3C00] group-hover:text-white">
            {lang === 'fr' ? 'Voir cette pièce' : 'View this part'}
          </span>
        </div>
      </Link>
    ) : (
      <Link
        to="/pieces-detachees"
        className="group block overflow-hidden rounded-xl border border-[#2B2D35] bg-[#131418] p-4 transition hover:border-[#FA3C00]"
      >
        <p className="text-[11px] font-bold uppercase tracking-wide text-[#FA3C00]">
          MboaAuto.cm
        </p>
        <p className="mt-1 text-sm font-extrabold text-white">
          {lang === 'fr' ? 'Pièces détachées d’origine' : 'Genuine spare parts'}
        </p>
        <span className="mt-3 block w-full rounded-md bg-white py-2 text-center text-xs font-bold text-[#121316]">
          {lang === 'fr' ? 'Voir le catalogue' : 'Browse catalog'}
        </span>
      </Link>
    )
  ) : promoVehicle ? (
    <Link
      to={`/vehicule/${promoVehicle.id}`}
      className="group block overflow-hidden rounded-xl border border-[#2B2D35] bg-[#131418] transition hover:border-[#FA3C00]"
    >
      <div className="relative h-36 overflow-hidden bg-[#18191E]">
        <img
          src={
            promoVehicle.images?.[0]?.path ||
            'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=600&q=75'
          }
          alt={promoVehicle.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <span className="absolute left-2.5 top-2.5 rounded bg-[#FA3C00] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
          {activeCategoryObj[lang === 'fr' ? 'fr' : 'en']}
        </span>
      </div>
      <div className="p-4">
        <p className="text-[11px] font-bold uppercase tracking-wide text-[#FA3C00]">
          {promoVehicle.brand?.name || 'MboaAuto'} · {promoVehicle.city}
        </p>
        <p className="mt-1 line-clamp-2 text-sm font-extrabold text-white group-hover:text-[#FA3C00]">
          {promoVehicle.title}
        </p>
        <p className="mt-1.5 text-base font-black text-white">
          {formatFcfa(promoVehicle.price_fcfa)}
          {promoVehicle.listing_type === 'rent' && (
            <span className="ml-1 text-[11px] font-semibold text-gray-400">
              {lang === 'fr' ? '/ jour' : '/ day'}
            </span>
          )}
        </p>
        <span className="mt-3 block w-full rounded-md bg-white py-2 text-center text-xs font-bold text-[#121316] transition group-hover:bg-[#FA3C00] group-hover:text-white">
          {lang === 'fr' ? "Voir l'annonce" : 'View listing'}
        </span>
      </div>
    </Link>
  ) : (
    <Link
      to={`/recherche?vehicle_type=${encodeURIComponent(activeCategory)}`}
      className="group block overflow-hidden rounded-xl border border-[#2B2D35] bg-[#131418] p-4 transition hover:border-[#FA3C00]"
    >
      <p className="text-[11px] font-bold uppercase tracking-wide text-[#FA3C00]">
        MboaAuto.cm
      </p>
      <p className="mt-1 text-sm font-extrabold text-white">
        {lang === 'fr' ? `Offres ${activeCategoryObj.fr}` : `${activeCategoryObj.en} offers`}
      </p>
      <span className="mt-3 block w-full rounded-md bg-white py-2 text-center text-xs font-bold text-[#121316]">
        {lang === 'fr' ? 'Découvrir' : 'Discover'}
      </span>
    </Link>
  );

  return (
    <div className="bg-[#121316] pb-24 text-gray-100">
      {/* Top Hero Banner (Carrousel défilant) */}
      <section className="relative h-56 w-full overflow-hidden sm:h-64">
        {DETAILED_HERO_SLIDES.map((slide, idx) => (
          <div
            key={slide.titleFr}
            className={`absolute inset-0 transition-opacity duration-700 ${
              idx === heroSlide ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            <img
              src={slide.image}
              alt={lang === 'fr' ? slide.titleFr : slide.titleEn}
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#121316]/85 via-[#121316]/50 to-transparent" />
            <div className="relative mx-auto flex h-full max-w-[1060px] flex-col justify-center px-4 sm:px-6">
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                {lang === 'fr' ? slide.titleFr : slide.titleEn}
              </h2>
              <p className="mt-2 max-w-xl text-sm text-gray-100 sm:text-base">
                {lang === 'fr' ? slide.subFr : slide.subEn}
              </p>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() => setHeroSlide((prev) => (prev - 1 + DETAILED_HERO_SLIDES.length) % DETAILED_HERO_SLIDES.length)}
          aria-label="Slide précédent"
          className="absolute left-3 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-sm transition hover:border-[#FA3C00] sm:left-5 sm:h-9 sm:w-9"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setHeroSlide((prev) => (prev + 1) % DETAILED_HERO_SLIDES.length)}
          aria-label="Slide suivant"
          className="absolute right-3 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-sm transition hover:border-[#FA3C00] sm:right-5 sm:h-9 sm:w-9"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5">
          {DETAILED_HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.titleFr}
              type="button"
              onClick={() => setHeroSlide(idx)}
              aria-label={`Diapositive ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === heroSlide ? 'w-6 bg-[#FA3C00]' : 'w-1.5 bg-white/50 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Breadcrumb */}
      <div className="mx-auto max-w-[1060px] px-4 pt-4 text-xs text-gray-400 sm:px-6">
        <nav className="flex items-center gap-1.5">
          <Link to="/" className="hover:text-white">
            {lang === 'fr' ? 'Page de démarrage' : 'Home'}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-gray-200">
            {lang === 'fr' ? 'Mes critères de recherche' : 'My search criteria'}
          </span>
        </nav>
      </div>

      {/* Main Title + Action Bar */}
      <div className="mx-auto flex max-w-[1060px] flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
          {lang === 'fr'
            ? `Recherche détaillée : ${activeCategoryObj.fr}`
            : `Detailed search: ${activeCategoryObj.en}`}
        </h1>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={handleSaveSearch}
            className="flex items-center gap-1.5 text-xs font-medium text-gray-200 transition hover:text-white"
          >
            <Star className="h-4 w-4" />
            <span>{savedMsg || (lang === 'fr' ? 'Enregistrer cette recherche' : 'Save this search')}</span>
          </button>
          <button
            type="button"
            onClick={handleSearch}
            className="flex items-center gap-2 rounded-md bg-[#FA3C00] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#D93400]"
          >
            <Search className="h-4 w-4" />
            <span>
              {formattedTotal} {lang === 'fr' ? 'Offres' : 'Offers'}
            </span>
          </button>
        </div>
      </div>

      {/* Category Switcher Bar */}
      <div className="mx-auto mb-3 max-w-[1060px] px-4 sm:px-6">
        <div className="flex flex-wrap gap-2">
          {CATEGORY_OPTIONS.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateParam('vehicle_type', cat.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'border-[#FA3C00] bg-[#FA3C00] text-white'
                    : 'border-[#2B2D35] bg-[#1C1D22] text-gray-300 hover:border-gray-500 hover:text-white'
                }`}
              >
                {cat.id === 'spare_parts' ? <Cog className="h-3.5 w-3.5" /> : <Car className="h-3.5 w-3.5" />}
                <span>{lang === 'fr' ? cat.fr : cat.en}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sticky Section Anchor Bar */}
      <div className="sticky top-0 z-30 border-y border-[#2B2D35] bg-[#16171C]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1060px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {visibleSectionTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => scrollToSection(tab.id)}
                  className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? 'border-[#FA3C00] bg-[#1C1D22] text-[#FA3C00]'
                      : 'border-[#2B2D35] bg-[#1C1D22] text-gray-200 hover:border-gray-500'
                  }`}
                >
                  {lang === 'fr' ? tab.fr : tab.en}
                </button>
              );
            })}
          </div>

          <div className="hidden items-center gap-4 md:flex">
            <button
              type="button"
              onClick={handleSaveSearch}
              className="flex items-center gap-1.5 text-xs font-medium text-gray-200 hover:text-white"
            >
              <Star className="h-3.5 w-3.5" />
              <span>{savedMsg || (lang === 'fr' ? 'Enregistrer cette recherche' : 'Save search')}</span>
            </button>
            <button
              type="button"
              onClick={handleSearch}
              className="flex items-center gap-2 rounded-md bg-[#FA3C00] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#D93400]"
            >
              <Search className="h-3.5 w-3.5" />
              <span>
                {formattedTotal} {lang === 'fr' ? 'Offres' : 'Offers'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Form Cards Container */}
      <div className="mx-auto mt-6 max-w-[1060px] space-y-6 px-4 sm:px-6">
        {isSpareParts ? (
          <>
          {/* SECTION 1 PIÈCES: IDENTIFICATION & TYPE */}
          <section
            id="sp-identification"
            className="space-y-6 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6"
          >
            <h2 className="text-lg font-extrabold text-white">
              {lang === 'fr' ? 'Identification & Type de pièce' : 'Identification & Part Type'}
            </h2>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-white">
                  {lang === 'fr' ? 'Mot-clé / Désignation' : 'Keyword / Part name'}
                </label>
                <input
                  type="text"
                  value={getParam('q')}
                  onChange={(e) => updateParam('q', e.target.value)}
                  placeholder={lang === 'fr' ? 'Turbo, plaquettes, alternateur...' : 'Turbo, brake pads, alternator...'}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-white">
                  {lang === 'fr' ? 'Référence OEM / Constructeur' : 'OEM / Part reference'}
                </label>
                <input
                  type="text"
                  value={getParam('oem_reference')}
                  onChange={(e) => updateParam('oem_reference', e.target.value)}
                  placeholder="Ex: 0986494580, 27060-0V010..."
                  className={inputCls}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-white">
                  {lang === 'fr' ? 'Équipementier / Fabricant' : 'Manufacturer'}
                </label>
                <select
                  value={getParam('manufacturer')}
                  onChange={(e) => updateParam('manufacturer', e.target.value)}
                  className={inputCls}
                >
                  <option value="">{lang === 'fr' ? 'Tous les fabricants' : 'All manufacturers'}</option>
                  {spareManufacturers.map((m) => {
                    const name = typeof m === 'string' ? m : m.name;
                    return <option key={name} value={name}>{name}</option>;
                  })}
                </select>
              </div>
            </div>

            <div className="border-t border-[#2B2D35] pt-5">
              <p className="mb-3 text-xs font-bold text-white">
                {lang === 'fr' ? 'Catégorie de pièce détachée' : 'Spare part category'}
              </p>
              <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {sparePartTypes.map((pt) => {
                  const selected = getParam('part_type') === pt.value;
                  return (
                    <button
                      key={pt.value}
                      type="button"
                      onClick={() => updateParam('part_type', selected ? '' : pt.value)}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition ${
                        selected
                          ? 'border-[#FA3C00] bg-[#FA3C00]/15 text-white'
                          : 'border-[#2B2D35] bg-[#131418] text-gray-200 hover:border-gray-500'
                      }`}
                    >
                      <span>{lang === 'fr' ? pt.label_fr : pt.label_en}</span>
                      {selected && <span className="h-2 w-2 rounded-full bg-[#FA3C00]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SECTION 2 PIÈCES: COMPATIBILITÉ & BUDGET + PROMO CARD */}
          <section
            id="sp-compatibilite"
            className="space-y-6 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6"
          >
            <h2 className="text-lg font-extrabold text-white">
              {lang === 'fr' ? 'Compatibilité véhicule & Budget' : 'Vehicle compatibility & Budget'}
            </h2>

            <div className="grid gap-6 lg:grid-cols-[1fr_290px]">
              <div className="space-y-5">
                <div>
                  <p className="mb-2 text-xs font-bold text-white">
                    {lang === 'fr' ? 'Type de véhicule compatible' : 'Compatible vehicle type'}
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {[
                      { value: '', label: lang === 'fr' ? 'Tous' : 'All' },
                      { value: 'car', label: lang === 'fr' ? 'Voitures' : 'Cars' },
                      { value: 'moto', label: 'Motos' },
                      { value: 'utility', label: lang === 'fr' ? 'Utilitaires & Camions' : 'Utility & Trucks' },
                      { value: 'heavy_machinery', label: lang === 'fr' ? 'Engins lourds' : 'Heavy machinery' },
                    ].map((opt) => {
                      const active = getParam('vehicle_category') === opt.value;
                      return (
                        <button
                          key={opt.value || 'all-vc'}
                          type="button"
                          onClick={() => updateParam('vehicle_category', opt.value)}
                          className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
                            active
                              ? 'border-[#FA3C00] bg-[#FA3C00] text-white'
                              : 'border-[#2B2D35] bg-[#131418] text-gray-200 hover:border-gray-500'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-white">
                      {lang === 'fr' ? 'Marque de véhicule compatible' : 'Compatible vehicle make'}
                    </label>
                    <SearchableSelect
                      value={getParam('compatible_brand')}
                      onChange={(val) => updateParam('compatible_brand', val)}
                      options={(meta?.brands ?? []).map((b) => ({ value: b.name, label: b.name }))}
                      placeholder={lang === 'fr' ? 'Toutes les marques' : 'All makes'}
                      searchPlaceholder={lang === 'fr' ? 'Rechercher une marque...' : 'Search make...'}
                      emptyLabel={lang === 'fr' ? 'Toutes les marques' : 'All makes'}
                      noResultsLabel={lang === 'fr' ? 'Aucun résultat' : 'No results'}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-white">
                      {lang === 'fr' ? 'Quantité minimale en stock' : 'Minimum stock quantity'}
                    </label>
                    <select
                      value={getParam('min_qty')}
                      onChange={(e) => updateParam('min_qty', e.target.value)}
                      className={inputCls}
                    >
                      <option value="">{lang === 'fr' ? 'Peu importe (1+)' : 'Any (1+)'}</option>
                      <option value="2">2+ {lang === 'fr' ? 'unités' : 'units'}</option>
                      <option value="5">5+ {lang === 'fr' ? 'unités' : 'units'}</option>
                      <option value="10">10+ {lang === 'fr' ? 'unités (gros)' : 'units (bulk)'}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-bold text-white">
                    {lang === 'fr' ? 'Fourchette de prix (FCFA)' : 'Price range (FCFA)'}
                  </p>
                  <div className="grid max-w-md grid-cols-2 gap-3">
                    <select
                      value={getParam('price_min')}
                      onChange={(e) => updateParam('price_min', e.target.value)}
                      className={inputCls}
                    >
                      <option value="">{lang === 'fr' ? 'Min. FCFA' : 'Min. FCFA'}</option>
                      <option value="10000">10 000 FCFA</option>
                      <option value="25000">25 000 FCFA</option>
                      <option value="50000">50 000 FCFA</option>
                      <option value="100000">100 000 FCFA</option>
                      <option value="250000">250 000 FCFA</option>
                      <option value="500000">500 000 FCFA</option>
                    </select>
                    <select
                      value={getParam('price_max')}
                      onChange={(e) => updateParam('price_max', e.target.value)}
                      className={inputCls}
                    >
                      <option value="">{lang === 'fr' ? 'Max. FCFA' : 'Max. FCFA'}</option>
                      <option value="50000">50 000 FCFA</option>
                      <option value="100000">100 000 FCFA</option>
                      <option value="250000">250 000 FCFA</option>
                      <option value="500000">500 000 FCFA</option>
                      <option value="1000000">1 000 000 FCFA</option>
                      <option value="3000000">3 000 000 FCFA</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Right Promo Card dynamique */}
              {promoCard}
            </div>
          </section>

          {/* SECTION 3 PIÈCES: ÉTAT, LOCALISATION & VENDEUR */}
          <section
            id="sp-etat-vendeur"
            className="space-y-6 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6"
          >
            <h2 className="text-lg font-extrabold text-white">
              {lang === 'fr' ? 'État, Localisation & Vendeur' : 'Condition, Location & Seller'}
            </h2>

            <div>
              <p className="mb-2 text-xs font-bold text-white">
                {lang === 'fr' ? 'État de la pièce' : 'Part condition'}
              </p>
              <div className="flex flex-wrap gap-3 text-xs text-gray-200">
                {[
                  { value: '', label: lang === 'fr' ? 'Tous les états' : 'All conditions' },
                  { value: 'neuf', label: lang === 'fr' ? 'Neuf' : 'New' },
                  { value: 'reconditionne', label: lang === 'fr' ? 'Reconditionné' : 'Refurbished' },
                  { value: 'occasion', label: lang === 'fr' ? 'Occasion' : 'Used' },
                ].map((opt) => (
                  <label key={opt.value || 'all-cond'} className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#2B2D35] bg-[#131418] px-3.5 py-2">
                    <input
                      type="radio"
                      name="part-condition-detail"
                      checked={getParam('condition') === opt.value}
                      onChange={() => updateParam('condition', opt.value)}
                      className="accent-[#FA3C00]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid gap-4 border-t border-[#2B2D35] pt-5 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-white">
                  {lang === 'fr' ? 'Ville' : 'City'}
                </label>
                <select
                  value={getParam('city')}
                  onChange={(e) => updateParam('city', e.target.value)}
                  className={inputCls}
                >
                  <option value="">{lang === 'fr' ? 'Toutes les villes' : 'All cities'}</option>
                  {meta?.cities.map((c) => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-white">
                  {lang === 'fr' ? 'Quartier / Zone' : 'Neighborhood / Zone'}
                </label>
                <input
                  type="text"
                  value={getParam('neighborhood')}
                  onChange={(e) => updateParam('neighborhood', e.target.value)}
                  placeholder="Ex: Ndokoti, Akwa, Mvan..."
                  className={inputCls}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-white">
                  {lang === 'fr' ? 'Trier les résultats' : 'Sort results'}
                </label>
                <select
                  value={getParam('sort')}
                  onChange={(e) => updateParam('sort', e.target.value)}
                  className={inputCls}
                >
                  <option value="">{lang === 'fr' ? 'Pertinence & À la une' : 'Relevance & Featured'}</option>
                  <option value="price_asc">{lang === 'fr' ? 'Prix croissant' : 'Price: low to high'}</option>
                  <option value="price_desc">{lang === 'fr' ? 'Prix décroissant' : 'Price: high to low'}</option>
                  <option value="newest">{lang === 'fr' ? 'Plus récentes' : 'Newest first'}</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-5 border-t border-[#2B2D35] pt-5 text-xs text-gray-200">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={getParam('verified_only') === '1'}
                  onChange={(e) => updateParam('verified_only', e.target.checked ? '1' : '')}
                  className="accent-[#FA3C00]"
                />
                <span>{lang === 'fr' ? 'Vendeurs & garages vérifiés uniquement' : 'Verified sellers & garages only'}</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={getParam('featured') === '1'}
                  onChange={(e) => updateParam('featured', e.target.checked ? '1' : '')}
                  className="accent-[#FA3C00]"
                />
                <span>{lang === 'fr' ? 'Annonces à la une uniquement' : 'Featured listings only'}</span>
              </label>
            </div>
          </section>
          </>
        ) : (
        <>
        {/* SECTION 1: DONNÉES PRINCIPALES */}
        <section
          id="donnees-principales"
          className="space-y-6 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6"
        >
          <h2 className="text-lg font-extrabold text-white">
            {lang === 'fr' ? 'Données principales' : 'Basic data'}
          </h2>

          {/* Marque / Modèle / Version */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">
                {lang === 'fr' ? 'Marque' : 'Make'}
              </label>
              <SearchableSelect
                value={getParam('brand_id')}
                onChange={(val) => updateParam('brand_id', val)}
                options={(meta?.brands ?? []).map((b) => ({ value: String(b.id), label: b.name }))}
                placeholder={lang === 'fr' ? 'Tous' : 'All'}
                searchPlaceholder={lang === 'fr' ? 'Rechercher une marque...' : 'Search make...'}
                emptyLabel={lang === 'fr' ? 'Tous' : 'All'}
                noResultsLabel={lang === 'fr' ? 'Aucun résultat' : 'No results'}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">
                {lang === 'fr' ? 'Modèle' : 'Model'}
              </label>
              <SearchableSelect
                value={getParam('car_model_id')}
                onChange={(val) => updateParam('car_model_id', val)}
                disabled={!getParam('brand_id')}
                options={models.map((m) => ({ value: String(m.id), label: m.name }))}
                placeholder={lang === 'fr' ? 'Tous' : 'All'}
                searchPlaceholder={lang === 'fr' ? 'Rechercher un modèle...' : 'Search model...'}
                emptyLabel={lang === 'fr' ? 'Tous' : 'All'}
                noResultsLabel={lang === 'fr' ? 'Aucun résultat' : 'No results'}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">Version</label>
              <input
                type="text"
                value={getParam('q')}
                onChange={(e) => updateParam('q', e.target.value)}
                placeholder={lang === 'fr' ? 'p. ex. GTI, Limited, Prado...' : 'e.g. GTI, Limited...'}
                className={`${inputCls} italic`}
              />
            </div>
          </div>

          <div className="space-y-1.5 text-xs text-gray-300">
            <button
              type="button"
              onClick={() => updateParam('brand_id', '')}
              className="flex items-center gap-1.5 hover:text-white"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>{lang === 'fr' ? 'Ajouter des véhicules' : 'Add vehicles'}</span>
            </button>
            <button
              type="button"
              onClick={() => updateParam('brand_id', '')}
              className="flex items-center gap-1.5 hover:text-white"
            >
              <MinusCircle className="h-3.5 w-3.5" />
              <span>{lang === 'fr' ? 'Exclure des véhicules' : 'Exclude vehicles'}</span>
            </button>
          </div>

          {/* Type de véhicule / Catégorie adaptée */}
          <div className="border-t border-[#2B2D35] pt-5">
            <p className="mb-3 text-xs font-bold text-white">
              {isMoto
                ? (lang === 'fr' ? 'Catégorie de moto' : 'Motorbike category')
                : isHeavy
                  ? (lang === 'fr' ? "Type d'engin" : 'Machinery type')
                  : isUtility
                    ? (lang === 'fr' ? "Type d'utilitaire" : 'Utility type')
                    : isPickup
                      ? (lang === 'fr' ? 'Type de 4x4 / Pick-up' : '4x4 / Pick-up type')
                      : (lang === 'fr' ? 'Carrosserie' : 'Body type')}
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {activeBodyTypeCards.map((bt) => {
                const checked = getParam('body_type') === bt.value;
                return (
                  <label
                    key={bt.value}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-2.5 text-xs transition ${
                      checked
                        ? 'border-[#FA3C00] bg-[#25262E] text-white'
                        : 'border-transparent text-gray-200 hover:bg-[#25262E]/60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => updateParam('body_type', checked ? '' : bt.value)}
                      className="rounded border-[#3A3D47] bg-[#131418] accent-[#7C5DFA]"
                    />
                    <Car className="h-4 w-4 shrink-0 text-gray-400" />
                    <span className="leading-tight">{lang === 'fr' ? bt.fr : bt.en}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Cylindrée (Moto) ou Heures (Engin) ou Sièges/Portes (Auto/Pick-up/Utilitaire) */}
          {isMoto ? (
            <div className="grid gap-4 border-t border-[#2B2D35] pt-5 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-white">
                  {lang === 'fr' ? 'Cylindrée (cm³)' : 'Engine displacement (cc)'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select className={inputCls}>
                    <option value="">de</option>
                    {[50, 125, 250, 400, 600, 750, 1000].map((cc) => (
                      <option key={cc} value={cc}>{cc} cm³</option>
                    ))}
                  </select>
                  <select className={inputCls}>
                    <option value="">max.</option>
                    {[125, 250, 500, 750, 1000, 1300].map((cc) => (
                      <option key={cc} value={cc}>{cc} cm³</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-white">
                  {lang === 'fr' ? 'Type de transmission' : 'Final drive'}
                </label>
                <select className={inputCls}>
                  <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                  <option value="chaine">{lang === 'fr' ? 'Chaîne' : 'Chain'}</option>
                  <option value="courroie">{lang === 'fr' ? 'Courroie' : 'Belt'}</option>
                  <option value="cardan">{lang === 'fr' ? 'Cardan' : 'Shaft'}</option>
                </select>
              </div>
            </div>
          ) : isHeavy ? (
            <div className="grid gap-4 border-t border-[#2B2D35] pt-5 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-white">
                  {lang === 'fr' ? "Heures d'utilisation max." : 'Max operating hours'}
                </label>
                <select className={inputCls}>
                  <option value="">{lang === 'fr' ? 'Toutes' : 'All'}</option>
                  {[1000, 2500, 5000, 8000, 10000, 15000].map((h) => (
                    <option key={h} value={h}>{h.toLocaleString('fr-FR')} h</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-white">
                  {lang === 'fr' ? 'Poids opérationnel' : 'Operating weight'}
                </label>
                <select className={inputCls}>
                  <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                  <option value="mini">{'< 5 tonnes (Mini)'}</option>
                  <option value="medium">{'5 - 15 tonnes'}</option>
                  <option value="heavy">{'15 - 30 tonnes'}</option>
                  <option value="extra">{'> 30 tonnes'}</option>
                </select>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 border-t border-[#2B2D35] pt-5 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-white">
                  {lang === 'fr' ? 'Nombre de sièges' : 'Number of seats'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select className={inputCls}>
                    <option value="">de</option>
                    {[2, 4, 5, 7, 9].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                  <select className={inputCls}>
                    <option value="">max.</option>
                    {[2, 4, 5, 7, 9].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-white">
                  {lang === 'fr' ? 'Nombre de portes' : 'Number of doors'}
                </label>
                <select className={inputCls}>
                  <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                  <option value="2/3">2/3</option>
                  <option value="4/5">4/5</option>
                  <option value="6/7">6/7</option>
                </select>
              </div>
            </div>
          )}

          {/* Porte coulissante (uniquement Voiture / Utilitaire) */}
          {(activeCategory === 'car' || isUtility) && (
          <div>
            <p className="mb-2 text-xs font-bold text-white">
              {lang === 'fr' ? 'Porte coulissante' : 'Sliding door'}
            </p>
            <div className="flex flex-wrap gap-5 text-xs text-gray-200">
              {[
                lang === 'fr' ? 'Tous' : 'All',
                lang === 'fr' ? 'Porte coulissante droite' : 'Right sliding door',
                lang === 'fr' ? 'Porte coulissante gauche' : 'Left sliding door',
                lang === 'fr' ? 'Porte coulissante deux côtés' : 'Both sides',
              ].map((opt, idx) => (
                <label key={opt} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="sliding-door"
                    defaultChecked={idx === 0}
                    className="accent-[#7C5DFA]"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>
          )}

          {/* Prix + Première immatriculation + Kilométrage + Promo Card */}
          <div className="grid gap-6 border-t border-[#2B2D35] pt-5 lg:grid-cols-[1fr_290px]">
            <div className="space-y-5">
              {/* Prix */}
              <div>
                <p className="mb-1.5 text-xs font-bold text-white">{lang === 'fr' ? 'Prix' : 'Price'}</p>
                <div className="grid max-w-md grid-cols-2 gap-3">
                  <select
                    value={getParam('price_min')}
                    onChange={(e) => updateParam('price_min', e.target.value)}
                    className={inputCls}
                  >
                    <option value="">de FCFA</option>
                    <option value="2000000">2 000 000 FCFA</option>
                    <option value="4000000">4 000 000 FCFA</option>
                    <option value="6000000">6 000 000 FCFA</option>
                    <option value="10000000">10 000 000 FCFA</option>
                    <option value="15000000">15 000 000 FCFA</option>
                  </select>
                  <select
                    value={getParam('price_max')}
                    onChange={(e) => updateParam('price_max', e.target.value)}
                    className={inputCls}
                  >
                    <option value="">max. FCFA</option>
                    <option value="5000000">5 000 000 FCFA</option>
                    <option value="8000000">8 000 000 FCFA</option>
                    <option value="12000000">12 000 000 FCFA</option>
                    <option value="20000000">20 000 000 FCFA</option>
                    <option value="35000000">35 000 000 FCFA</option>
                  </select>
                </div>
              </div>

              {/* Première immatriculation */}
              <div>
                <p className="mb-1.5 text-xs font-bold text-white">
                  {lang === 'fr' ? 'Première immatriculation' : 'First registration'}
                </p>
                <div className="grid max-w-md grid-cols-2 gap-3">
                  <select
                    value={getParam('year_min')}
                    onChange={(e) => updateParam('year_min', e.target.value)}
                    className={inputCls}
                  >
                    <option value="">de</option>
                    {getYearOptions(new Date().getFullYear(), 1900).map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                  <select
                    value={getParam('year_max')}
                    onChange={(e) => updateParam('year_max', e.target.value)}
                    className={inputCls}
                  >
                    <option value="">max.</option>
                    {getYearOptions(new Date().getFullYear(), 1900).map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Kilométrage */}
              <div>
                <p className="mb-1.5 text-xs font-bold text-white">
                  {lang === 'fr' ? 'Kilométrage' : 'Mileage'}
                </p>
                <div className="grid max-w-md grid-cols-2 gap-3">
                  <select
                    value={getParam('mileage_min')}
                    onChange={(e) => updateParam('mileage_min', e.target.value)}
                    className={inputCls}
                  >
                    <option value="">de km</option>
                    <option value="10000">10 000 km</option>
                    <option value="50000">50 000 km</option>
                    <option value="100000">100 000 km</option>
                  </select>
                  <select
                    value={getParam('mileage_max')}
                    onChange={(e) => updateParam('mileage_max', e.target.value)}
                    className={inputCls}
                  >
                    <option value="">max. km</option>
                    <option value="50000">50 000 km</option>
                    <option value="80000">80 000 km</option>
                    <option value="120000">120 000 km</option>
                    <option value="180000">180 000 km</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Right Promo Card dynamique selon la catégorie */}
            {promoCard}
          </div>

          {/* Catégorie de véhicule */}
          <div className="border-t border-[#2B2D35] pt-5">
            <p className="mb-2 text-xs font-bold text-white">{lang === 'fr' ? 'Catégorie de véhicule' : 'Vehicle category'}</p>
            <div className="flex flex-wrap gap-4 text-xs text-gray-200">
              {[
                { value: '', label: lang === 'fr' ? 'Tous' : 'All' },
                { value: 'car', label: lang === 'fr' ? 'Voitures' : 'Cars' },
                { value: 'pickup', label: '4x4 / Pick-up' },
                { value: 'moto', label: 'Motos' },
                { value: 'utility', label: lang === 'fr' ? 'Utilitaires' : 'Utility' },
                { value: 'heavy_machinery', label: lang === 'fr' ? 'Engins lourds' : 'Heavy machinery' },
              ].map((opt) => (
                <label key={opt.value || 'all-vt'} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="vehicle-type-detail"
                    checked={getParam('vehicle_type') === opt.value}
                    onChange={() => updateParam('vehicle_type', opt.value)}
                    className="accent-[#7C5DFA]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Type d'annonce (Vente / Location) */}
          <div className="border-t border-[#2B2D35] pt-5">
            <p className="mb-2 text-xs font-bold text-white">{lang === 'fr' ? 'Type d’annonce' : 'Listing type'}</p>
            <div className="flex flex-wrap gap-5 text-xs text-gray-200">
              {[
                { value: '', label: lang === 'fr' ? 'Tous' : 'All' },
                { value: 'sale', label: lang === 'fr' ? 'À vendre' : 'For sale' },
                { value: 'rent', label: lang === 'fr' ? 'À louer' : 'For rent' },
              ].map((opt) => (
                <label key={opt.value || 'all'} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="listing-type-detail"
                    checked={getParam('listing_type') === opt.value}
                    onChange={() => updateParam('listing_type', opt.value)}
                    className="accent-[#7C5DFA]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* État */}
          <div className="border-t border-[#2B2D35] pt-5">
            <p className="mb-2 text-xs font-bold text-white">{lang === 'fr' ? 'État' : 'Condition'}</p>
            <div className="flex flex-wrap gap-5 text-xs text-gray-200">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="cond-detail"
                  checked={getParam('condition') === ''}
                  onChange={() => updateParam('condition', '')}
                  className="accent-[#7C5DFA]"
                />
                <span>{lang === 'fr' ? 'Tous' : 'All'}</span>
              </label>
              {meta?.conditions.map((c) => (
                <label key={c.value} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="cond-detail"
                    checked={getParam('condition') === c.value}
                    onChange={() => updateParam('condition', c.value)}
                    className="accent-[#7C5DFA]"
                  />
                  <span>{lang === 'fr' ? c.label_fr : c.label_en}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Entretien */}
          <div>
            <p className="mb-2 text-xs font-bold text-white">{lang === 'fr' ? 'Entretien' : 'Maintenance'}</p>
            <div className="flex flex-wrap gap-5 text-xs text-gray-200">
              {[
                "Carnet d'entretien",
                'Conforme aux normes de sécurité',
                'Garantie',
                'Révision complète',
                'Véhicule non-fumeur',
              ].map((item) => (
                <label key={item} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={getParam('feature') === item}
                    onChange={(e) => updateParam('feature', e.target.checked ? item : '')}
                    className="rounded border-[#3A3D47] bg-[#131418] accent-[#7C5DFA]"
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Vendeur */}
          <div>
            <p className="mb-2 text-xs font-bold text-white">{lang === 'fr' ? 'Vendeur' : 'Seller'}</p>
            <div className="flex flex-wrap gap-5 text-xs text-gray-200">
              {[
                { val: '', label: lang === 'fr' ? 'Tous' : 'All' },
                { val: 'concessionnaire', label: lang === 'fr' ? 'Concessionnaire' : 'Dealer' },
                { val: 'particulier', label: lang === 'fr' ? 'Particulier' : 'Private' },
              ].map((s) => (
                <label key={s.label} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="seller-detail"
                    checked={getParam('account_type') === s.val}
                    onChange={() => updateParam('account_type', s.val)}
                    className="accent-[#7C5DFA]"
                  />
                  <span>{s.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Pays / Ville / Rayon */}
          <div className="grid gap-4 border-t border-[#2B2D35] pt-5 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">
                {lang === 'fr' ? 'Pays' : 'Country'}
              </label>
              <select className={inputCls}>
                <option value="CM">Cameroun</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">
                {lang === 'fr' ? 'Ville / Quartier' : 'City'}
              </label>
              <select
                value={getParam('city')}
                onChange={(e) => updateParam('city', e.target.value)}
                className={inputCls}
              >
                <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                {meta?.cities.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.count})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">
                {lang === 'fr' ? 'Rayon' : 'Radius'}
              </label>
              <select className={inputCls}>
                <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                <option value="10">+ 10 km</option>
                <option value="25">+ 25 km</option>
                <option value="50">+ 50 km</option>
                <option value="100">+ 100 km</option>
              </select>
            </div>
          </div>
        </section>

        {/* FEEDBACK EMOJI BANNER (Image 5) */}
        {!hideFeedback && (
          <div className="relative rounded-xl border border-[#2B2D35] bg-[#1C1D22] px-6 py-6 text-center">
            <button
              type="button"
              onClick={() => setHideFeedback(true)}
              aria-label="Fermer"
              className="absolute right-4 top-4 text-gray-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="text-sm font-bold text-white">
              {feedbackSent
                ? lang === 'fr'
                  ? 'Merci pour votre avis !'
                  : 'Thank you for your feedback!'
                : lang === 'fr'
                  ? 'Êtes-vous satisfait de la recherche détaillée ?'
                  : 'Are you satisfied with the detailed search?'}
            </p>
            {!feedbackSent && (
              <div className="mt-4 flex items-center justify-center gap-4">
                {[
                  { emoji: '😠', label: lang === 'fr' ? 'Très insatisfait' : 'Very dissatisfied' },
                  { emoji: '🙁', label: '' },
                  { emoji: '😐', label: '' },
                  { emoji: '🙂', label: '' },
                  { emoji: '😄', label: lang === 'fr' ? 'Très satisfait' : 'Very satisfied' },
                ].map((f, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setFeedbackSent(true)}
                    className="flex flex-col items-center gap-1 transition hover:scale-110"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400 text-2xl">
                      {f.emoji}
                    </span>
                    {f.label && <span className="text-[10px] text-gray-400">{f.label}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SECTION 2: DONNÉES TECHNIQUES */}
        <section
          id="donnees-techniques"
          className="space-y-6 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6"
        >
          <h2 className="text-lg font-extrabold text-white">
            {lang === 'fr' ? 'Données techniques' : 'Technical data'}
          </h2>

          {/* Carburant */}
          <div>
            <p className="mb-3 text-xs font-bold text-white">
              {lang === 'fr' ? 'Carburant' : 'Fuel'}
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {meta?.fuel_types.map((f) => {
                const checked = getParam('fuel_type') === f.value;
                return (
                  <label key={f.value} className="flex cursor-pointer items-center gap-2 text-xs text-gray-200">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => updateParam('fuel_type', checked ? '' : f.value)}
                      className="rounded border-[#3A3D47] bg-[#131418] accent-[#7C5DFA]"
                    />
                    <span>{lang === 'fr' ? f.label_fr : f.label_en}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Puissance */}
          <div>
            <p className="mb-2 text-xs font-bold text-white">{lang === 'fr' ? 'Puissance' : 'Power'}</p>
            <div className="flex flex-wrap items-center gap-3">
              <div className="grid w-full max-w-md grid-cols-2 gap-3">
                <select
                  value={getParam('power_min')}
                  onChange={(e) => updateParam('power_min', e.target.value)}
                  className={inputCls}
                >
                  <option value="">de {powerUnit === 'ch' ? 'Ch DIN' : 'kW'}</option>
                  <option value="75">75</option>
                  <option value="100">100</option>
                  <option value="150">150</option>
                  <option value="200">200</option>
                  <option value="250">250</option>
                </select>
                <select className={inputCls}>
                  <option value="">max. {powerUnit === 'ch' ? 'Ch DIN' : 'kW'}</option>
                  <option value="150">150</option>
                  <option value="250">250</option>
                  <option value="400">400</option>
                </select>
              </div>
              <div className="flex items-center gap-4 text-xs text-gray-200">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="radio"
                    checked={powerUnit === 'ch'}
                    onChange={() => setPowerUnit('ch')}
                    className="accent-[#7C5DFA]"
                  />
                  <span>Ch DIN</span>
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="radio"
                    checked={powerUnit === 'kw'}
                    onChange={() => setPowerUnit('kw')}
                    className="accent-[#7C5DFA]"
                  />
                  <span>kW</span>
                </label>
              </div>
            </div>
          </div>

          {/* Motorisation */}
          <div>
            <p className="mb-2 text-xs font-bold text-white">
              {lang === 'fr' ? 'Motorisation' : 'Drive type'}
            </p>
            <div className="flex flex-wrap gap-5 text-xs text-gray-200">
              {['Tous', '4×4', 'Traction avant', 'Propulsion'].map((m, idx) => (
                <label key={m} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="drive-type"
                    defaultChecked={idx === 0}
                    className="accent-[#7C5DFA]"
                  />
                  <span>{m}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Transmission */}
          <div>
            <p className="mb-2 text-xs font-bold text-white">
              {lang === 'fr' ? 'Transmission' : 'Transmission'}
            </p>
            <div className="flex flex-wrap gap-5 text-xs text-gray-200">
              {meta?.transmissions.map((t) => {
                const checked = getParam('transmission') === t.value;
                return (
                  <label key={t.value} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => updateParam('transmission', checked ? '' : t.value)}
                      className="rounded border-[#3A3D47] bg-[#131418] accent-[#7C5DFA]"
                    />
                    <span>{lang === 'fr' ? t.label_fr : t.label_en}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 3: EXTÉRIEUR */}
        <section
          id="exterieur"
          className="space-y-6 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6"
        >
          <h2 className="text-lg font-extrabold text-white">
            {lang === 'fr' ? 'Extérieur' : 'Exterior'}
          </h2>

          {/* Couleur extérieure */}
          <div>
            <p className="mb-3 text-xs font-bold text-white">
              {lang === 'fr' ? 'Couleur extérieure' : 'Exterior colour'}
            </p>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
              {COLOR_OPTIONS.map((c) => {
                const active = getParam('color').toLowerCase() === c.name.toLowerCase();
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => updateParam('color', active ? '' : c.name)}
                    className={`flex items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition ${
                      active
                        ? 'border-[#FA3C00] bg-[#25262E] text-white'
                        : 'border-transparent text-gray-300 hover:bg-[#25262E]/60'
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-sm border border-[#3A3D47]"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className="truncate">{c.name}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => updateParam('color', getParam('color') === 'Métallisé' ? '' : 'Métallisé')}
                className={`flex items-center gap-2 rounded-md border px-2 py-1.5 text-xs ${
                  getParam('color') === 'Métallisé'
                    ? 'border-[#FA3C00] bg-[#25262E] text-white'
                    : 'border-transparent text-gray-300 hover:bg-[#25262E]/60'
                }`}
              >
                <span className="h-4 w-4 rounded-sm border border-[#3A3D47] bg-gradient-to-br from-gray-300 to-gray-600" />
                <span>Métallique</span>
              </button>
            </div>
          </div>

          {/* Radar de recul (masqué pour Moto) */}
          {!isMoto && (
          <div className="border-t border-[#2B2D35] pt-5">
            <p className="mb-2.5 text-xs font-bold text-white">
              {lang === 'fr' ? 'Radar de recul' : 'Parking sensors'}
            </p>
            <div className="flex flex-wrap gap-5 text-xs text-gray-200">
              {['Caméra de recul', 'Arrière', 'Avant', 'Caméra 360°', 'Radar de recul'].map((item) => (
                <label key={item} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={getParam('feature') === item}
                    onChange={(e) => updateParam('feature', e.target.checked ? item : '')}
                    className="rounded border-[#3A3D47] bg-[#131418] accent-[#7C5DFA]"
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>
          </div>
          )}

          {/* Équipements / Extras adaptés à la catégorie */}
          <div className="border-t border-[#2B2D35] pt-5">
            <p className="mb-3 text-xs font-bold text-white">
              {isMoto
                ? (lang === 'fr' ? 'Équipements Moto' : 'Motorbike equipment')
                : isHeavy
                  ? (lang === 'fr' ? 'Équipements Engin' : 'Machinery equipment')
                  : 'Extras'}
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {activeExtrasList.map((extra) => (
                <label key={extra} className="flex cursor-pointer items-center gap-2 text-xs text-gray-200">
                  <input
                    type="checkbox"
                    checked={getParam('feature') === extra}
                    onChange={(e) => updateParam('feature', e.target.checked ? extra : '')}
                    className="rounded border-[#3A3D47] bg-[#131418] accent-[#7C5DFA]"
                  />
                  <span>{extra}</span>
                </label>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: INTÉRIEUR (masqué pour Moto et Engins lourds) */}
        {!isMoto && !isHeavy && (
        <section
          id="interieur"
          className="space-y-6 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6"
        >
          <h2 className="text-lg font-extrabold text-white">
            {lang === 'fr' ? 'Intérieur' : 'Interior'}
          </h2>

          {/* Couleur de l'intérieur */}
          <div>
            <p className="mb-3 text-xs font-bold text-white">
              {lang === 'fr' ? "Couleur de l'intérieur" : 'Interior colour'}
            </p>
            <div className="flex flex-wrap gap-3">
              {INTERIOR_COLORS.map((c) => (
                <div key={c.name} className="flex items-center gap-2 text-xs text-gray-300">
                  <span
                    className="h-4 w-4 rounded-sm border border-[#3A3D47]"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span>{c.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Matériau de l'intérieur */}
          <div>
            <p className="mb-2.5 text-xs font-bold text-white">
              {lang === 'fr' ? "Matériau de l'intérieur" : 'Interior material'}
            </p>
            <div className="flex flex-wrap gap-5 text-xs text-gray-200">
              {['Alcantara', 'Tissu', 'Imitation cuir', 'Cuir partiel', 'Tout cuir', 'Velours', 'Autres'].map(
                (mat) => (
                  <label key={mat} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={getParam('feature') === mat}
                      onChange={(e) => updateParam('feature', e.target.checked ? mat : '')}
                      className="rounded border-[#3A3D47] bg-[#131418] accent-[#7C5DFA]"
                    />
                    <span>{mat}</span>
                  </label>
                )
              )}
            </div>
          </div>

          {/* Airbags & Climatisation */}
          <div className="grid max-w-xl gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">Airbags</label>
              <select className={inputCls}>
                <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                <option value="front">Airbags frontaux</option>
                <option value="side">Airbags frontaux et latéraux</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">
                {lang === 'fr' ? 'Climatisation' : 'Air conditioning'}
              </label>
              <select
                value={getParam('feature').includes('Climatisation') ? getParam('feature') : ''}
                onChange={(e) => updateParam('feature', e.target.value)}
                className={inputCls}
              >
                <option value="">{lang === 'fr' ? 'Tous' : 'All'}</option>
                <option value="Climatisation automatique">Climatisation automatique</option>
                <option value="Climatisation">Climatisation manuelle</option>
              </select>
            </div>
          </div>

          {/* Équipements intérieurs */}
          <div className="border-t border-[#2B2D35] pt-5">
            <p className="mb-3 text-xs font-bold text-white">
              {lang === 'fr' ? 'Équipements intérieurs' : 'Interior features'}
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {INTERIOR_FEATURES.map((feat) => (
                <label key={feat} className="flex cursor-pointer items-center gap-2 text-xs text-gray-200">
                  <input
                    type="checkbox"
                    checked={getParam('feature') === feat}
                    onChange={(e) => updateParam('feature', e.target.checked ? feat : '')}
                    className="rounded border-[#3A3D47] bg-[#131418] accent-[#7C5DFA]"
                  />
                  <span>{feat}</span>
                </label>
              ))}
            </div>
          </div>
        </section>
        )}

        {/* SECTION 5: DÉTAILS DE L'OFFRE */}
        <section
          id="details-offre"
          className="space-y-6 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6"
        >
          <h2 className="text-lg font-extrabold text-white">
            {lang === 'fr' ? "Détails de l'offre" : 'Offer details'}
          </h2>

          {/* Estimation du professionnel */}
          <div>
            <div className="mb-2 flex items-center gap-1.5">
              <p className="text-xs font-bold text-white">
                {lang === 'fr' ? 'Estimation du professionnel' : 'Dealer rating'}
              </p>
              <Info className="h-3.5 w-3.5 text-gray-400" />
            </div>
            <div className="flex flex-wrap gap-5 text-xs text-gray-200">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="dealer-rating-detail"
                  checked={getParam('verified') === ''}
                  onChange={() => updateParam('verified', '')}
                  className="accent-[#7C5DFA]"
                />
                <span>{lang === 'fr' ? 'Tous' : 'All'}</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="dealer-rating-detail"
                  checked={getParam('verified') === '1'}
                  onChange={() => updateParam('verified', '1')}
                  className="accent-[#7C5DFA]"
                />
                <span>{lang === 'fr' ? 'à partir de' : 'from'}</span>
                <span className="flex items-center text-amber-400">
                  {[1, 2, 3, 4].map((i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  ))}
                  <Star className="h-3.5 w-3.5 text-gray-500" />
                </span>
              </label>
            </div>
          </div>

          {/* Caractéristiques de l'inscription */}
          <div>
            <p className="mb-2 text-xs font-bold text-white">
              {lang === 'fr' ? "Caractéristiques de l'inscription" : 'Listing features'}
            </p>
            <div className="flex flex-wrap gap-5 text-xs text-gray-200">
              {[
                'Annonces avec photos',
                'Annonces avec vidéo',
                'Garantie',
                'Offres de remise',
                'Véhicule non-fumeur',
              ].map((item) => (
                <label key={item} className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" className="rounded border-[#3A3D47] bg-[#131418] accent-[#7C5DFA]" />
                  <span>{item}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Rechercher dans la description */}
          <div className="border-t border-[#2B2D35] pt-5">
            <label className="mb-2 block text-xs font-bold text-white">
              {lang === 'fr' ? 'Rechercher dans la description du véhicule' : 'Search in vehicle description'}
            </label>
            <input
              type="text"
              value={getParam('q')}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder={
                lang === 'fr'
                  ? 'p. ex., sélecteur de mode de conduite, dédouané Douala, caméra 360...'
                  : 'e.g., drive mode selector, cleared in Douala...'
              }
              className={`${inputCls} max-w-lg italic`}
            />
          </div>
        </section>
        </>
        )}
      </div>

      {/* Floating Bottom Bar (Active chips + Reset + CTA) */}
      <div className="fixed bottom-4 left-1/2 z-40 w-[94%] max-w-[820px] -translate-x-1/2">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#353742] bg-[#1C1D22]/95 px-4 py-2.5 shadow-2xl backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-2">
            {activeChips.length === 0 ? (
              <span className="text-xs text-gray-400">
                {lang === 'fr' ? 'Aucun filtre spécifique sélectionné' : 'No specific filters selected'}
              </span>
            ) : (
              activeChips.slice(0, 4).map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => updateParam(chip.key, '')}
                  className="flex items-center gap-1.5 rounded-md border border-[#353742] bg-[#25262E] px-2.5 py-1 text-xs text-gray-200 hover:border-[#FA3C00]"
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3 text-gray-400" />
                </button>
              ))
            )}
            <button
              type="button"
              onClick={resetAll}
              className="flex items-center gap-1 text-xs font-medium text-[#FA3C00] hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{lang === 'fr' ? 'Réinitialiser les filtres' : 'Reset filters'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleSearch}
            className="flex items-center gap-1.5 rounded-md bg-[#FA3C00] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#D93400]"
          >
            <Search className="h-3.5 w-3.5" />
            <span>
              {formattedTotal} {lang === 'fr' ? 'Offres' : 'Offers'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
