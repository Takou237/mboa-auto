import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  LayoutAnimation,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarCheck,
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  Cog,
  MapPin,
  Motorbike,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Truck,
  Umbrella,
  Wrench,
  X,
} from 'lucide-react-native';
import { SvgXml } from 'react-native-svg';
import { BrandLogo } from '../components/BrandLogo';
import { MakeModelModal, type MakeModelSelection } from '../components/MakeModelModal';
import { MoreFiltersModal } from '../components/MoreFiltersModal';
import { RangeSlider } from '../components/RangeSlider';
import { SafeImage } from '../components/SafeImage';
import { SelectModal, type SelectOption } from '../components/SelectModal';
import { resolveMediaUrl } from '../lib/config';
import {
  GARAGE_VEHICLE_TYPES,
  WORK_CATEGORIES,
} from '../lib/userSpace';
import {
  CAMPER_BODY_TYPES,
  HEAVY_MACHINERY_BODY_TYPES,
  MOTO_BODY_TYPES,
  formatFcfa,
  formatKm,
  getBodyTypeLabel,
  getFuelLabel,
  getTransmissionLabel,
} from '../lib/format';
import { useLanguage } from '../providers/LanguageProvider';
import { useMeta } from '../providers/MetaProvider';
import { useTheme } from '../providers/ThemeProvider';
import { sparePartService } from '../services/sparePartService';
import { userSpaceService } from '../services/userSpaceService';
import { vehicleService } from '../services/vehicleService';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type {
  GaragePartner,
  SparePart,
  SparePartMeta,
  SparePartSearchFilters,
  Vehicle,
  VehicleSearchFilters,
} from '../types';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type DetailedRoute = RouteProp<RootStackParamList, 'DetailedSearch'>;

type SectionKey =
  | 'makeModel'
  | 'vehicleType'
  | 'condition'
  | 'financial'
  | 'technical'
  | 'location';
type PickerKind = 'city' | null;

const POPULAR_CITIES = ['Douala', 'Yaoundé', 'Bafoussam', 'Kribi', 'Limbé'];
const MOTO_POPULAR_SLUGS = [
  'bmw',
  'honda',
  'yamaha',
  'kawasaki',
  'suzuki',
  'ktm',
  'ducati',
  'harley-davidson',
];
const CAMPER_POPULAR_SLUGS = [
  'hobby',
  'fendt',
  'knaus',
  'dethleffs',
  'burstner',
  'lmc',
  'weinsberg',
  'hymer',
];
const YEAR_MIN = 1900;
const YEAR_MAX = new Date().getFullYear();
const MILEAGE_MAX = 300000;
const MOTO_MILEAGE_MAX = 100000;
const PRICE_MAX = 50000000;
const MOTO_PRICE_MAX = 15000000;
const POWER_MIN = 50;
const POWER_MAX = 500;
const MOTO_POWER_MIN = 0;
const MOTO_POWER_MAX = 250;

const HELMET_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="__COLOR__" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M4 13a8 8 0 0 1 16 0v3a2 2 0 0 1-2 2h-3.5l-2.5 2H6a2 2 0 0 1-2-2v-5Z"/><path d="M12 10h7.4a6 6 0 0 1 .6 3v1h-7a2 2 0 0 1-2-2v-1a1 1 0 0 1 1-1Z"/></svg>';

const CAMPER_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="__COLOR__" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M2 16V7a2 2 0 0 1 2-2h11.5a2 2 0 0 1 1.7.97L19 9h2a1.5 1.5 0 0 1 1.5 1.5V16a1 1 0 0 1-1 1h-1.5"/><path d="M9.5 17h5"/><path d="M2 17h2.5"/><circle cx="7" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/><rect x="5" y="8" width="4" height="3.5" rx="0.6"/><path d="M13 8v4h4.5"/></svg>';

function HelmetIcon({ size = 19, color = '#94A3B8' }: { size?: number; color?: string }) {
  return <SvgXml xml={HELMET_SVG.replace(/__COLOR__/g, color)} width={size} height={size} />;
}

function CamperIcon({ size = 22, color = '#94A3B8' }: { size?: number; color?: string }) {
  return <SvgXml xml={CAMPER_SVG.replace(/__COLOR__/g, color)} width={size} height={size} />;
}

const FALLBACK_FUELS = [
  { value: 'essence', label_fr: 'Essence', label_en: 'Petrol' },
  { value: 'diesel', label_fr: 'Diesel', label_en: 'Diesel' },
  { value: 'hybride', label_fr: 'Hybride', label_en: 'Hybrid' },
  { value: 'electrique', label_fr: 'Électrique', label_en: 'Electric' },
  { value: 'autre', label_fr: 'Autre carburant', label_en: 'Other fuel type' },
];

const FALLBACK_TRANSMISSIONS = [
  { value: 'automatique', label_fr: 'Automatique', label_en: 'Automatic' },
  { value: 'manuelle', label_fr: 'Manuelle', label_en: 'Manual gearbox' },
  { value: 'semi_automatique', label_fr: 'Semi-automatique', label_en: 'Semi-automatic' },
];

const QUICK_SEARCH_SUGGESTIONS = [
  'Toyota RAV4',
  'Hymer',
  'Minibus',
  'BMW',
  'Douala',
  'Yaoundé',
  'Diesel',
  'Automatique',
];

