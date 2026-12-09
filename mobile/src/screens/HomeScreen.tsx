import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  type ImageSourcePropType,
  KeyboardAvoidingView,
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { type CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Bike,
  Car,
  Check,
  ChevronDown,
  Mail,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  // Tag, // Used by Featured Categories (commented out for now)
  Truck,
  User as UserIcon,
  Wrench,
  X,
  // Zap, // Used by Featured Categories (commented out for now)
} from 'lucide-react-native';
import { AdCarousel } from '../components/AdCarousel';
import { BrandLogo } from '../components/BrandLogo';
import { SafeImage } from '../components/SafeImage';
import { VehicleCard } from '../components/VehicleCard';
import type { SelectOption } from '../components/SelectModal';
import { useRetryOnAppActive } from '../hooks/useRetryOnAppActive';
import { resolveMediaUrl } from '../lib/config';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useMeta } from '../providers/MetaProvider';
import { useNotifications } from '../providers/NotificationsProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import { vehicleService } from '../services/vehicleService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { GaragePartner, Vehicle, VehicleSearchFilters } from '../types';

type NavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'HomeTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

type PickerKind = 'brand' | 'model' | 'price' | 'city' | null;

const FALLBACK_BODY_TYPES = [
  { value: 'suv', label_fr: 'SUV / 4x4', label_en: 'SUV / 4x4' },
  { value: 'berline', label_fr: 'Berline', label_en: 'Sedan' },
  { value: 'pickup', label_fr: 'Pick-up', label_en: 'Pick-up' },
  { value: 'citadine', label_fr: 'Citadine', label_en: 'City car' },
  { value: 'utilitaire', label_fr: 'Utilitaire', label_en: 'Utility' },
  { value: 'coupe', label_fr: 'Coupé / Sport', label_en: 'Coupe / Sport' },
  { value: 'moto', label_fr: 'Moto', label_en: 'Motorbike' },
  { value: 'moto_electrique', label_fr: 'Moto électrique', label_en: 'Electric motorbike' },
];

const VEHICLE_TYPE_IMAGES: Record<string, ImageSourcePropType> = {
  suv: require('../assets/vehicle-types/suv.png'),
  berline: require('../assets/vehicle-types/berline.png'),
  pickup: require('../assets/vehicle-types/pickup.png'),
  citadine: require('../assets/vehicle-types/citadine.png'),
  utilitaire: require('../assets/vehicle-types/utilitaire.png'),
  coupe: require('../assets/vehicle-types/coupe.png'),
  moto: require('../assets/vehicle-types/moto.png'),
  moto_electrique: require('../assets/vehicle-types/moto_electrique.png'),
};

export function HomeScreen() {
  const navigation = useNavigation<NavProp>();
  const { lang, t } = useLanguage();
  const { meta, refreshMeta } = useMeta();
  const { unreadCount } = useNotifications();
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const VEHICLE_TABS = useMemo(
    () =>
      [
        { key: 'car', label: t.home.cars, icon: Car },
        { key: 'pickup', label: t.home.pickups, icon: Truck },
        { key: 'moto', label: t.home.motos, icon: Bike },
        { key: 'utility', label: t.home.utilities, icon: Truck },
        {
          key: 'heavy_machinery',
          label: lang === 'fr' ? 'Engins lourds' : 'Heavy machinery',
          icon: Truck,
        },
      ] as const,
    [t, lang],
  );

  const priceOptions = useMemo(
    () => [
      { value: '3000000', label: `${lang === 'fr' ? "Jusqu'à" : 'Up to'} 3 000 000 FCFA` },
      { value: '5000000', label: `${lang === 'fr' ? "Jusqu'à" : 'Up to'} 5 000 000 FCFA` },
      { value: '8000000', label: `${lang === 'fr' ? "Jusqu'à" : 'Up to'} 8 000 000 FCFA` },
      { value: '12000000', label: `${lang === 'fr' ? "Jusqu'à" : 'Up to'} 12 000 000 FCFA` },
      { value: '20000000', label: `${lang === 'fr' ? "Jusqu'à" : 'Up to'} 20 000 000 FCFA` },
      { value: '35000000', label: `${lang === 'fr' ? "Jusqu'à" : 'Up to'} 35 000 000 FCFA` },
    ],
    [lang],
  );

  const [keyword, setKeyword] = useState('');
  const [listingType, setListingType] = useState<'' | 'sale' | 'rent'>('');
  const [vehicleType, setVehicleType] = useState<
    'car' | 'pickup' | 'moto' | 'utility' | 'heavy_machinery'
  >('car');
  const [brandId, setBrandId] = useState('');
  const [modelId, setModelId] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [city, setCity] = useState('');

  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [quickSearchCount, setQuickSearchCount] = useState<number | null>(null);
  const [pickerKind, setPickerKind] = useState<PickerKind>(null);
  const [pickerQuery, setPickerQuery] = useState('');

  const [featuredVehicles, setFeaturedVehicles] = useState<Vehicle[]>([]);
  const [recentVehicles, setRecentVehicles] = useState<Vehicle[]>([]);
  const [popularGarages, setPopularGarages] = useState<GaragePartner[]>([]);
  const [feedFilter, setFeedFilter] = useState<'all' | 'sale' | 'rent'>('all');
  const [feedPage, setFeedPage] = useState(1);
  const [feedHasMore, setFeedHasMore] = useState(true);
  const [feedLoading, setFeedLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const scrolledRef = useRef(false);
  const loadingMoreRef = useRef(false);

  const selectedBrand = useMemo(
    () => meta?.brands?.find((b) => String(b.id) === brandId),
    [meta, brandId],
  );

  const availableModels = useMemo(() => {
    const models = selectedBrand?.car_models ?? [];
    if (!models.length) return [];
    const typed = models.filter((m) => !m.vehicle_type || m.vehicle_type === vehicleType);
    return typed.length ? typed : models;
  }, [selectedBrand, vehicleType]);

  const selectedModel = useMemo(
    () => availableModels.find((m) => String(m.id) === modelId),
    [availableModels, modelId],
  );

  const loadHomeData = useCallback(async () => {
    try {
      setLoadError(null);
      const [featRes, recRes, garRes] = await Promise.all([
        vehicleService.search({ featured: '1' }, 1, 8),
        vehicleService.search({}, 1, 10),
        userSpaceService.getGarages().catch(() => ({ garages: [] })),
      ]);
      setFeaturedVehicles(featRes.data ?? []);
      setRecentVehicles(recRes.data ?? []);
      setPopularGarages(garRes.garages ?? []);
      setFeedPage(1);
      setFeedHasMore((recRes.current_page ?? 1) < (recRes.last_page ?? 1));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handleSelectFeedFilter = useCallback(async (next: 'all' | 'sale' | 'rent') => {
    setFeedFilter(next);
    setFeedPage(1);
    setFeedHasMore(true);
    setFeedLoading(true);
    try {
      const filters: VehicleSearchFilters =
        next === 'sale' || next === 'rent' ? { listing_type: next } : {};
      const res = await vehicleService.search(filters, 1, 10);
      setRecentVehicles(res.data ?? []);
      setFeedHasMore((res.current_page ?? 1) < (res.last_page ?? 1));
    } catch {
      // ignore
    } finally {
      setFeedLoading(false);
    }
  }, []);

  const loadMoreFeed = useCallback(async () => {
    if (loadingMoreRef.current || !feedHasMore || loading) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const nextPage = feedPage + 1;
      const filters: VehicleSearchFilters =
        feedFilter === 'sale' || feedFilter === 'rent' ? { listing_type: feedFilter } : {};
      const res = await vehicleService.search(filters, nextPage, 10);
      setRecentVehicles((prev) => {
        const seen = new Set(prev.map((v) => v.id));
        return [...prev, ...(res.data ?? []).filter((v) => !seen.has(v.id))];
      });
      setFeedPage(nextPage);
      setFeedHasMore((res.current_page ?? nextPage) < (res.last_page ?? nextPage));
    } catch {
      // ignore
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [feedHasMore, feedPage, feedFilter, loading]);

  const handleFeedScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
      const next = contentOffset.y > 90;
      if (next !== scrolledRef.current) {
        scrolledRef.current = next;
        setIsScrolled(next);
      }
      if (contentOffset.y + layoutMeasurement.height >= contentSize.height - 320) {
        loadMoreFeed();
      }
    },
    [loadMoreFeed],
  );

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData]);

  useRetryOnAppActive(Boolean(loadError), loadHomeData, loading);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshMeta(), loadHomeData()]);
  };

  const buildCurrentFilters = useCallback((): VehicleSearchFilters => ({
    ...(keyword.trim() ? { q: keyword.trim() } : {}),
    ...(listingType ? { listing_type: listingType } : {}),
    vehicle_type: vehicleType,
    ...(brandId ? { brand_id: brandId } : {}),
    ...(modelId ? { car_model_id: modelId } : {}),
    ...(priceMax ? { price_max: priceMax } : {}),
    ...(city ? { city } : {}),
  }), [keyword, listingType, vehicleType, brandId, modelId, priceMax, city]);

  useEffect(() => {
    if (!quickSearchOpen) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      vehicleService
        .search(buildCurrentFilters(), 1, 1)
        .then((res) => {
          if (!cancelled) setQuickSearchCount(res.total);
        })
        .catch(() => {
          if (!cancelled) setQuickSearchCount(null);
        });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [quickSearchOpen, buildCurrentFilters]);

  const handleSearch = () => {
    const filters = buildCurrentFilters();
    setQuickSearchOpen(false);
    setPickerKind(null);
    navigation.navigate('SearchResults', { filters });
  };

  const handleResetQuickSearch = () => {
    setKeyword('');
    setListingType('');
    setVehicleType('car');
    setBrandId('');
    setModelId('');
    setPriceMax('');
    setCity('');
  };

  const openAuth = () => navigation.navigate('Login');

  const openCategorySearch = (filters: VehicleSearchFilters, title: string) => {
    navigation.navigate('SearchResults', { filters, title });
  };

  const dealsList = featuredVehicles.length > 0 ? featuredVehicles : recentVehicles.slice(0, 6);
  const heroBgImage = resolveMediaUrl(dealsList[0]?.images?.[0]?.path);

  const searchBarSummary = useMemo(() => {
    const parts: string[] = [];
    if (selectedBrand) parts.push(selectedBrand.name);
    if (selectedModel) parts.push(selectedModel.name);
    if (city) parts.push(city);
    if (priceMax) {
      const found = priceOptions.find((p) => p.value === priceMax);
      if (found) parts.push(found.label);
    }
    return {
      title: keyword.trim() || t.home.searchPlaceholder,
      meta: parts.length ? parts.join(' • ') : t.home.searchMetaPlaceholder,
    };
  }, [keyword, selectedBrand, selectedModel, city, priceMax, priceOptions, t]);

  /* Featured Categories temporarily hidden per user request
  const featuredCategories = useMemo(
    () => [
      {
        key: 'ev',
        title: t.home.evHybrid,
        subtitle: t.home.catElectricSub,
        icon: Zap,
        bg: '#1D2B53',
        iconBg: 'rgba(255,255,255,0.18)',
        iconColor: '#93C5FD',
        image:
          'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=500&q=75',
        filters: { ev: '1' } as VehicleSearchFilters,
      },
      {
        key: 'budget',
        title: t.home.under5m,
        subtitle: t.home.catBudgetSub,
        icon: Tag,
        bg: '#1A342B',
        iconBg: 'rgba(16,185,129,0.25)',
        iconColor: '#34D399',
        image:
          'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=500&q=75',
        filters: { price_max: '5000000' } as VehicleSearchFilters,
      },
      {
        key: 'new',
        title: t.home.newCars,
        subtitle: t.home.catNewSub,
        icon: Sparkles,
        bg: '#23324D',
        iconBg: 'rgba(59,130,246,0.25)',
        iconColor: '#60A5FA',
        image:
          'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=500&q=75',
        filters: { condition: 'neuf' } as VehicleSearchFilters,
      },
      {
        key: 'import',
        title: t.home.europeImport,
        subtitle: t.home.catImportSub,
        icon: Car,
        bg: '#2D1D16',
        iconBg: 'rgba(250,60,0,0.28)',
        iconColor: '#FB923C',
        image:
          'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=500&q=75',
        filters: { condition: 'import_europe' } as VehicleSearchFilters,
      },
      {
        key: 'moto',
        title: t.home.motosCat,
        subtitle: t.home.catMotosSub,
        icon: Bike,
        bg: '#272038',
        iconBg: 'rgba(167,139,250,0.25)',
        iconColor: '#C4B5FD',
        image:
          'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=500&q=75',
        filters: { vehicle_type: 'moto' } as VehicleSearchFilters,
      },
      {
        key: 'pickup',
        title: t.home.pickupsCat,
        subtitle: t.home.catPickupsSub,
        icon: Truck,
        bg: '#2D251C',
        iconBg: 'rgba(245,158,11,0.25)',
        iconColor: '#FBBF24',
        image:
          'https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=500&q=75',
        filters: { vehicle_type: 'pickup' } as VehicleSearchFilters,
      },
      {
        key: 'verified',
        title: t.home.verifiedSellers,
        subtitle: t.home.catVerifiedSub,
        icon: ShieldCheck,
        bg: '#2A2142',
        iconBg: 'rgba(139,92,246,0.28)',
        iconColor: '#C4B5FD',
        image:
          'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=500&q=75',
        filters: { verified: '1' } as VehicleSearchFilters,
      },
    ],
    [t],
  );
  */

  const popularCategories = useMemo(
    () => [
      {
        key: 'family',
        title: t.home.popFamily,
        accent: '#23325C',
        image:
          'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=600&q=75',
        pills:
          lang === 'fr'
            ? ['SUV / 4x4', 'Dès 2014', '5+ places', '≤ 150 000 km']
            : ['SUV / 4x4', 'From 2014', '5+ seats', '≤ 150,000 km'],
        filters: { body_type: 'suv', year_min: '2014' } as VehicleSearchFilters,
      },
      {
        key: 'first',
        title: t.home.popFirstCar,
        accent: '#1F3A30',
        image:
          'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=75',
        pills:
          lang === 'fr'
            ? ['≤ 4,5M FCFA', '≤ 160 000 km', 'Essence']
            : ['≤ 4.5M FCFA', '≤ 160,000 km', 'Petrol'],
        filters: { price_max: '4500000', mileage_max: '160000' } as VehicleSearchFilters,
      },
      {
        key: 'premium',
        title: t.home.popPremium,
        accent: '#2A2142',
        image:
          'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=75',
        pills:
          lang === 'fr'
            ? ['Dès 2018', '≥ 15M FCFA', 'Automatique']
            : ['From 2018', '≥ 15M FCFA', 'Automatic'],
        filters: {
          year_min: '2018',
          price_min: '15000000',
          transmission: 'automatique',
        } as VehicleSearchFilters,
      },
      {
        key: 'pickup',
        title: t.home.popPickup,
        accent: '#3B231A',
        image:
          'https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=600&q=75',
        pills:
          lang === 'fr'
            ? ['4x4 / Pick-up', 'Diesel', 'Tout terrain']
            : ['4x4 / Pick-up', 'Diesel', 'All-terrain'],
        filters: { vehicle_type: 'pickup' } as VehicleSearchFilters,
      },
      {
        key: 'city',
        title: t.home.popCity,
        accent: '#1F3044',
        image:
          'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=600&q=75',
        pills:
          lang === 'fr'
            ? ['Citadine', '≤ 6M FCFA', 'Économique']
            : ['City car', '≤ 6M FCFA', 'Fuel saver'],
        filters: { body_type: 'citadine', price_max: '6000000' } as VehicleSearchFilters,
      },
      {
        key: 'heavy_machinery',
        title: lang === 'fr' ? 'Engins lourds' : 'Heavy machinery',
        accent: '#1D2B53',
        image:
          'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=600&q=75',
        pills:
          lang === 'fr'
            ? ['Pelles', 'Bulldozers', 'Grues & chantier']
            : ['Excavators', 'Bulldozers', 'Cranes'],
        filters: { vehicle_type: 'heavy_machinery' } as VehicleSearchFilters,
      },
    ],
    [t, lang],
  );

  const vehicleTypeCards = useMemo(() => {
    const source = meta?.body_types?.length ? meta.body_types : FALLBACK_BODY_TYPES;
    return source.map((bt) => {
      const label = lang === 'fr' ? bt.label_fr : bt.label_en;
      const count = 'count' in bt && typeof bt.count === 'number' ? bt.count : undefined;
      return {
        value: bt.value,
        label,
        count,
      };
    });
  }, [meta?.body_types, lang]);

  const pickerConfig = useMemo(() => {
    switch (pickerKind) {
      case 'brand':
        return {
          title: t.home.brand,
          selectedValue: brandId,
          clearLabel: t.common.all,
          searchable: true,
          options: (meta?.brands ?? []).map((b): SelectOption => ({
            value: String(b.id),
            label: b.name,
            subtitle: b.vehicles_count !== undefined ? `${b.vehicles_count}` : undefined,
          })),
          onSelect: (val: string) => {
            setBrandId(val);
            setModelId('');
          },
        };
      case 'model':
        return {
          title: t.home.model,
          selectedValue: modelId,
          clearLabel: t.common.allModels,
          searchable: true,
          options: availableModels.map((m): SelectOption => ({
            value: String(m.id),
            label: m.name,
          })),
          onSelect: (val: string) => setModelId(val),
        };
      case 'price':
        return {
          title: t.home.maxPrice,
          selectedValue: priceMax,
          clearLabel: t.common.allPrices,
          searchable: false,
          options: priceOptions as SelectOption[],
          onSelect: (val: string) => setPriceMax(val),
        };
      case 'city':
        return {
          title: t.home.city,
          selectedValue: city,
          clearLabel: t.common.allCameroon,
          searchable: true,
          options: (meta?.cities ?? []).map((c): SelectOption => ({
            value: c.name,
            label: c.name,
            subtitle: `${c.count}`,
          })),
          onSelect: (val: string) => setCity(val),
        };
      default:
        return null;
    }
  }, [pickerKind, t, brandId, modelId, priceMax, city, meta, availableModels, priceOptions]);

  const filteredPickerOptions = useMemo(() => {
    if (!pickerConfig) return [];
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return pickerConfig.options;
    return pickerConfig.options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subtitle && opt.subtitle.toLowerCase().includes(q)),
    );
  }, [pickerConfig, pickerQuery]);

  const closePicker = () => {
    setPickerKind(null);
    setPickerQuery('');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Fixed Top Navigation Bar (inspired by mobile.de) */}
      <View style={[styles.topBar, isScrolled && styles.topBarScrolled]}>
        <View style={styles.logoRow}>
          <View style={styles.logoMark}>
            <Text style={styles.logoMarkText}>M</Text>
          </View>
          <Text style={styles.logoTitle}>
            MboaAuto<Text style={{ color: colors.orange }}>.cm</Text>
          </Text>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => (user ? navigation.navigate('Inquiries') : openAuth())}
          >
            <Mail size={20} color={colors.heading} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => (user ? navigation.navigate('Notifications') : openAuth())}
          >
            <Bell size={20} color={colors.heading} />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.navigate('Account')}
          >
            <UserIcon size={20} color={colors.heading} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        stickyHeaderIndices={[1]}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        onScroll={handleFeedScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.orange}
          />
        }
      >
        {/* Child 0: Scrolling Ad Carousel */}
        <AdCarousel />

        {/* Child 1: Sticky mobile.de-style Search Bar */}
        <View style={styles.stickySearchWrap}>
          <View style={styles.stickySearchBar}>
            <TouchableOpacity
              style={styles.stickySearchMain}
              activeOpacity={0.85}
              onPress={() =>
                navigation.navigate('SearchTab', {
                  initialFilters: {},
                  focusSearch: true,
                  focusNonce: Date.now(),
                })
              }
            >
              <View style={styles.searchIconWrap}>
                <Search size={19} color={colors.heading} />
                <View style={styles.searchSparkleDot}>
                  <Sparkles size={9} color={colors.orange} />
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.stickySearchTitle} numberOfLines={1}>
                  {searchBarSummary.title}
                </Text>
                <Text style={styles.stickySearchMeta} numberOfLines={1}>
                  {searchBarSummary.meta}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.stickyFilterBtn}
              onPress={() =>
                navigation.navigate('DetailedSearch', {
                  initialFilters: buildCurrentFilters(),
                })
              }
            >
              <SlidersHorizontal size={17} color={colors.orange} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Child 2: Feed Content */}
        <View>
          {/* Top DEALS for you — always visible even while loading or offline */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.dealsTitleRow}>
                <Text style={styles.sectionTitle}>{t.home.topDealsPrefix}</Text>
                <View style={styles.dealsBadge}>
                  <View style={styles.dealsDot} />
                  <Text style={styles.dealsBadgeText}>{t.home.topDealsBadge}</Text>
                </View>
                <Text style={styles.sectionTitle}>{t.home.topDealsSuffix}</Text>
              </View>

              <TouchableOpacity
                style={styles.seeAllRow}
                onPress={() =>
                  openCategorySearch(
                    featuredVehicles.length > 0 ? { featured: '1' } : {},
                    t.home.featuredTitle,
                  )
                }
              >
                <Text style={styles.seeAll}>{t.common.seeAll}</Text>
                <ArrowRight size={15} color={colors.purple} />
              </TouchableOpacity>
            </View>

            {loading ? (
              <ActivityIndicator color={colors.orange} style={{ marginVertical: 20 }} />
            ) : dealsList.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>{t.home.emptyHint}</Text>
                {loadError ? (
                  <Text style={styles.emptyErrorDetail}>{loadError}</Text>
                ) : null}
                <TouchableOpacity style={styles.retryBtn} onPress={onRefresh}>
                  <Text style={styles.retryBtnText}>{t.common.retry}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={dealsList}
                keyExtractor={(item) => `deal-${item.id}`}
                contentContainerStyle={{ paddingHorizontal: 14 }}
                snapToInterval={274}
                decelerationRate="fast"
                renderItem={({ item }) => (
                  <VehicleCard
                    vehicle={item}
                    compact
                    onPress={() => navigation.navigate('VehicleDetail', { vehicleId: item.id })}
                    onAuthRequired={openAuth}
                  />
                )}
              />
            )}
          </View>

          {/* Mboa Guide Promo Card (inspired by mobee Beta) */}
          <View style={styles.adviceBanner}>
            <View style={styles.adviceHeader}>
              <Sparkles size={18} color={colors.purple} />
              <Text style={styles.adviceTitle}>{t.home.adviceCardTitle}</Text>
              <View style={styles.adviceBadge}>
                <Text style={styles.adviceBadgeText}>{t.home.adviceCardBadge}</Text>
              </View>
            </View>
            <Text style={styles.adviceSub}>{t.home.adviceCardSub}</Text>
            <TouchableOpacity
              style={styles.adviceBtn}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Advice')}
            >
              <Text style={styles.adviceBtnText}>{t.home.adviceCardCta}</Text>
              <ArrowRight size={16} color={colors.white} />
            </TouchableOpacity>
          </View>

          {/* Featured Categories — commented out for now per user request
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t.home.featuredCategories}</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {featuredCategories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <TouchableOpacity
                    key={cat.key}
                    style={styles.featuredCatCard}
                    activeOpacity={0.86}
                    onPress={() => openCategorySearch(cat.filters, cat.title)}
                  >
                    <View style={[styles.featuredCatVisual, { backgroundColor: cat.bg }]}>
                      <SafeImage
                        uri={cat.image}
                        style={styles.featuredCatImage}
                        resizeMode="cover"
                      />
                    </View>
                    <View style={styles.featuredCatBody}>
                      <View style={[styles.featuredCatIconBox, { backgroundColor: cat.iconBg }]}>
                        <Icon size={18} color={cat.iconColor} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.featuredCatTitle} numberOfLines={1}>
                          {cat.title}
                        </Text>
                        <Text style={styles.featuredCatSub} numberOfLines={1}>
                          {cat.subtitle}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
          */}

          {/* Popular Categories */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t.home.popularCategories}</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {popularCategories.map((cat) => (
                <TouchableOpacity
                  key={cat.key}
                  style={styles.popularCatCard}
                  activeOpacity={0.88}
                  onPress={() => openCategorySearch(cat.filters, cat.title)}
                >
                  <View style={[styles.popularCatVisual, { backgroundColor: cat.accent }]}>
                    <SafeImage
                      uri={cat.image}
                      style={styles.popularCatImage}
                      resizeMode="cover"
                    />
                    <View style={styles.popularCatOverlay} />
                  </View>
                  <View style={styles.popularCatBody}>
                    <Text style={styles.popularCatTitle}>{cat.title}</Text>
                    <View style={styles.popularPills}>
                      {cat.pills.map((pill) => (
                        <View key={pill} style={styles.popularPill}>
                          <Text style={styles.popularPillText}>{pill}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Vehicle Types Horizontal Carousel (inspired by mobile.de) */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t.home.vehicleTypesTitle}</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {vehicleTypeCards.map((item) => {
                const countLabel =
                  item.count !== undefined
                    ? (item.count === 1 ? t.home.offersSingular : t.home.offersPlural).replace(
                        '{count}',
                        String(item.count),
                      )
                    : undefined;
                const profileImage =
                  VEHICLE_TYPE_IMAGES[item.value] ?? VEHICLE_TYPE_IMAGES.berline;
                return (
                  <TouchableOpacity
                    key={item.value}
                    style={styles.vehicleTypeCard}
                    activeOpacity={0.85}
                    onPress={() =>
                      openCategorySearch(
                        item.value === 'moto'
                          ? { vehicle_type: 'moto' }
                          : item.value === 'moto_electrique'
                            ? { vehicle_type: 'moto', fuel_type: 'electrique' }
                            : { body_type: item.value },
                        item.label,
                      )
                    }
                  >
                    <View style={styles.vehicleTypeVisual}>
                      <Image
                        source={profileImage}
                        style={styles.vehicleTypeImage}
                        resizeMode="contain"
                      />
                    </View>
                    <Text style={styles.vehicleTypeLabel} numberOfLines={1}>
                      {item.label}
                    </Text>
                    {countLabel !== undefined && (
                      <Text style={styles.vehicleTypeCount} numberOfLines={1}>
                        {countLabel}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Marques populaires + lien Toutes les marques (A-Z) */}
          {!!meta?.brands?.length && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  {lang === 'fr' ? 'Marques populaires' : 'Popular brands'}
                </Text>
                <TouchableOpacity
                  style={styles.sectionLinkBtn}
                  onPress={() => navigation.navigate('Brands')}
                >
                  <Text style={styles.sectionLinkText}>
                    {lang === 'fr' ? 'Toutes (A-Z)' : 'All (A-Z)'}
                  </Text>
                  <ArrowRight size={14} color={colors.orange} />
                </TouchableOpacity>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalList}
              >
                {meta.brands
                  .filter((b) => b.is_popular)
                  .slice(0, 12)
                  .map((b) => (
                    <TouchableOpacity
                      key={b.id}
                      style={styles.brandChipCard}
                      activeOpacity={0.82}
                      onPress={() =>
                        navigation.navigate('BrandOffers', {
                          brandId: b.id,
                          brandName: b.name,
                          brandSlug: b.slug,
                          logoUrl: b.logo_url,
                        })
                      }
                    >
                      <BrandLogo name={b.name} size={34} />
                      <Text style={styles.brandChipName} numberOfLines={1}>
                        {b.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
              </ScrollView>
            </View>
          )}

          {/* Garages populaires */}
          {popularGarages.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  {lang === 'fr' ? 'Garages populaires' : 'Popular garages'}
                </Text>
                <TouchableOpacity
                  style={styles.sectionLinkBtn}
                  onPress={() => navigation.navigate('Garages')}
                >
                  <Text style={styles.sectionLinkText}>
                    {lang === 'fr' ? 'Voir tout' : 'See all'}
                  </Text>
                  <ArrowRight size={14} color={colors.orange} />
                </TouchableOpacity>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalList}
              >
                {popularGarages.slice(0, 6).map((g) => (
                  <TouchableOpacity
                    key={g.id}
                    style={styles.homeGarageCard}
                    activeOpacity={0.85}
                    onPress={() =>
                      navigation.navigate('GarageDetail', {
                        garageId: g.id,
                        initialGarage: g,
                      })
                    }
                  >
                    {g.photo_path || g.garage_photo_path ? (
                      <SafeImage
                        uri={resolveMediaUrl(g.photo_path || g.garage_photo_path)}
                        style={styles.homeGarageImg}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={[styles.homeGarageImg, styles.homeGarageImgFallback]}>
                        <Wrench size={24} color={colors.orange} />
                      </View>
                    )}
                    <View style={styles.homeGarageBody}>
                      <View style={styles.homeGarageTitleRow}>
                        <Text style={styles.homeGarageTitle} numberOfLines={1}>
                          {g.company_name || g.name}
                        </Text>
                        {g.is_verified && <ShieldCheck size={13} color={colors.emerald} />}
                      </View>
                      <View style={styles.homeGarageLocRow}>
                        <MapPin size={11} color={colors.orange} />
                        <Text style={styles.homeGarageLoc} numberOfLines={1}>
                          {g.city}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Bloc Pro : Vous avez un garage ? */}
          <View style={styles.garageProCard}>
            <View style={styles.garageProHeader}>
              <View style={styles.garageProIconBox}>
                <Wrench size={20} color={colors.orange} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.garageProTitle}>
                  {lang === 'fr'
                    ? 'Vous avez un garage ? Faites-vous enregistrer'
                    : 'Own a garage? Register with us'}
                </Text>
                <Text style={styles.garageProSub}>
                  {lang === 'fr'
                    ? 'Recevez des demandes de devis et de rendez-vous partout au Cameroun.'
                    : 'Receive quote and appointment requests across Cameroon.'}
                </Text>
              </View>
            </View>
            <View style={styles.garageProSteps}>
              <Text style={styles.garageProStepText}>1. Création de compte</Text>
              <Text style={styles.garageProStepText}>2. Enregistrer son garage</Text>
              <Text style={styles.garageProStepText}>3. Création de devis</Text>
            </View>
            <TouchableOpacity
              style={styles.garageProBtn}
              onPress={() => navigation.navigate(user ? 'MyGarages' : 'Login')}
            >
              <Text style={styles.garageProBtnText}>
                {lang === 'fr' ? 'Enregistrer mon garage' : 'Register my garage'}
              </Text>
              <ArrowRight size={15} color={colors.white} />
            </TouchableOpacity>
          </View>

          {/* Infinite Feed: Auto (Sale / Rent) */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {lang === 'fr' ? 'Annonces récentes' : 'Recent listings'}
              </Text>
              <TouchableOpacity
                style={styles.seeAllRow}
                onPress={() =>
                  navigation.navigate('SearchResults', {
                    filters:
                      feedFilter === 'sale' || feedFilter === 'rent'
                        ? { listing_type: feedFilter }
                        : {},
                  })
                }
              >
                <Text style={styles.seeAll}>{t.common.seeAll}</Text>
                <ArrowRight size={15} color={colors.purple} />
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.horizontalList, { marginBottom: 10 }]}
            >
              {(
                [
                  { key: 'all' as const, label: lang === 'fr' ? 'Tous' : 'All' },
                  { key: 'sale' as const, label: lang === 'fr' ? 'À vendre' : 'For sale' },
                  { key: 'rent' as const, label: lang === 'fr' ? 'À louer' : 'For rent' },
                ]
              ).map((pill) => {
                const active = feedFilter === pill.key;
                return (
                  <TouchableOpacity
                    key={pill.key}
                    style={[styles.typeTab, active && styles.typeTabActive]}
                    onPress={() => handleSelectFeedFilter(pill.key)}
                  >
                    <Text style={[styles.typeTabText, active && styles.typeTabTextActive]}>
                      {pill.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {loading || feedLoading ? (
              <ActivityIndicator color={colors.orange} style={{ marginVertical: 24 }} />
            ) : (
              (() => {
                const filteredVehicles =
                  feedFilter === 'sale' || feedFilter === 'rent'
                    ? recentVehicles.filter((v) => (v.listing_type || 'sale') === feedFilter)
                    : recentVehicles;
                if (filteredVehicles.length === 0) {
                  return (
                    <View style={styles.emptyBox}>
                      <Text style={styles.emptyText}>{t.home.emptyHint}</Text>
                      {loadError ? (
                        <Text style={styles.emptyErrorDetail}>{loadError}</Text>
                      ) : null}
                      <TouchableOpacity style={styles.retryBtn} onPress={onRefresh}>
                        <Text style={styles.retryBtnText}>{t.common.retry}</Text>
                      </TouchableOpacity>
                    </View>
                  );
                }
                return (
                  <View style={{ paddingHorizontal: 14 }}>
                    {filteredVehicles.map((v) => (
                      <VehicleCard
                        key={v.id}
                        vehicle={v}
                        onPress={() => navigation.navigate('VehicleDetail', { vehicleId: v.id })}
                        onAuthRequired={openAuth}
                      />
                    ))}
                  </View>
                );
              })()
            )}

            {loadingMore && (
              <ActivityIndicator color={colors.orange} style={{ marginVertical: 14 }} />
            )}
            {!loadingMore && feedHasMore && !loading && (
              <TouchableOpacity
                style={[styles.retryBtn, { alignSelf: 'center', marginTop: 10 }]}
                onPress={loadMoreFeed}
              >
                <Text style={styles.retryBtnText}>
                  {lang === 'fr' ? 'Charger plus d’annonces' : 'Load more listings'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Floating Assistant / Mboa Guide Pill (collapses on scroll like mobile.de) */}
      <TouchableOpacity
        style={[styles.floatingGuideBtn, isScrolled && styles.floatingGuideBtnCollapsed]}
        activeOpacity={0.88}
        onPress={() => navigation.navigate('Advice')}
      >
        <Sparkles size={18} color={colors.white} />
        {!isScrolled && (
          <Text style={styles.floatingGuideText}>{t.home.assistantBtn}</Text>
        )}
      </TouchableOpacity>

      {/* Quick Search Modal (mobile.de search experience + inline picker) */}
      <Modal
        visible={quickSearchOpen}
        animationType="slide"
        onRequestClose={() => {
          if (pickerKind) closePicker();
          else setQuickSearchOpen(false);
        }}
      >
        <SafeAreaView style={styles.modalSafe} edges={['top', 'bottom']}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {pickerKind && pickerConfig ? (
              <>
                <View style={styles.modalHeader}>
                  <TouchableOpacity onPress={closePicker} style={styles.modalBackBtn} hitSlop={8}>
                    <ArrowLeft size={20} color={colors.heading} />
                  </TouchableOpacity>
                  <Text style={styles.modalTitle}>{pickerConfig.title}</Text>
                  <View style={{ width: 34 }} />
                </View>

                {pickerConfig.searchable && (
                  <View style={styles.pickerSearchBox}>
                    <Search size={16} color={colors.muted} />
                    <TextInput
                      value={pickerQuery}
                      onChangeText={setPickerQuery}
                      placeholder={t.home.searchPlaceholder}
                      placeholderTextColor={colors.muted}
                      style={styles.pickerSearchInput}
                      autoCorrect={false}
                    />
                    {pickerQuery.length > 0 && (
                      <TouchableOpacity onPress={() => setPickerQuery('')}>
                        <X size={16} color={colors.muted} />
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                <FlatList
                  data={filteredPickerOptions}
                  keyExtractor={(item) => item.value}
                  keyboardShouldPersistTaps="handled"
                  ListHeaderComponent={
                    <TouchableOpacity
                      style={[
                        styles.pickerRow,
                        !pickerConfig.selectedValue && styles.pickerRowSelected,
                      ]}
                      onPress={() => {
                        pickerConfig.onSelect('');
                        closePicker();
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerRowLabel,
                          !pickerConfig.selectedValue && styles.pickerRowLabelSelected,
                        ]}
                      >
                        {pickerConfig.clearLabel}
                      </Text>
                      {!pickerConfig.selectedValue && <Check size={18} color={colors.orange} />}
                    </TouchableOpacity>
                  }
                  renderItem={({ item }) => {
                    const isSelected = item.value === pickerConfig.selectedValue;
                    return (
                      <TouchableOpacity
                        style={[styles.pickerRow, isSelected && styles.pickerRowSelected]}
                        onPress={() => {
                          pickerConfig.onSelect(item.value);
                          closePicker();
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.pickerRowLabel,
                              isSelected && styles.pickerRowLabelSelected,
                            ]}
                          >
                            {item.label}
                          </Text>
                          {!!item.subtitle && (
                            <Text style={styles.pickerRowSub}>{item.subtitle}</Text>
                          )}
                        </View>
                        {isSelected && <Check size={18} color={colors.orange} />}
                      </TouchableOpacity>
                    );
                  }}
                />
              </>
            ) : (
              <>
                <View style={styles.modalHeader}>
                  <TouchableOpacity
                    onPress={() => setQuickSearchOpen(false)}
                    style={styles.modalBackBtn}
                    hitSlop={8}
                  >
                    <X size={20} color={colors.heading} />
                  </TouchableOpacity>
                  <Text style={styles.modalTitle}>{t.home.quickSearchTitle}</Text>
                  <TouchableOpacity onPress={handleResetQuickSearch} hitSlop={8}>
                    <Text style={styles.resetText}>{t.home.reset}</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView
                  contentContainerStyle={styles.modalBody}
                  keyboardShouldPersistTaps="handled"
                >
                  {/* Keyword Input */}
                  <View style={styles.keywordBox}>
                    <Search size={18} color={colors.muted} />
                    <TextInput
                      value={keyword}
                      onChangeText={setKeyword}
                      placeholder={t.home.searchKeywordPh}
                      placeholderTextColor={colors.muted}
                      style={styles.keywordInput}
                      returnKeyType="search"
                      onSubmitEditing={handleSearch}
                    />
                    {keyword.length > 0 && (
                      <TouchableOpacity onPress={() => setKeyword('')}>
                        <X size={16} color={colors.muted} />
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Listing Type (All / Sale / Rent) */}
                  <View style={styles.row2}>
                    {(
                      [
                        { key: '', label: lang === 'fr' ? 'Tous' : 'All' },
                        { key: 'sale', label: lang === 'fr' ? 'À vendre' : 'For sale' },
                        { key: 'rent', label: lang === 'fr' ? 'À louer' : 'For rent' },
                      ] as const
                    ).map((opt) => {
                      const active = listingType === opt.key;
                      return (
                        <TouchableOpacity
                          key={opt.key || 'all'}
                          style={[
                            styles.typeTab,
                            { flex: 1, justifyContent: 'center' },
                            active && styles.typeTabActive,
                          ]}
                          onPress={() => setListingType(opt.key)}
                        >
                          <Text
                            style={[styles.typeTabText, active && styles.typeTabTextActive]}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Vehicle Types */}
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.typeTabs}
                  >
                    {VEHICLE_TABS.map((tab) => {
                      const Icon = tab.icon;
                      const active = vehicleType === tab.key;
                      return (
                        <TouchableOpacity
                          key={tab.key}
                          style={[styles.typeTab, active && styles.typeTabActive]}
                          onPress={() => {
                            setVehicleType(tab.key);
                            setModelId('');
                          }}
                        >
                          <Icon size={16} color={active ? colors.white : colors.muted} />
                          <Text style={[styles.typeTabText, active && styles.typeTabTextActive]}>
                            {tab.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>

                  {/* 2x2 Filter Selectors */}
                  <View style={styles.row2}>
                    <TouchableOpacity
                      style={[styles.selectBox, { flex: 1 }]}
                      onPress={() => setPickerKind('brand')}
                    >
                      <Text style={styles.selectLabel}>{t.home.brand}</Text>
                      <View style={styles.selectValRow}>
                        <Text style={styles.selectVal} numberOfLines={1}>
                          {selectedBrand?.name || t.common.all}
                        </Text>
                        <ChevronDown size={16} color={colors.muted} />
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.selectBox, { flex: 1 }, !brandId && { opacity: 0.55 }]}
                      disabled={!brandId}
                      onPress={() => setPickerKind('model')}
                    >
                      <Text style={styles.selectLabel}>{t.home.model}</Text>
                      <View style={styles.selectValRow}>
                        <Text style={styles.selectVal} numberOfLines={1}>
                          {selectedModel?.name || t.common.allModels}
                        </Text>
                        <ChevronDown size={16} color={colors.muted} />
                      </View>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.row2}>
                    <TouchableOpacity
                      style={[styles.selectBox, { flex: 1 }]}
                      onPress={() => setPickerKind('price')}
                    >
                      <Text style={styles.selectLabel}>{t.home.maxPrice}</Text>
                      <View style={styles.selectValRow}>
                        <Text style={styles.selectVal} numberOfLines={1}>
                          {priceOptions.find((p) => p.value === priceMax)?.label ||
                            t.common.allPrices}
                        </Text>
                        <ChevronDown size={16} color={colors.muted} />
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.selectBox, { flex: 1 }]}
                      onPress={() => setPickerKind('city')}
                    >
                      <Text style={styles.selectLabel}>{t.home.city}</Text>
                      <View style={styles.selectValRow}>
                        <Text style={styles.selectVal} numberOfLines={1}>
                          {city || t.common.allCameroon}
                        </Text>
                        <ChevronDown size={16} color={colors.muted} />
                      </View>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={styles.searchBtn}
                    onPress={handleSearch}
                    activeOpacity={0.85}
                  >
                    <Search size={18} color={colors.white} />
                    <Text style={styles.searchBtnText}>
                      {(quickSearchCount ?? meta?.total_active) !== undefined
                        ? t.home.showCountOffers.replace(
                            '{count}',
                            String(quickSearchCount ?? meta?.total_active),
                          )
                        : t.home.showOffers}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.detailedLink}
                    onPress={() => {
                      const filters = buildCurrentFilters();
                      setQuickSearchOpen(false);
                      navigation.navigate('DetailedSearch', { initialFilters: filters });
                    }}
                  >
                    <SlidersHorizontal size={15} color={colors.orange} />
                    <Text style={styles.detailedLinkText}>{t.home.detailedSearch}</Text>
                  </TouchableOpacity>
                </ScrollView>
              </>
            )}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemePalette) => ({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    paddingBottom: 78,
  },
  topBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 8,
    backgroundColor: colors.bg,
  },
  topBarScrolled: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  logoRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  logoMark: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: colors.orange,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  logoMarkText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '900' as const,
  },
  logoTitle: {
    fontSize: 20,
    fontWeight: '800' as const,
    color: colors.heading,
    letterSpacing: -0.3,
  },
  topActions: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    position: 'relative' as const,
  },
  badge: {
    position: 'absolute' as const,
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.orange,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 3,
  },
  badgeText: {
    color: colors.white,
    fontSize: 9,
    fontWeight: '800' as const,
  },
  heroCard: {
    marginHorizontal: 14,
    marginTop: 2,
    marginBottom: 4,
    height: 188,
    borderRadius: 18,
    backgroundColor: '#1B2234',
    overflow: 'hidden' as const,
    justifyContent: 'flex-end' as const,
  },
  heroImage: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  heroScrim: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.44)',
  },
  heroGlow: {
    position: 'absolute' as const,
    top: -40,
    right: -30,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(250, 60, 0, 0.24)',
  },
  heroContent: {
    padding: 16,
    gap: 4,
  },
  heroPill: {
    alignSelf: 'flex-start' as const,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 2,
  },
  heroPillText: {
    color: '#F3F4F6',
    fontSize: 10,
    fontWeight: '700' as const,
    letterSpacing: 0.3,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900' as const,
    letterSpacing: -0.6,
  },
  heroSubtitle: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500' as const,
  },
  stickySearchWrap: {
    backgroundColor: colors.bg,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  stickySearchBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 8,
    gap: 8,
  },
  stickySearchMain: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  searchIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.inputBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    position: 'relative' as const,
  },
  searchSparkleDot: {
    position: 'absolute' as const,
    top: 3,
    right: 3,
  },
  stickySearchTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: colors.heading,
  },
  stickySearchMeta: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 1,
  },
  stickyFilterBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.orangeSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  section: {
    marginTop: 16,
  },
  sectionHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  dealsTitleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800' as const,
    color: colors.heading,
  },
  dealsBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    backgroundColor: '#FB8C6F',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  dealsDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#121316',
  },
  dealsBadgeText: {
    color: '#121316',
    fontSize: 12,
    fontWeight: '900' as const,
    letterSpacing: 0.4,
  },
  seeAllRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: colors.purple,
  },
  adviceBanner: {
    marginHorizontal: 14,
    marginTop: 18,
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.purpleSoft,
    borderWidth: 1,
    borderColor: colors.purple,
    gap: 8,
  },
  adviceHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  adviceTitle: {
    fontSize: 19,
    fontWeight: '900' as const,
    color: colors.heading,
  },
  adviceBadge: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  adviceBadgeText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: colors.textSecondary,
  },
  adviceSub: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  adviceBtn: {
    marginTop: 4,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.purple,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  adviceBtnText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700' as const,
  },
  horizontalList: {
    paddingHorizontal: 14,
    gap: 10,
  },
  featuredCatCard: {
    width: 196,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden' as const,
  },
  featuredCatVisual: {
    height: 88,
    overflow: 'hidden' as const,
  },
  featuredCatImage: {
    width: '100%' as const,
    height: '100%' as const,
  },
  featuredCatBody: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    padding: 12,
  },
  featuredCatIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  featuredCatTitle: {
    color: colors.heading,
    fontSize: 13,
    fontWeight: '800' as const,
  },
  featuredCatSub: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '500' as const,
  },
  popularCatCard: {
    width: 244,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden' as const,
  },
  popularCatVisual: {
    height: 132,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    overflow: 'hidden' as const,
    position: 'relative' as const,
  },
  popularCatImage: {
    width: '100%' as const,
    height: '100%' as const,
  },
  popularCatOverlay: {
    position: 'absolute' as const,
    left: 0,
    right: 0,
    bottom: 0,
    height: 44,
    backgroundColor: 'rgba(15, 23, 42, 0.34)',
  },
  popularCatBody: {
    padding: 13,
    gap: 9,
  },
  popularCatTitle: {
    fontSize: 16,
    fontWeight: '800' as const,
    color: colors.heading,
  },
  popularPills: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 6,
  },
  popularPill: {
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  popularPillText: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  vehicleTypeCard: {
    width: 164,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 10,
    gap: 4,
  },
  vehicleTypeVisual: {
    height: 76,
    borderRadius: 12,
    backgroundColor: colors.inputBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    overflow: 'hidden' as const,
    paddingHorizontal: 6,
    marginBottom: 4,
  },
  vehicleTypeImage: {
    width: '100%' as const,
    height: 68,
  },
  vehicleTypeLabel: {
    fontSize: 14,
    fontWeight: '800' as const,
    color: colors.heading,
  },
  vehicleTypeCount: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.muted,
  },
  floatingGuideBtn: {
    position: 'absolute' as const,
    right: 16,
    bottom: 14,
    height: 44,
    paddingHorizontal: 15,
    borderRadius: 14,
    backgroundColor: colors.purple,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 7,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  floatingGuideBtnCollapsed: {
    width: 44,
    paddingHorizontal: 0,
  },
  floatingGuideText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800' as const,
  },
  emptyBox: {
    marginHorizontal: 14,
    padding: 20,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center' as const,
    gap: 12,
  },
  emptyText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center' as const,
  },
  emptyErrorDetail: {
    color: colors.orange,
    fontSize: 11,
    textAlign: 'center' as const,
  },
  retryBtn: {
    backgroundColor: colors.orange,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 10,
  },
  retryBtnText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700' as const,
  },
  modalSafe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  modalHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800' as const,
    color: colors.heading,
  },
  resetText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: colors.orange,
  },
  modalBody: {
    padding: 14,
    gap: 12,
  },
  keywordBox: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
  },
  keywordInput: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    paddingVertical: 0,
  },
  typeTabs: {
    flexDirection: 'row' as const,
    gap: 8,
    paddingVertical: 2,
  },
  typeTab: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeTabActive: {
    backgroundColor: colors.orange,
    borderColor: colors.orange,
  },
  typeTabText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.muted,
  },
  typeTabTextActive: {
    color: colors.white,
    fontWeight: '700' as const,
  },
  row2: {
    flexDirection: 'row' as const,
    gap: 10,
  },
  selectBox: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  selectLabel: {
    fontSize: 11,
    color: colors.muted,
    marginBottom: 4,
  },
  selectValRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 4,
  },
  selectVal: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.heading,
  },
  searchBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.orange,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    marginTop: 4,
  },
  searchBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800' as const,
  },
  detailedLink: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    paddingVertical: 8,
  },
  detailedLinkText: {
    color: colors.orange,
    fontSize: 13,
    fontWeight: '700' as const,
  },
  pickerSearchBox: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    margin: 12,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 10,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerSearchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    paddingVertical: 0,
  },
  pickerRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerRowSelected: {
    backgroundColor: colors.orangeSoft,
  },
  pickerRowLabel: {
    fontSize: 15,
    color: colors.text,
  },
  pickerRowLabelSelected: {
    color: colors.orange,
    fontWeight: '600' as const,
  },
  pickerRowSub: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  sectionLinkBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
  },
  sectionLinkText: {
    color: colors.orange,
    fontSize: 13,
    fontWeight: '700' as const,
  },
  brandChipCard: {
    width: 92,
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center' as const,
    gap: 8,
  },
  brandChipName: {
    color: colors.heading,
    fontSize: 12,
    fontWeight: '700' as const,
    textAlign: 'center' as const,
  },
  homeGarageCard: {
    width: 210,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden' as const,
  },
  homeGarageImg: {
    width: '100%' as const,
    height: 108,
    backgroundColor: colors.inputBg,
  },
  homeGarageImgFallback: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  homeGarageBody: {
    padding: 10,
    gap: 4,
  },
  homeGarageTitleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 6,
  },
  homeGarageTitle: {
    flex: 1,
    color: colors.heading,
    fontSize: 13,
    fontWeight: '800' as const,
  },
  homeGarageLocRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
  },
  homeGarageLoc: {
    color: colors.muted,
    fontSize: 11,
  },
  garageProCard: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 8,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.orange,
    padding: 16,
    gap: 12,
  },
  garageProHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  garageProIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.orangeSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  garageProTitle: {
    color: colors.heading,
    fontSize: 15,
    fontWeight: '800' as const,
  },
  garageProSub: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  garageProSteps: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  garageProStepText: {
    backgroundColor: colors.inputBg,
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700' as const,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  garageProBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    backgroundColor: colors.orange,
    borderRadius: 10,
    height: 42,
  },
  garageProBtnText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800' as const,
  },
});