function normalizeSearchText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function DetailedSearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<DetailedRoute>();
  const { lang, t } = useLanguage();
  const { meta, metaLoading, metaError, refreshMeta } = useMeta();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const initialFilters =
    route.params && 'initialFilters' in route.params ? route.params.initialFilters : undefined;
  const focusSearch =
    route.params && 'focusSearch' in route.params ? route.params.focusSearch : undefined;
  const focusNonce =
    route.params && 'focusNonce' in route.params ? route.params.focusNonce : undefined;
  const isStackScreen = route.name === 'DetailedSearch' && navigation.canGoBack();

  const searchInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [searchScope, setSearchScope] = useState<'auto' | 'parts' | 'garages'>('auto');
  const [filters, setFilters] = useState<VehicleSearchFilters>(initialFilters ?? {});
  const [partMeta, setPartMeta] = useState<SparePartMeta | null>(null);
  const [partFilters, setPartFilters] = useState<SparePartSearchFilters>({});
  const [partsCount, setPartsCount] = useState<number | null>(null);
  const [garageCity, setGarageCity] = useState('');
  const [garageVehicleType, setGarageVehicleType] = useState('');
  const [garageSpecialty, setGarageSpecialty] = useState('');
  const [scopedGarages, setScopedGarages] = useState<GaragePartner[]>([]);
  const [searchFocused, setSearchFocused] = useState(Boolean(focusSearch));
  const [previewVehicles, setPreviewVehicles] = useState<Vehicle[]>([]);
  const [previewParts, setPreviewParts] = useState<SparePart[]>([]);
  const [previewGarages, setPreviewGarages] = useState<GaragePartner[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewRetryTick, setPreviewRetryTick] = useState(0);
  const [expanded, setExpanded] = useState<SectionKey | null>(null);
  const [picker, setPicker] = useState<PickerKind>(null);
  const [makeModelOpen, setMakeModelOpen] = useState(false);
  const [makeModelStartBrandId, setMakeModelStartBrandId] = useState<string | undefined>(undefined);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [showAllSubtypes, setShowAllSubtypes] = useState(false);
  const [liveCount, setLiveCount] = useState<number | null>(meta?.total_active ?? null);

  const isMoto = filters.vehicle_type === 'moto';
  const isCamper = filters.vehicle_type === 'camper';
  const isHeavyMachinery = filters.vehicle_type === 'heavy_machinery';

  useEffect(() => {
    if (!meta) {
      refreshMeta();
    }
  }, [meta, refreshMeta]);

  useEffect(() => {
    if (searchScope !== 'parts') return;
    if (!partMeta) {
      sparePartService.getMeta().then(setPartMeta).catch(() => {});
    }
    const timer = setTimeout(() => {
      sparePartService
        .search(
          {
            ...partFilters,
            ...(filters.q?.trim() ? { q: filters.q.trim() } : {}),
          },
          1,
          1,
        )
        .then((res) => setPartsCount(res.total ?? 0))
        .catch(() => setPartsCount(null));
    }, 200);
    return () => clearTimeout(timer);
  }, [searchScope, partMeta, partFilters, filters.q]);

  useEffect(() => {
    if (searchScope !== 'garages') return;
    const timer = setTimeout(() => {
      userSpaceService
        .getGarages({
          city: garageCity || undefined,
          vehicle_type: garageVehicleType || undefined,
          specialty: garageSpecialty || undefined,
          q: filters.q?.trim() || undefined,
        })
        .then((res) => setScopedGarages(res.garages ?? []))
        .catch(() => setScopedGarages([]));
    }, 200);
    return () => clearTimeout(timer);
  }, [searchScope, garageCity, garageVehicleType, garageSpecialty, filters.q]);

  useEffect(() => {
    if (initialFilters) {
      setFilters(initialFilters);
    }
  }, [initialFilters, focusNonce]);

  useEffect(() => {
    if (!focusSearch) return;
    setSearchFocused(true);
    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 120);
    return () => clearTimeout(timer);
  }, [focusSearch, focusNonce]);

  useEffect(() => {
    let cancelled = false;
    const query = filters.q?.trim() ?? '';
    if (searchFocused && query.length > 0) {
      setPreviewLoading(true);
      setPreviewError(null);
    } else if (!query) {
      setPreviewVehicles([]);
      setPreviewParts([]);
      setPreviewGarages([]);
      setPreviewError(null);
      setPreviewLoading(false);
    }

    const timer = setTimeout(() => {
      const searchingText = searchFocused && query.length > 0;
      Promise.all([
        vehicleService.search(filters, 1, searchingText ? 4 : 1),
        searchingText
          ? sparePartService
              .search({ q: query, city: filters.city }, 1, 4)
              .catch(() => ({ data: [] as SparePart[] }))
          : Promise.resolve({ data: [] as SparePart[] }),
        searchingText
          ? userSpaceService
              .getGarages({ q: query, city: filters.city })
              .catch(() => ({ garages: [] as GaragePartner[] }))
          : Promise.resolve({ garages: [] as GaragePartner[] }),
      ])
        .then(([res, partsRes, garagesRes]) => {
          if (cancelled) return;
          setLiveCount(res.total);
          setPreviewError(null);
          if (searchingText) {
            setPreviewVehicles(res.data ?? []);
            setPreviewParts(partsRes.data ?? []);
            setPreviewGarages((garagesRes.garages ?? []).slice(0, 4));
          }
        })
        .catch((err) => {
          if (cancelled) return;
          setLiveCount(null);
          if (searchingText) {
            setPreviewVehicles([]);
            setPreviewParts([]);
            setPreviewGarages([]);
            setPreviewError(
              err instanceof Error ? err.message : t.common.error,
            );
          }
        })
        .finally(() => {
          if (!cancelled) setPreviewLoading(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [filters, searchFocused, previewRetryTick, t.common.error]);

  const toggleSection = (key: SectionKey) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((prev) => (prev === key ? null : key));
  };

  const updateField = (key: keyof VehicleSearchFilters, value: string) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value || undefined };
      if (key === 'brand_id') {
        next.car_model_id = undefined;
        next.exclude_car_model_id = undefined;
        next.variant = undefined;
      }
      return next;
    });
  };

  const resetAll = () => {
    setFilters({});
  };

  const resetExtraFilters = () => {
    setFilters((prev) => ({
      ...prev,
      body_type: undefined,
      condition: undefined,
      color: undefined,
      feature: undefined,
      verified: undefined,
    }));
  };

  const selectedBrand = useMemo(
    () => meta?.brands?.find((b) => String(b.id) === String(filters.brand_id)),
    [meta, filters.brand_id],
  );

  const excludedBrand = useMemo(
    () => meta?.brands?.find((b) => String(b.id) === String(filters.exclude_brand_id)),
    [meta, filters.exclude_brand_id],
  );

  const availableModels = useMemo(() => {
    const raw = selectedBrand?.car_models ?? [];
    if (!filters.vehicle_type) return raw;
    return raw.filter((m) => !m.vehicle_type || m.vehicle_type === filters.vehicle_type);
  }, [selectedBrand, filters.vehicle_type]);

  const selectedModelNames = useMemo(() => {
    if (!filters.car_model_id) return [];
    const ids = String(filters.car_model_id).split(',').filter(Boolean);
    return ids.map(
      (id) => availableModels.find((m) => String(m.id) === id)?.name ?? `#${id}`,
    );
  }, [availableModels, filters.car_model_id]);

  const excludedModelNames = useMemo(() => {
    if (!filters.exclude_car_model_id) return [];
    const ids = String(filters.exclude_car_model_id).split(',').filter(Boolean);
    return ids.map(
      (id) => availableModels.find((m) => String(m.id) === id)?.name ?? `#${id}`,
    );
  }, [availableModels, filters.exclude_car_model_id]);

  const popularBrands = useMemo(() => {
    const all = meta?.brands ?? [];
    if (isMoto) {
      const bySlug = new Map(all.map((b) => [b.slug, b]));
      const orderedMoto = MOTO_POPULAR_SLUGS.map((slug) => bySlug.get(slug)).filter(
        (b): b is NonNullable<typeof b> => Boolean(b),
      );
      if (orderedMoto.length >= 4) return orderedMoto.slice(0, 8);
      return all
        .filter((b) => (b.car_models ?? []).some((m) => m.vehicle_type === 'moto'))
        .slice(0, 8);
    }
    if (isCamper) {
      const bySlug = new Map(all.map((b) => [b.slug, b]));
      const orderedCamper = CAMPER_POPULAR_SLUGS.map((slug) => bySlug.get(slug)).filter(
        (b): b is NonNullable<typeof b> => Boolean(b),
      );
      if (orderedCamper.length >= 4) return orderedCamper.slice(0, 8);
      return all
        .filter((b) => (b.car_models ?? []).some((m) => m.vehicle_type === 'camper'))
        .slice(0, 8);
    }
    if (isHeavyMachinery) {
      return all
        .filter((b) => (b.car_models ?? []).some((m) => m.vehicle_type === 'heavy_machinery'))
        .slice(0, 8);
    }
    const pop = all.filter((b) => b.is_popular);
    return (pop.length >= 4 ? pop : all).slice(0, 8);
  }, [meta?.brands, isMoto, isCamper, isHeavyMachinery]);

  const fuelOptions = useMemo(() => {
    const raw = meta?.fuel_types?.length ? meta.fuel_types : FALLBACK_FUELS;
    if (isMoto) return raw.filter((f) => f.value !== 'hybride');
    if (isCamper) return raw;
    return raw.filter((f) => f.value !== 'autre');
  }, [meta?.fuel_types, isMoto, isCamper]);

  const transmissionOptions = useMemo(() => {
    const raw = meta?.transmissions?.length ? meta.transmissions : FALLBACK_TRANSMISSIONS;
    return isMoto || isCamper ? raw : raw.filter((tr) => tr.value !== 'semi_automatique');
  }, [meta?.transmissions, isMoto, isCamper]);

  const subBodyTypeOptions = useMemo(() => {
    if (isHeavyMachinery) {
      if (meta?.heavy_machinery_body_types?.length) return meta.heavy_machinery_body_types;
      return HEAVY_MACHINERY_BODY_TYPES.map((h) => ({
        value: h.value,
        label_fr: h.fr,
        label_en: h.en,
      }));
    }
    if (isCamper) {
      if (meta?.camper_body_types?.length) return meta.camper_body_types;
      return CAMPER_BODY_TYPES.map((c) => ({
        value: c.value,
        label_fr: c.fr,
        label_en: c.en,
      }));
    }
    if (meta?.moto_body_types?.length) return meta.moto_body_types;
    return [
      { value: 'moto_electrique', label_fr: 'Moto électrique', label_en: 'Electric motorbike' },
      ...MOTO_BODY_TYPES.map((m) => ({
        value: m.value,
        label_fr: m.fr,
        label_en: m.en,
      })),
    ];
  }, [
    isHeavyMachinery,
    isCamper,
    meta?.heavy_machinery_body_types,
    meta?.camper_body_types,
    meta?.moto_body_types,
  ]);

  const pickerConfig = useMemo((): {
    title: string;
    options: SelectOption[];
    searchable: boolean;
  } => {
    if (picker === 'city') {
      return {
        title: t.home.city,
        searchable: true,
        options: (meta?.cities ?? []).map((c) => ({
          value: c.name,
          label: c.name,
          subtitle: `${c.count}`,
        })),
      };
    }
    return { title: '', options: [], searchable: false };
  }, [picker, meta, t]);

  const extraFiltersCount = useMemo(() => {
    let count = 0;
    if (!isMoto && !isCamper && !isHeavyMachinery && filters.body_type) count += 1;
    if (filters.condition) count += 1;
    if (filters.color) count += 1;
    if (filters.feature) count += 1;
    if (filters.verified === '1') count += 1;
    return count;
  }, [filters, isMoto, isCamper, isHeavyMachinery]);

  const categoryTabs = useMemo(
    () => [
      { key: 'car', icon: Car, active: filters.vehicle_type === 'car' },
      { key: 'moto', icon: Motorbike, active: filters.vehicle_type === 'moto' },
      { key: 'camper', icon: CamperIcon, active: filters.vehicle_type === 'camper' },
      { key: 'heavy_machinery', icon: Truck, active: filters.vehicle_type === 'heavy_machinery' },
    ],
    [filters.vehicle_type],
  );

  const handleCategoryTabPress = (key: string) => {
    const nextType = filters.vehicle_type === key ? undefined : key;
    setShowAllSubtypes(false);
    setFilters((prev) => {
      const switchedMotoBoundary =
        (prev.vehicle_type === 'moto') !== (nextType === 'moto');
      return {
        ...prev,
        vehicle_type: nextType,
        brand_id: undefined,
        exclude_brand_id: undefined,
        car_model_id: undefined,
        exclude_car_model_id: undefined,
        variant: undefined,
        body_type: undefined,
        ...(switchedMotoBoundary
          ? {
              fuel_type: undefined,
              transmission: undefined,
              power_min: undefined,
              power_max: undefined,
            }
          : {}),
      };
    });
    if (
      expanded === 'vehicleType' &&
      nextType !== 'moto' &&
      nextType !== 'camper' &&
      nextType !== 'heavy_machinery'
    ) {
      setExpanded(null);
    }
  };

  const hasOtherFilters = useMemo(
    () =>
      Object.entries(filters).some(
        ([k, v]) =>
          k !== 'q' &&
          k !== 'sort' &&
          v !== undefined &&
          v !== null &&
          String(v).trim() !== '',
      ),
    [filters],
  );

  const quickSearchMatches = useMemo(() => {
    const q = normalizeSearchText((filters.q ?? '').trim());
    if (!q) {
      return { brands: [], models: [], cities: [] };
    }
    const allBrands = meta?.brands ?? [];
    const brands = allBrands
      .filter((b) => {
        if (!normalizeSearchText(b.name).includes(q)) return false;
        if (!filters.vehicle_type) return true;
        return (b.car_models ?? []).some(
          (m) => !m.vehicle_type || m.vehicle_type === filters.vehicle_type,
        );
      })
      .slice(0, 4);

    const models: { brandId: string; brandName: string; modelId: string; modelName: string }[] = [];
    for (const b of allBrands) {
      for (const m of b.car_models ?? []) {
        if (filters.vehicle_type && m.vehicle_type && m.vehicle_type !== filters.vehicle_type) {
          continue;
        }
        const combined = normalizeSearchText(`${b.name} ${m.name}`);
        if (normalizeSearchText(m.name).includes(q) || combined.includes(q)) {
          models.push({
            brandId: String(b.id),
            brandName: b.name,
            modelId: String(m.id),
            modelName: m.name,
          });
          if (models.length >= 4) break;
        }
      }
      if (models.length >= 4) break;
    }

    const cities = (meta?.cities ?? [])
      .filter((c) => c.count > 0 && normalizeSearchText(c.name).includes(q))
      .slice(0, 3);

    return { brands, models, cities };
  }, [filters.q, filters.vehicle_type, meta?.brands, meta?.cities]);

  // Summary chips for collapsed accordion cards
  const makeModelSummary = useMemo(() => {
    const chips: string[] = [];
    if (selectedBrand) chips.push(selectedBrand.name);
    if (excludedBrand) chips.push(`≠ ${excludedBrand.name}`);
    if (selectedModelNames.length > 0) chips.push(selectedModelNames.join(', '));
    if (excludedModelNames.length > 0) chips.push(`≠ ${excludedModelNames.join(', ')}`);
    if (filters.variant) chips.push(filters.variant);
    return chips;
  }, [selectedBrand, excludedBrand, selectedModelNames, excludedModelNames, filters.variant]);

  const applyMakeModelSelection = (selection: MakeModelSelection) => {
    setFilters((prev) => ({
      ...prev,
      brand_id: selection.brand_id,
      exclude_brand_id: selection.exclude_brand_id,
      car_model_id: selection.car_model_id,
      exclude_car_model_id: selection.exclude_car_model_id,
      variant: selection.variant,
    }));
  };

  const openMakeModal = (startBrandId?: string) => {
    setMakeModelStartBrandId(startBrandId);
    setMakeModelOpen(true);
    if (!meta?.brands?.length) {
      refreshMeta();
    }
  };

  const conditionSummary = useMemo(() => {
    const chips: string[] = [];
    if (filters.year_min || filters.year_max) {
      chips.push(`${filters.year_min || '...'} – ${filters.year_max || '...'}`);
    }
    if (filters.mileage_min) chips.push(`≥ ${formatKm(Number(filters.mileage_min))}`);
    if (filters.mileage_max) chips.push(`≤ ${formatKm(Number(filters.mileage_max))}`);
    return chips;
  }, [filters.year_min, filters.year_max, filters.mileage_min, filters.mileage_max]);

  const financialSummary = useMemo(() => {
    const chips: string[] = [];
    if (filters.featured === '1') chips.push('DEAL');
    if (filters.account_type === 'particulier') chips.push(t.detail.privateSeller);
    if (filters.account_type === 'concessionnaire') chips.push(t.detail.dealer);
    if (filters.price_min) chips.push(`≥ ${formatFcfa(Number(filters.price_min))}`);
    if (filters.price_max) chips.push(`≤ ${formatFcfa(Number(filters.price_max))}`);
    if (filters.verified === '1') chips.push(t.detail.verifiedSeller);
    return chips;
  }, [
    filters.featured,
    filters.account_type,
    filters.price_min,
    filters.price_max,
    filters.verified,
    t,
  ]);

  const vehicleTypeSummary = useMemo(
    () => (filters.body_type ? [getBodyTypeLabel(filters.body_type, lang)] : []),
    [filters.body_type, lang],
  );

  const technicalSummary = useMemo(() => {
    const chips: string[] = [];
    if (filters.transmission) chips.push(getTransmissionLabel(filters.transmission, lang));
    if (filters.fuel_type) chips.push(getFuelLabel(filters.fuel_type, lang));
    if (filters.power_min) chips.push(`≥ ${filters.power_min} ${t.detail.hp}`);
    if (filters.power_max) chips.push(`≤ ${filters.power_max} ${t.detail.hp}`);
    return chips;
  }, [filters.transmission, filters.fuel_type, filters.power_min, filters.power_max, lang, t.detail.hp]);

  const locationSummary = useMemo(() => (filters.city ? [filters.city] : []), [filters.city]);

  const parseNum = (v?: string): number | undefined => {
    if (!v) return undefined;
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };

  const offerButtonText =
    liveCount !== null
      ? t.search.showOffersCount.replace(
          '{count}',
          new Intl.NumberFormat('fr-FR').format(liveCount),
        )
      : t.search.showOffers;

  const openResults = () => {
    Keyboard.dismiss();
    setSearchFocused(false);
    navigation.navigate('SearchResults', { filters });
  };

  const closeSearchPanel = () => {
    Keyboard.dismiss();
    setSearchFocused(false);
  };

  const renderSectionHeader = (
    key: SectionKey,
    title: string,
    fallbackSub: string,
    chips: string[],
    IconComp: React.ComponentType<{ size?: number; color?: string }>,
  ) => {
    const isOpen = expanded === key;
    const hasActive = chips.length > 0;
    return (
      <TouchableOpacity
        style={styles.accHeader}
        activeOpacity={0.78}
        onPress={() => toggleSection(key)}
      >
        <View style={[styles.accIconBox, hasActive && styles.accIconBoxActive]}>
          <IconComp size={19} color={hasActive ? colors.orange : colors.muted} />
        </View>
        <View style={styles.accTitleCol}>
          <Text style={styles.accTitle}>{title}</Text>
          {hasActive ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.summaryChipRow}
            >
              {chips.map((c) => (
                <View key={c} style={styles.summaryChip}>
                  <Text style={styles.summaryChipText}>{c}</Text>
                </View>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.accSubtitle} numberOfLines={1}>
              {fallbackSub}
            </Text>
          )}
        </View>
        {isOpen ? (
          <ChevronUp size={20} color={colors.muted} />
        ) : (
          <ChevronDown size={20} color={colors.muted} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={isStackScreen ? ['top', 'bottom'] : ['top']}>
      {/* Top Search Pill + Trash Reset */}
      <View style={styles.topSearchRow}>
        {isStackScreen && (
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            hitSlop={8}
          >
            <ArrowLeft size={20} color={colors.heading} />
          </TouchableOpacity>
        )}

        <View style={[styles.searchPill, searchFocused && styles.searchPillFocused]}>
          <View style={styles.searchIconWrap}>
            <Search size={18} color={searchFocused ? colors.orange : colors.muted} />
            <Sparkles size={9} color={colors.orange} style={styles.sparkleMini} />
          </View>
          <TextInput
            ref={searchInputRef}
            value={filters.q ?? ''}
            onFocus={() => setSearchFocused(true)}
            onChangeText={(val) => updateField('q', val)}
            placeholder={t.search.searchAnything}
            placeholderTextColor={colors.muted}
            style={styles.searchPillInput}
            returnKeyType="search"
            onSubmitEditing={openResults}
          />
          {Boolean(filters.q) && (
            <TouchableOpacity
              onPress={() => {
                updateField('q', '');
                searchInputRef.current?.focus();
              }}
              hitSlop={8}
            >
              <X size={16} color={colors.muted} />
            </TouchableOpacity>
          )}
          {Boolean(filters.q?.trim()) && (
            <TouchableOpacity
              style={styles.searchGoBtn}
              onPress={openResults}
              hitSlop={6}
            >
              <ArrowRight size={15} color={colors.white} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity style={styles.trashBtn} onPress={resetAll} hitSlop={8}>
          <Trash2 size={20} color={colors.heading} />
        </TouchableOpacity>
      </View>

      {/* 3-Tab Vehicle Category Strip */}
      <View style={styles.categoryTabBar}>
        {categoryTabs.map((tab) => {
          const IconComp = tab.icon;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.categoryTab, tab.active && styles.categoryTabActive]}
              onPress={() => handleCategoryTabPress(tab.key)}
            >
              <IconComp
                size={22}
                color={tab.active ? colors.orange : colors.muted}
              />
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Scope Selector: Auto / Pièces / Garages */}
      <View
        style={{
          flexDirection: 'row',
          gap: 8,
          paddingHorizontal: 16,
          paddingVertical: 8,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.surface,
        }}
      >
        {(
          [
            { key: 'auto', label: 'Auto', Icon: Car },
            { key: 'parts', label: lang === 'fr' ? 'Pièces' : 'Parts', Icon: Cog },
            { key: 'garages', label: 'Garages', Icon: Wrench },
          ] as const
        ).map(({ key, label, Icon }) => {
          const active = searchScope === key;
          return (
            <TouchableOpacity
              key={key}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingVertical: 8,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: active ? colors.orange : colors.border,
                backgroundColor: active ? colors.orangeSoft : colors.card,
              }}
              onPress={() => setSearchScope(key)}
            >
              <Icon size={14} color={active ? colors.orange : colors.muted} />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: active ? colors.orange : colors.textSecondary,
                }}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Listing Type Strip (All / Sale / Rent — Auto only) */}
      {searchScope === 'auto' && (
      <View
        style={{
          flexDirection: 'row',
          gap: 8,
          paddingHorizontal: 16,
          paddingVertical: 8,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.card,
        }}
      >
        {(
          [
            { key: '', label: lang === 'fr' ? 'Tous' : 'All' },
            { key: 'sale', label: lang === 'fr' ? 'À vendre' : 'For sale' },
            { key: 'rent', label: lang === 'fr' ? 'À louer' : 'For rent' },
          ] as const
        ).map((opt) => {
          const active = (filters.listing_type ?? '') === opt.key;
          return (
            <TouchableOpacity
              key={opt.key || 'all'}
              style={{
                flex: 1,
                paddingVertical: 7,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: active ? colors.orange : colors.border,
                backgroundColor: active ? colors.orangeSoft : colors.inputBg,
                alignItems: 'center',
              }}
              onPress={() => updateField('listing_type', opt.key)}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: active ? colors.orange : colors.textSecondary,
                }}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      )}

      {/* Accordion Sections List (plus live search panel when search bar is focused) */}
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {searchFocused && (
          <View style={styles.searchPanel}>
            <View style={styles.searchPanelHeader}>
              <Text style={styles.searchPanelTitle}>
                {filters.q?.trim()
                  ? t.search.matchingListings
                  : t.search.quickSuggestions}
              </Text>
              <TouchableOpacity onPress={closeSearchPanel} hitSlop={8}>
                <Text style={styles.searchPanelClose}>{t.common.close}</Text>
              </TouchableOpacity>
            </View>

            {!filters.q?.trim() ? (
              <View style={styles.pillWrap}>
                {QUICK_SEARCH_SUGGESTIONS.map((term) => (
                  <TouchableOpacity
                    key={term}
                    style={styles.filterPill}
                    onPress={() => updateField('q', term)}
                  >
                    <Text style={styles.filterPillText}>{term}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={styles.searchPanelBody}>
                {(quickSearchMatches.brands.length > 0 ||
                  quickSearchMatches.models.length > 0 ||
                  quickSearchMatches.cities.length > 0) && (
                  <View style={styles.searchSuggestBlock}>
                    <Text style={styles.searchSubLabel}>
                      {t.search.matchingMakesModels}
                    </Text>
                    <View style={styles.pillWrap}>
                      {quickSearchMatches.brands.map((b) => (
                        <TouchableOpacity
                          key={`sb-${b.id}`}
                          style={styles.suggestChip}
                          onPress={() => {
                            setFilters((prev) => ({
                              ...prev,
                              q: undefined,
                              brand_id: String(b.id),
                              car_model_id: undefined,
                            }));
                            closeSearchPanel();
                          }}
                        >
                          <Text style={styles.suggestChipText}>{b.name}</Text>
                        </TouchableOpacity>
                      ))}
                      {quickSearchMatches.models.map((m) => (
                        <TouchableOpacity
                          key={`sm-${m.brandId}-${m.modelId}`}
                          style={styles.suggestChip}
                          onPress={() => {
                            setFilters((prev) => ({
                              ...prev,
                              q: undefined,
                              brand_id: m.brandId,
                              car_model_id: m.modelId,
                            }));
                            closeSearchPanel();
                          }}
                        >
                          <Text style={styles.suggestChipText}>
                            {m.brandName} {m.modelName}
                          </Text>
                        </TouchableOpacity>
                      ))}
                      {quickSearchMatches.cities.map((c) => (
                        <TouchableOpacity
                          key={`sc-${c.name}`}
                          style={styles.suggestChip}
                          onPress={() => {
                            setFilters((prev) => ({
                              ...prev,
                              q: undefined,
                              city: c.name,
                            }));
                            closeSearchPanel();
                          }}
                        >
                          <MapPin size={12} color={colors.purple} />
                          <Text style={styles.suggestChipText}>
                            {c.name} ({c.count})
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}

                {previewLoading ? (
                  <ActivityIndicator
                    color={colors.orange}
                    style={styles.previewLoader}
                  />
                ) : previewError ? (
                  <View style={styles.previewErrorBox}>
                    <Text style={styles.previewEmpty}>{previewError}</Text>
                    <TouchableOpacity
                      style={styles.previewRetryBtn}
                      onPress={() => setPreviewRetryTick((n) => n + 1)}
                    >
                      <Text style={styles.previewRetryText}>{t.common.retry}</Text>
                    </TouchableOpacity>
                  </View>
                ) : previewVehicles.length > 0 || previewParts.length > 0 || previewGarages.length > 0 ? (
                  <View style={styles.previewList}>
                    {previewVehicles.length > 0 && (
                      <Text style={styles.searchSubLabel}>
                        {lang === 'fr' ? 'Véhicules' : 'Vehicles'}
                      </Text>
                    )}
                    {previewVehicles.map((v) => {
                      const img = v.images?.[0]?.path;
                      return (
                        <TouchableOpacity
                          key={`pv-${v.id}`}
                          style={styles.previewRow}
                          activeOpacity={0.8}
                          onPress={() => {
                            closeSearchPanel();
                            navigation.navigate('VehicleDetail', { vehicleId: v.id });
                          }}
                        >
                          <SafeImage
                            uri={resolveMediaUrl(img)}
                            style={styles.previewThumb}
                            resizeMode="cover"
                          />
                          <View style={styles.previewInfoCol}>
                            <Text style={styles.previewTitle} numberOfLines={1}>
                              {v.title}
                            </Text>
                            <Text style={styles.previewMeta} numberOfLines={1}>
                              {v.year} • {v.city} • {formatFcfa(v.price_fcfa)}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                    {previewParts.length > 0 && (
                      <Text style={[styles.searchSubLabel, { marginTop: 6 }]}>
                        {lang === 'fr' ? 'Pièces détachées' : 'Spare parts'}
                      </Text>
                    )}
                    {previewParts.map((part) => (
                      <TouchableOpacity
                        key={`pp-${part.id}`}
                        style={styles.previewRow}
                        activeOpacity={0.8}
                        onPress={() => {
                          closeSearchPanel();
                          navigation.navigate('SparePartDetail', { sparePartId: part.id });
                        }}
                      >
                        <SafeImage
                          uri={resolveMediaUrl(part.image_url)}
                          style={styles.previewThumb}
                          resizeMode="cover"
                        />
                        <View style={styles.previewInfoCol}>
                          <Text style={styles.previewTitle} numberOfLines={1}>
                            {part.title}
                          </Text>
                          <Text style={styles.previewMeta} numberOfLines={1}>
                            {part.manufacturer} • {part.city} • {formatFcfa(part.price_fcfa)}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                    {previewGarages.length > 0 && (
                      <Text style={[styles.searchSubLabel, { marginTop: 6 }]}>
                        {lang === 'fr' ? 'Garages partenaires' : 'Partner garages'}
                      </Text>
                    )}
                    {previewGarages.map((g) => (
                      <TouchableOpacity
                        key={`pg-${g.id}`}
                        style={styles.previewRow}
                        activeOpacity={0.8}
                        onPress={() => {
                          closeSearchPanel();
                          navigation.navigate('GarageDetail', {
                            garageId: g.id,
                            initialGarage: g,
                          });
                        }}
                      >
                        <SafeImage
                          uri={resolveMediaUrl(g.photo_path || g.garage_photo_path)}
                          style={styles.previewThumb}
                          resizeMode="cover"
                        />
                        <View style={styles.previewInfoCol}>
                          <Text style={styles.previewTitle} numberOfLines={1}>
                            {g.company_name || g.name}
                          </Text>
                          <Text style={styles.previewMeta} numberOfLines={1}>
                            {g.city}
                            {g.address || g.garage_address ? ` • ${g.address || g.garage_address}` : ''}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : (
                  <View style={styles.previewErrorBox}>
                    <Text style={styles.previewEmpty}>{t.search.emptyTitle}</Text>
                    {hasOtherFilters && (
                      <TouchableOpacity
                        style={styles.previewRetryBtn}
                        onPress={() =>
                          setFilters((prev) => ({ q: prev.q }))
                        }
                      >
                        <Text style={styles.previewRetryText}>
                          {t.common.resetFilters}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                <TouchableOpacity
                  style={styles.searchSubmitRow}
                  onPress={openResults}
                >
                  <Search size={15} color={colors.white} />
                  <Text style={styles.searchSubmitRowText} numberOfLines={1}>
                    {t.search.seeAllResultsFor.replace(
                      '{query}',
                      filters.q.trim(),
                    )}
                    {liveCount !== null ? ` (${liveCount})` : ''}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
        {searchScope === 'parts' ? (
          <View style={{ gap: 12 }}>
            <View style={styles.accCard}>
              <View style={styles.accBody}>
                <Text style={styles.rangeLabel}>
                  {lang === 'fr' ? 'Catégorie de véhicule' : 'Vehicle category'}
                </Text>
                <View style={styles.pillWrap}>
                  <TouchableOpacity
                    style={[styles.filterPill, !partFilters.vehicle_category && styles.filterPillActive]}
                    onPress={() => setPartFilters((p) => ({ ...p, vehicle_category: undefined }))}
                  >
                    <Text style={[styles.filterPillText, !partFilters.vehicle_category && styles.filterPillTextActive]}>
                      {lang === 'fr' ? 'Tous' : 'All'}
                    </Text>
                  </TouchableOpacity>
                  {(partMeta?.vehicle_categories ?? []).map((vc) => {
                    const active = partFilters.vehicle_category === vc.value;
                    return (
                      <TouchableOpacity
                        key={vc.value}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                        onPress={() =>
                          setPartFilters((p) => ({
                            ...p,
                            vehicle_category: active ? undefined : vc.value,
                          }))
                        }
                      >
                        <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                          {lang === 'fr' ? vc.label_fr : vc.label_en}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.rangeLabel, { marginTop: 8 }]}>
                  {lang === 'fr' ? 'Type de pièce' : 'Part type'}
                </Text>
                <View style={styles.pillWrap}>
                  {(partMeta?.part_types ?? []).map((pt) => {
                    const active = partFilters.part_type === pt.value;
                    return (
                      <TouchableOpacity
                        key={pt.value}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                        onPress={() =>
                          setPartFilters((p) => ({
                            ...p,
                            part_type: active ? undefined : pt.value,
                          }))
                        }
                      >
                        <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                          {lang === 'fr' ? pt.label_fr : pt.label_en}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.rangeLabel, { marginTop: 8 }]}>
                  {lang === 'fr' ? 'État' : 'Condition'}
                </Text>
                <View style={styles.pillWrap}>
                  {(
                    [
                      { value: 'neuf', label: lang === 'fr' ? 'Neuf' : 'New' },
                      { value: 'occasion', label: lang === 'fr' ? 'Occasion' : 'Used' },
                      { value: 'reconditionne', label: lang === 'fr' ? 'Reconditionné' : 'Refurbished' },
                    ] as const
                  ).map((c) => {
                    const active = partFilters.condition === c.value;
                    return (
                      <TouchableOpacity
                        key={c.value}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                        onPress={() =>
                          setPartFilters((p) => ({
                            ...p,
                            condition: active ? undefined : c.value,
                          }))
                        }
                      >
                        <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                          {c.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.rangeLabel, { marginTop: 8 }]}>
                  {lang === 'fr' ? 'Ville' : 'City'}
                </Text>
                <View style={styles.pillWrap}>
                  {POPULAR_CITIES.map((c) => {
                    const active = partFilters.city === c;
                    return (
                      <TouchableOpacity
                        key={c}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                        onPress={() =>
                          setPartFilters((p) => ({
                            ...p,
                            city: active ? undefined : c,
                          }))
                        }
                      >
                        <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                          {c}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>
          </View>
        ) : searchScope === 'garages' ? (
          <View style={{ gap: 12 }}>
            <View style={styles.accCard}>
              <View style={styles.accBody}>
                <Text style={styles.rangeLabel}>{lang === 'fr' ? 'Ville' : 'City'}</Text>
                <View style={styles.pillWrap}>
                  <TouchableOpacity
                    style={[styles.filterPill, !garageCity && styles.filterPillActive]}
                    onPress={() => setGarageCity('')}
                  >
                    <Text style={[styles.filterPillText, !garageCity && styles.filterPillTextActive]}>
                      {lang === 'fr' ? 'Toutes' : 'All'}
                    </Text>
                  </TouchableOpacity>
                  {POPULAR_CITIES.map((c) => {
                    const active = garageCity === c;
                    return (
                      <TouchableOpacity
                        key={c}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                        onPress={() => setGarageCity(active ? '' : c)}
                      >
                        <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                          {c}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.rangeLabel, { marginTop: 8 }]}>
                  {lang === 'fr' ? 'Type de véhicule' : 'Vehicle type'}
                </Text>
                <View style={styles.pillWrap}>
                  {GARAGE_VEHICLE_TYPES.map((vt) => {
                    const active = garageVehicleType === vt.value;
                    return (
                      <TouchableOpacity
                        key={vt.value}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                        onPress={() => setGarageVehicleType(active ? '' : vt.value)}
                      >
                        <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                          {lang === 'fr' ? vt.label_fr : vt.label_en}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.rangeLabel, { marginTop: 8 }]}>
                  {lang === 'fr' ? 'Spécialité' : 'Specialty'}
                </Text>
                <View style={styles.pillWrap}>
                  {WORK_CATEGORIES.map((sp) => {
                    const active = garageSpecialty === sp.value;
                    return (
                      <TouchableOpacity
                        key={sp.value}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                        onPress={() => setGarageSpecialty(active ? '' : sp.value)}
                      >
                        <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                          {lang === 'fr' ? sp.label_fr : sp.label_en}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>

            {scopedGarages.map((g) => (
              <TouchableOpacity
                key={g.id}
                style={[styles.accCard, { padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }]}
                onPress={() =>
                  navigation.navigate('GarageDetail', {
                    garageId: g.id,
                    initialGarage: g,
                  })
                }
              >
                <SafeImage
                  uri={resolveMediaUrl(g.photo_path || g.garage_photo_path)}
                  style={styles.previewThumb}
                  resizeMode="cover"
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.previewTitle} numberOfLines={1}>
                    {g.company_name || g.name}
                  </Text>
                  <Text style={styles.previewMeta} numberOfLines={1}>
                    {g.city}
                    {g.address || g.garage_address ? ` • ${g.address || g.garage_address}` : ''}
                  </Text>
                </View>
                <ArrowRight size={16} color={colors.orange} />
              </TouchableOpacity>
            ))}
          </View>
        ) : (
        <>
        {/* 1. Make & Model */}
        <View style={styles.accCard}>
          {renderSectionHeader(
            'makeModel',
            t.search.makeAndModel,
            t.search.any,
            makeModelSummary,
            Building2,
          )}
          {expanded === 'makeModel' && (
            <View style={styles.accBody}>
              {popularBrands.length > 0 ? (
                <View style={styles.brandGrid}>
                  {popularBrands.map((brand) => {
                    const active = String(filters.brand_id) === String(brand.id);
                    return (
                      <TouchableOpacity
                        key={brand.id}
                        style={[styles.brandTile, active && styles.brandTileActive]}
                        activeOpacity={0.8}
                        onPress={() =>
                          applyMakeModelSelection(
                            active ? {} : { brand_id: String(brand.id) },
                          )
                        }
                      >
                        <BrandLogo slug={brand.slug} name={brand.name} size={28} />
                        <Text
                          style={[styles.brandTileLabel, active && styles.brandTileLabelActive]}
                          numberOfLines={1}
                        >
                          {brand.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : metaLoading ? (
                <View style={styles.brandsStateBox}>
                  <ActivityIndicator color={colors.orange} />
                  <Text style={styles.brandsStateText}>{t.common.loading}</Text>
                </View>
              ) : (
                <View style={styles.brandsStateBox}>
                  <Text style={styles.brandsStateText}>
                    {metaError || t.search.brandsLoadError}
                  </Text>
                  <TouchableOpacity style={styles.brandsRetryBtn} onPress={refreshMeta}>
                    <RefreshCw size={14} color="#fff" />
                    <Text style={styles.brandsRetryBtnText}>{t.common.retry}</Text>
                  </TouchableOpacity>
                </View>
              )}

              {selectedBrand && availableModels.length > 0 && (
                <TouchableOpacity
                  style={styles.modelSelectRow}
                  onPress={() => openMakeModal(String(selectedBrand.id))}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>{t.home.model}</Text>
                    <Text style={styles.selectValueText} numberOfLines={1}>
                      {selectedModelNames.length > 0
                        ? selectedModelNames.join(', ')
                        : excludedModelNames.length > 0
                          ? `≠ ${excludedModelNames.join(', ')}`
                          : t.common.allModels}
                      {filters.variant ? ` • ${filters.variant}` : ''}
                    </Text>
                  </View>
                  <ChevronDown size={18} color={colors.muted} />
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.purpleOutlineBtn}
                onPress={() => openMakeModal()}
              >
                <Text style={styles.purpleOutlineBtnText}>{t.search.allMakes}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* 1b. Vehicle type (Motorcycle & Camper/Minibus sub-types) */}
        {(isMoto || isCamper || isHeavyMachinery) && (
          <View style={styles.accCard}>
            {renderSectionHeader(
              'vehicleType',
              t.search.vehicleType,
              t.search.any,
              vehicleTypeSummary,
              isMoto ? HelmetIcon : Umbrella,
            )}
            {expanded === 'vehicleType' && (
              <View style={styles.accBody}>
                <View style={styles.pillSection}>
                  <Text style={styles.rangeLabel}>{t.search.vehicleType}</Text>
                  <View style={styles.pillWrap}>
                    {(showAllSubtypes
                      ? subBodyTypeOptions
                      : subBodyTypeOptions.slice(0, 5)
                    ).map((bt) => {
                      const active = filters.body_type === bt.value;
                      return (
                        <TouchableOpacity
                          key={bt.value}
                          style={[styles.filterPill, active && styles.filterPillActive]}
                          onPress={() =>
                            updateField('body_type', active ? '' : bt.value)
                          }
                        >
                          <Text
                            style={[
                              styles.filterPillText,
                              active && styles.filterPillTextActive,
                            ]}
                          >
                            {lang === 'fr' ? bt.label_fr : bt.label_en}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                    <TouchableOpacity
                      style={styles.showAllInlineBtn}
                      onPress={() => setShowAllSubtypes((prev) => !prev)}
                    >
                      <Text style={styles.showAllInlineText}>
                        {showAllSubtypes ? t.search.showLess : t.search.showAll}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
          </View>
        )}

        {/* 2. Condition (First registration & Mileage) */}
        <View style={styles.accCard}>
          {renderSectionHeader(
            'condition',
            t.search.conditionSection,
            t.search.conditionSub,
            conditionSummary,
            CalendarCheck,
          )}
          {expanded === 'condition' && (
            <View style={styles.accBody}>
              {/* First Registration */}
              <View style={styles.rangeBlock}>
                <View style={styles.rangeHeaderRow}>
                  <Text style={styles.rangeLabel}>{t.search.firstRegistration}</Text>
                  <Text style={styles.rangeCurrent}>
                    {filters.year_min || filters.year_max
                      ? `${filters.year_min || YEAR_MIN} – ${filters.year_max || YEAR_MAX}`
                      : t.search.any}
                  </Text>
                </View>
                <RangeSlider
                  min={YEAR_MIN}
                  max={YEAR_MAX}
                  step={1}
                  lowValue={parseNum(filters.year_min)}
                  highValue={parseNum(filters.year_max)}
                  onChange={(lo, hi) =>
                    setFilters((prev) => ({
                      ...prev,
                      year_min: lo !== undefined ? String(lo) : undefined,
                      year_max: hi !== undefined ? String(hi) : undefined,
                    }))
                  }
                />
                <View style={styles.row2}>
                  <View style={styles.rangeInputBox}>
                    <TextInput
                      value={filters.year_min ?? ''}
                      onChangeText={(v) => updateField('year_min', v)}
                      keyboardType="numeric"
                      placeholder={t.search.from}
                      placeholderTextColor={colors.muted}
                      style={styles.rangeInput}
                    />
                  </View>
                  <View style={styles.rangeInputBox}>
                    <TextInput
                      value={filters.year_max ?? ''}
                      onChangeText={(v) => updateField('year_max', v)}
                      keyboardType="numeric"
                      placeholder={t.search.to}
                      placeholderTextColor={colors.muted}
                      style={styles.rangeInput}
                    />
                  </View>
                </View>
              </View>

              {/* Mileage */}
              <View style={styles.rangeBlock}>
                <View style={styles.rangeHeaderRow}>
                  <Text style={styles.rangeLabel}>{t.search.mileage}</Text>
                  <Text style={styles.rangeCurrent}>
                    {filters.mileage_min || filters.mileage_max
                      ? `${filters.mileage_min ? formatKm(Number(filters.mileage_min)) : '0 km'} – ${
                          filters.mileage_max
                            ? formatKm(Number(filters.mileage_max))
                            : isMoto
                              ? '100 000+ km'
                              : '300 000+ km'
                        }`
                      : t.search.any}
                  </Text>
                </View>
                <RangeSlider
                  min={0}
                  max={isMoto ? MOTO_MILEAGE_MAX : MILEAGE_MAX}
                  step={isMoto ? 2500 : 5000}
                  lowValue={parseNum(filters.mileage_min)}
                  highValue={parseNum(filters.mileage_max)}
                  onChange={(lo, hi) =>
                    setFilters((prev) => ({
                      ...prev,
                      mileage_min: lo !== undefined ? String(lo) : undefined,
                      mileage_max: hi !== undefined ? String(hi) : undefined,
                    }))
                  }
                />
                <View style={styles.row2}>
                  <View style={styles.rangeInputBox}>
                    <TextInput
                      value={filters.mileage_min ?? ''}
                      onChangeText={(v) => updateField('mileage_min', v)}
                      keyboardType="numeric"
                      placeholder={t.search.from}
                      placeholderTextColor={colors.muted}
                      style={styles.rangeInput}
                    />
                    <Text style={styles.unitText}>km</Text>
                  </View>
                  <View style={styles.rangeInputBox}>
                    <TextInput
                      value={filters.mileage_max ?? ''}
                      onChangeText={(v) => updateField('mileage_max', v)}
                      keyboardType="numeric"
                      placeholder={t.search.to}
                      placeholderTextColor={colors.muted}
                      style={styles.rangeInput}
                    />
                    <Text style={styles.unitText}>km</Text>
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* 3. Financial (Price, Seller, Top Deals) */}
        <View style={styles.accCard}>
          {renderSectionHeader(
            'financial',
            t.search.financialSection,
            t.search.financialSub,
            financialSummary,
            CircleDollarSign,
          )}
          {expanded === 'financial' && (
            <View style={styles.accBody}>
              {/* Segmented Purchase vs DEAL */}
              <View style={styles.segmentedRow}>
                <TouchableOpacity
                  style={[
                    styles.segmentedTab,
                    filters.featured !== '1' && styles.segmentedTabActive,
                  ]}
                  onPress={() => updateField('featured', '')}
                >
                  <Text
                    style={[
                      styles.segmentedText,
                      filters.featured !== '1' && styles.segmentedTextActive,
                    ]}
                  >
                    {t.search.purchase}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.segmentedTab,
                    filters.featured === '1' && styles.segmentedTabActive,
                  ]}
                  onPress={() => updateField('featured', '1')}
                >
                  <View style={styles.dealPillInline}>
                    <View style={styles.dealDot} />
                    <Text style={styles.dealPillText}>{t.home.topDealsBadge}</Text>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Price Slider */}
              <View style={styles.rangeBlock}>
                <View style={styles.rangeHeaderRow}>
                  <Text style={styles.rangeLabel}>{t.search.priceRange}</Text>
                  <Text style={styles.rangeCurrent}>
                    {filters.price_min || filters.price_max
                      ? `${filters.price_min ? formatFcfa(Number(filters.price_min)) : '0'} – ${
                          filters.price_max
                            ? formatFcfa(Number(filters.price_max))
                            : isMoto
                              ? '15M+'
                              : '50M+'
                        }`
                      : t.search.any}
                  </Text>
                </View>
                <RangeSlider
                  min={0}
                  max={isMoto ? MOTO_PRICE_MAX : PRICE_MAX}
                  step={isMoto ? 250000 : 500000}
                  lowValue={parseNum(filters.price_min)}
                  highValue={parseNum(filters.price_max)}
                  onChange={(lo, hi) =>
                    setFilters((prev) => ({
                      ...prev,
                      price_min: lo !== undefined ? String(lo) : undefined,
                      price_max: hi !== undefined ? String(hi) : undefined,
                    }))
                  }
                />
                <View style={styles.row2}>
                  <View style={styles.rangeInputBox}>
                    <TextInput
                      value={filters.price_min ?? ''}
                      onChangeText={(v) => updateField('price_min', v)}
                      keyboardType="numeric"
                      placeholder={t.search.from}
                      placeholderTextColor={colors.muted}
                      style={styles.rangeInput}
                    />
                    <Text style={styles.unitText}>FCFA</Text>
                  </View>
                  <View style={styles.rangeInputBox}>
                    <TextInput
                      value={filters.price_max ?? ''}
                      onChangeText={(v) => updateField('price_max', v)}
                      keyboardType="numeric"
                      placeholder={t.search.to}
                      placeholderTextColor={colors.muted}
                      style={styles.rangeInput}
                    />
                    <Text style={styles.unitText}>FCFA</Text>
                  </View>
                </View>
              </View>

              {/* Seller Type */}
              <View style={styles.pillSection}>
                <Text style={styles.rangeLabel}>{t.search.sellerType}</Text>
                <View style={styles.pillWrap}>
                  {[
                    { value: 'particulier', label: t.detail.privateSeller },
                    { value: 'concessionnaire', label: t.detail.dealer },
                  ].map((opt) => {
                    const active = filters.account_type === opt.value;
                    return (
                      <TouchableOpacity
                        key={opt.value}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                        onPress={() =>
                          updateField('account_type', active ? '' : opt.value)
                        }
                      >
                        <Text
                          style={[
                            styles.filterPillText,
                            active && styles.filterPillTextActive,
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Checkboxes: Verified sellers + DEAL */}
              <TouchableOpacity
                style={styles.checkRow}
                onPress={() =>
                  updateField('verified', filters.verified === '1' ? '' : '1')
                }
              >
                <View
                  style={[
                    styles.checkbox,
                    filters.verified === '1' && styles.checkboxChecked,
                  ]}
                >
                  {filters.verified === '1' && <Check size={14} color={colors.white} />}
                </View>
                <Text style={styles.checkText}>{t.search.verifiedSellersOnly}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.checkRow}
                onPress={() =>
                  updateField('featured', filters.featured === '1' ? '' : '1')
                }
              >
                <View
                  style={[
                    styles.checkbox,
                    filters.featured === '1' && styles.checkboxChecked,
                  ]}
                >
                  {filters.featured === '1' && <Check size={14} color={colors.white} />}
                </View>
                <View style={styles.dealPillInline}>
                  <View style={styles.dealDot} />
                  <Text style={styles.dealPillText}>{t.home.topDealsBadge}</Text>
                </View>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* 4. Technical Data */}
        <View style={styles.accCard}>
          {renderSectionHeader(
            'technical',
            t.search.technicalSection,
            t.search.technicalSub,
            technicalSummary,
            Wrench,
          )}
          {expanded === 'technical' && (
            <View style={styles.accBody}>
              {/* Transmission */}
              <View style={styles.pillSection}>
                <Text style={styles.rangeLabel}>{t.search.transmission}</Text>
                <View style={styles.pillWrap}>
                  {transmissionOptions.map((tr) => {
                    const active = filters.transmission === tr.value;
                    return (
                      <TouchableOpacity
                        key={tr.value}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                        onPress={() =>
                          updateField('transmission', active ? '' : tr.value)
                        }
                      >
                        <Text
                          style={[
                            styles.filterPillText,
                            active && styles.filterPillTextActive,
                          ]}
                        >
                          {lang === 'fr' ? tr.label_fr : tr.label_en}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Fuel Type */}
              <View style={styles.pillSection}>
                <Text style={styles.rangeLabel}>{t.search.fuel}</Text>
                <View style={styles.pillWrap}>
                  {fuelOptions.map((f) => {
                    const active = filters.fuel_type === f.value;
                    return (
                      <TouchableOpacity
                        key={f.value}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                        onPress={() =>
                          updateField('fuel_type', active ? '' : f.value)
                        }
                      >
                        <Text
                          style={[
                            styles.filterPillText,
                            active && styles.filterPillTextActive,
                          ]}
                        >
                          {lang === 'fr' ? f.label_fr : f.label_en}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Power */}
              <View style={styles.rangeBlock}>
                <View style={styles.rangeHeaderRow}>
                  <Text style={styles.rangeLabel}>{t.search.power}</Text>
                  <Text style={styles.rangeCurrent}>
                    {filters.power_min || filters.power_max
                      ? `${filters.power_min ? `${filters.power_min} ${t.detail.hp}` : '0'} – ${
                          filters.power_max
                            ? `${filters.power_max} ${t.detail.hp}`
                            : `${isMoto ? MOTO_POWER_MAX : POWER_MAX}+ ${t.detail.hp}`
                        }`
                      : t.search.any}
                  </Text>
                </View>
                <RangeSlider
                  min={isMoto ? MOTO_POWER_MIN : POWER_MIN}
                  max={isMoto ? MOTO_POWER_MAX : POWER_MAX}
                  step={isMoto ? 5 : 10}
                  lowValue={parseNum(filters.power_min)}
                  highValue={parseNum(filters.power_max)}
                  onChange={(lo, hi) =>
                    setFilters((prev) => ({
                      ...prev,
                      power_min: lo !== undefined ? String(lo) : undefined,
                      power_max: hi !== undefined ? String(hi) : undefined,
                    }))
                  }
                />
                <View style={styles.row2}>
                  <View style={styles.rangeInputBox}>
                    <TextInput
                      value={filters.power_min ?? ''}
                      onChangeText={(v) => updateField('power_min', v)}
                      keyboardType="numeric"
                      placeholder={t.search.from}
                      placeholderTextColor={colors.muted}
                      style={styles.rangeInput}
                    />
                    <Text style={styles.unitText}>{t.detail.hp}</Text>
                  </View>
                  <View style={styles.rangeInputBox}>
                    <TextInput
                      value={filters.power_max ?? ''}
                      onChangeText={(v) => updateField('power_max', v)}
                      keyboardType="numeric"
                      placeholder={t.search.to}
                      placeholderTextColor={colors.muted}
                      style={styles.rangeInput}
                    />
                    <Text style={styles.unitText}>{t.detail.hp}</Text>
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* 5. Location */}
        <View style={styles.accCard}>
          {renderSectionHeader(
            'location',
            t.search.locationSection,
            t.search.anywhere,
            locationSummary,
            MapPin,
          )}
          {expanded === 'location' && (
            <View style={styles.accBody}>
              <View style={styles.pillSection}>
                <Text style={styles.rangeLabel}>{t.search.country}</Text>
                <View style={styles.countryBox}>
                  <Text style={styles.countryText}>{t.search.cameroon}</Text>
                </View>
              </View>

              <View style={styles.pillSection}>
                <Text style={styles.rangeLabel}>{t.home.city}</Text>
                <TouchableOpacity
                  style={styles.cityPickerBox}
                  onPress={() => setPicker('city')}
                >
                  <Text
                    style={[
                      styles.cityPickerText,
                      !filters.city && styles.cityPickerPlaceholder,
                    ]}
                  >
                    {filters.city || t.common.allCameroon}
                  </Text>
                  <ChevronDown size={18} color={colors.muted} />
                </TouchableOpacity>
              </View>

              <View style={styles.pillWrap}>
                {POPULAR_CITIES.map((c) => {
                  const active = filters.city === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      style={[styles.filterPill, active && styles.filterPillActive]}
                      onPress={() => updateField('city', active ? '' : c)}
                    >
                      <Text
                        style={[
                          styles.filterPillText,
                          active && styles.filterPillTextActive,
                        ]}
                      >
                        {c}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}
        </View>
        </>
        )}
      </ScrollView>

      {/* Bottom Action Bar: More filters + Show Offers */}
      <View style={styles.bottomBar}>
        {searchScope === 'auto' && (
          <TouchableOpacity
            style={styles.moreFiltersBtn}
            activeOpacity={0.85}
            onPress={() => setMoreFiltersOpen(true)}
          >
            <SlidersHorizontal size={16} color={colors.purple} />
            <Text style={styles.moreFiltersText} numberOfLines={1}>
              {t.search.moreFilters}
            </Text>
            {extraFiltersCount > 0 && (
              <View style={styles.extraBadge}>
                <Text style={styles.extraBadgeText}>{extraFiltersCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.showOffersBtn}
          activeOpacity={0.88}
          onPress={() => {
            if (searchScope === 'parts') {
              navigation.navigate('SparePartsSearchResults', {
                filters: {
                  ...partFilters,
                  ...(filters.q?.trim() ? { q: filters.q.trim() } : {}),
                },
              });
            } else if (searchScope === 'garages') {
              navigation.navigate('Garages');
            } else {
              openResults();
            }
          }}
        >
          <Search size={16} color={colors.white} />
          <Text style={styles.showOffersText} numberOfLines={1}>
            {searchScope === 'parts'
              ? `${lang === 'fr' ? 'Voir les pièces' : 'View parts'}${partsCount !== null ? ` (${partsCount})` : ''}`
              : searchScope === 'garages'
                ? `${lang === 'fr' ? 'Ouvrir l’annuaire' : 'Open directory'} (${scopedGarages.length})`
                : offerButtonText}
          </Text>
        </TouchableOpacity>
      </View>

      <SelectModal
        visible={picker !== null}
        title={pickerConfig.title}
        options={pickerConfig.options}
        selectedValue={picker ? (filters[picker] as string) ?? '' : ''}
        searchable={pickerConfig.searchable}
        clearLabel={t.common.all}
        onSelect={(val) => {
          if (picker) updateField(picker, val);
        }}
        onClose={() => setPicker(null)}
      />

      <MakeModelModal
        visible={makeModelOpen}
        brands={meta?.brands ?? []}
        vehicleType={filters.vehicle_type}
        loading={metaLoading}
        error={metaError}
        onRetry={refreshMeta}
        initialSelection={{
          brand_id: filters.brand_id,
          exclude_brand_id: filters.exclude_brand_id,
          car_model_id: filters.car_model_id,
          exclude_car_model_id: filters.exclude_car_model_id,
          variant: filters.variant,
        }}
        startOnBrandId={makeModelStartBrandId}
        onApply={applyMakeModelSelection}
        onClose={() => setMakeModelOpen(false)}
      />

      <MoreFiltersModal
        visible={moreFiltersOpen}
        filters={filters}
        totalCount={liveCount}
        onUpdateField={updateField}
        onResetExtra={resetExtraFilters}
        onClose={() => setMoreFiltersOpen(false)}
        onShowOffers={openResults}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: colors.bg },
  topSearchRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  searchPill: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 14,
    gap: 10,
  },
  searchIconWrap: {
    position: 'relative' as const,
    width: 22,
    height: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  sparkleMini: {
    position: 'absolute' as const,
    top: -1,
    right: -2,
  },
  searchPillInput: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    paddingVertical: 0,
  },
  trashBtn: {
    width: 40,
    height: 40,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  categoryTabBar: {
    flexDirection: 'row' as const,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  categoryTab: {
    flex: 1,
    height: 46,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  categoryTabActive: {
    borderBottomColor: colors.orange,
  },
  scroll: {
    padding: 14,
    gap: 11,
    paddingBottom: 22,
  },
  accCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    overflow: 'hidden' as const,
  },
  accHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  accIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.inputBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  accIconBoxActive: {
    backgroundColor: colors.orangeSoft,
  },
  accTitleCol: {
    flex: 1,
    gap: 3,
  },
  accTitle: {
    fontSize: 15,
    fontWeight: '800' as const,
    color: colors.heading,
  },
  accSubtitle: {
    fontSize: 13,
    color: colors.muted,
    fontWeight: '500' as const,
  },
  summaryChipRow: {
    flexDirection: 'row' as const,
    gap: 6,
    paddingTop: 2,
  },
  summaryChip: {
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  summaryChipText: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  accBody: {
    paddingHorizontal: 14,
    paddingBottom: 16,
    paddingTop: 4,
    gap: 14,
  },
  brandGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  brandTile: {
    width: '23.2%' as const,
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 6,
    gap: 5,
  },
  brandTileActive: {
    borderColor: colors.purple,
    backgroundColor: colors.purpleSoft,
  },
  brandTileLabel: {
    fontSize: 10,
    fontWeight: '600' as const,
    color: colors.muted,
  },
  brandTileLabelActive: {
    color: colors.heading,
    fontWeight: '700' as const,
  },
  brandsStateBox: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  brandsStateText: {
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center' as const,
    lineHeight: 18,
  },
  brandsRetryBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    backgroundColor: colors.orange,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  brandsRetryBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700' as const,
  },
  modelSelectRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  inputLabel: {
    fontSize: 11,
    color: colors.muted,
    marginBottom: 2,
  },
  selectValueText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.heading,
  },
  purpleOutlineBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.purple,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  purpleOutlineBtnText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.purple,
  },
  rangeBlock: {
    gap: 8,
  },
  rangeHeaderRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 8,
  },
  rangeLabel: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.heading,
  },
  rangeCurrent: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.muted,
  },
  row2: {
    flexDirection: 'row' as const,
    gap: 10,
  },
  rangeInputBox: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 12,
    gap: 6,
  },
  rangeInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    paddingVertical: 0,
  },
  unitText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.muted,
  },
  segmentedRow: {
    flexDirection: 'row' as const,
    borderRadius: 10,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden' as const,
  },
  segmentedTab: {
    flex: 1,
    height: 42,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: 10,
  },
  segmentedTabActive: {
    borderColor: colors.purple,
    backgroundColor: colors.purpleSoft,
  },
  segmentedText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.muted,
  },
  segmentedTextActive: {
    color: colors.heading,
  },
  dealPillInline: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    backgroundColor: '#FB8C6F',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  dealDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#121316',
  },
  dealPillText: {
    color: '#121316',
    fontSize: 11,
    fontWeight: '900' as const,
  },
  pillSection: {
    gap: 8,
  },
  pillWrap: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    borderColor: colors.purple,
    backgroundColor: colors.purpleSoft,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  filterPillTextActive: {
    color: colors.heading,
    fontWeight: '700' as const,
  },
  showAllInlineBtn: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    justifyContent: 'center' as const,
  },
  showAllInlineText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: colors.orange,
  },
  checkRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    paddingVertical: 2,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  checkboxChecked: {
    backgroundColor: colors.purple,
    borderColor: colors.purple,
  },
  checkText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.text,
  },
  countryBox: {
    height: 46,
    borderRadius: 10,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center' as const,
    paddingHorizontal: 14,
  },
  countryText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.heading,
  },
  cityPickerBox: {
    height: 46,
    borderRadius: 10,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 14,
  },
  cityPickerText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.heading,
  },
  cityPickerPlaceholder: {
    color: colors.muted,
    fontWeight: '500' as const,
  },
  bottomBar: {
    flexDirection: 'row' as const,
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  moreFiltersBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.purple,
    backgroundColor: colors.card,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 7,
    paddingHorizontal: 10,
  },
  moreFiltersText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.purple,
  },
  extraBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.purple,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 5,
  },
  extraBadgeText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '800' as const,
  },
  showOffersBtn: {
    flex: 1.25,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.orange,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 7,
    paddingHorizontal: 10,
  },
  showOffersText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800' as const,
  },
  searchPillFocused: {
    borderColor: colors.orange,
  },
  searchGoBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.orange,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  searchPanel: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: 14,
    gap: 10,
  },
  searchPanelHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  searchPanelTitle: {
    fontSize: 13,
    fontWeight: '800' as const,
    color: colors.heading,
  },
  searchPanelClose: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: colors.orange,
  },
  searchPanelBody: {
    gap: 10,
  },
  searchSuggestBlock: {
    gap: 6,
  },
  searchSubLabel: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: colors.muted,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.4,
  },
  suggestChip: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.purple,
    backgroundColor: colors.purpleSoft,
  },
  suggestChipText: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: colors.heading,
  },
  previewList: {
    gap: 8,
  },
  previewRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  previewThumb: {
    width: 58,
    height: 44,
    borderRadius: 8,
    backgroundColor: colors.inputBg,
  },
  previewInfoCol: {
    flex: 1,
    gap: 2,
  },
  previewLoader: {
    marginVertical: 10,
  },
  previewTitle: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: colors.heading,
  },
  previewMeta: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '500' as const,
  },
  previewEmpty: {
    fontSize: 13,
    color: colors.muted,
    paddingVertical: 6,
  },
  previewErrorBox: {
    gap: 8,
    paddingVertical: 4,
  },
  previewRetryBtn: {
    alignSelf: 'flex-start' as const,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.orange,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  previewRetryText: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: colors.orange,
  },
  searchSubmitRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: colors.orange,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  searchSubmitRowText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800' as const,
  },
});
