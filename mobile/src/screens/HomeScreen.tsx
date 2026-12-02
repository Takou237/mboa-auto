import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Bell,
  Car,
  ChevronDown,
  Search,
  SlidersHorizontal,
  Sparkles,
  Truck,
  Bike,
  Zap,
} from 'lucide-react-native';
import { SelectModal } from '../components/SelectModal';
import { VehicleCard } from '../components/VehicleCard';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useMeta } from '../providers/MetaProvider';
import { useNotifications } from '../providers/NotificationsProvider';
import { vehicleService } from '../services/vehicleService';
import type { RootStackParamList } from '../navigation/types';
import { COLORS } from '../theme/colors';
import type { Vehicle, VehicleSearchFilters } from '../types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export function HomeScreen() {
  const navigation = useNavigation<NavProp>();
  const { lang, t } = useLanguage();
  const { meta, refreshMeta } = useMeta();
  const { unreadCount } = useNotifications();
  const { user } = useAuth();

  const VEHICLE_TABS = useMemo(
    () =>
      [
        { key: 'car', label: t.home.cars, icon: Car },
        { key: 'pickup', label: t.home.pickups, icon: Truck },
        { key: 'moto', label: t.home.motos, icon: Bike },
        { key: 'utility', label: t.home.utilities, icon: Truck },
      ] as const,
    [t],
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

  const [vehicleType, setVehicleType] = useState<'car' | 'pickup' | 'moto' | 'utility'>('car');
  const [brandId, setBrandId] = useState('');
  const [modelId, setModelId] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [city, setCity] = useState('');

  const [modalKind, setModalKind] = useState<'brand' | 'model' | 'price' | 'city' | null>(null);
  const [featuredVehicles, setFeaturedVehicles] = useState<Vehicle[]>([]);
  const [recentVehicles, setRecentVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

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
      const [featRes, recRes] = await Promise.all([
        vehicleService.search({ featured: '1' }, 1, 8),
        vehicleService.search({}, 1, 10),
      ]);
      setFeaturedVehicles(featRes.data ?? []);
      setRecentVehicles(recRes.data ?? []);
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshMeta(), loadHomeData()]);
  };

  const handleSearch = () => {
    const filters: VehicleSearchFilters = {
      vehicle_type: vehicleType,
      ...(brandId ? { brand_id: brandId } : {}),
      ...(modelId ? { car_model_id: modelId } : {}),
      ...(priceMax ? { price_max: priceMax } : {}),
      ...(city ? { city } : {}),
    };
    navigation.navigate('SearchResults', { filters });
  };

  const openAuth = () => navigation.navigate('Login');

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top Bar mobile.de style */}
      <View style={styles.topBar}>
        <View style={styles.logoRow}>
          <View style={styles.logoMark}>
            <Text style={styles.logoMarkText}>M</Text>
          </View>
          <View>
            <Text style={styles.logoTitle}>
              MboaAuto<Text style={{ color: COLORS.orange }}>.cm</Text>
            </Text>
            <Text style={styles.logoSub}>{t.home.subtitle}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.bellBtn}
          onPress={() => (user ? navigation.navigate('Notifications') : openAuth())}
        >
          <Bell size={20} color={COLORS.text} />
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.orange}
          />
        }
      >
        {/* Quick Search Box (style mobile.de) */}
        <View style={styles.searchCard}>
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
                  <Icon size={16} color={active ? COLORS.white : COLORS.muted} />
                  <Text style={[styles.typeTabText, active && styles.typeTabTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.fields}>
            <View style={styles.row2}>
              <TouchableOpacity
                style={[styles.selectBox, { flex: 1 }]}
                onPress={() => setModalKind('brand')}
              >
                <Text style={styles.selectLabel}>{t.home.brand}</Text>
                <View style={styles.selectValRow}>
                  <Text style={styles.selectVal} numberOfLines={1}>
                    {selectedBrand?.name || t.common.all}
                  </Text>
                  <ChevronDown size={16} color={COLORS.muted} />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.selectBox, { flex: 1 }, !brandId && { opacity: 0.55 }]}
                disabled={!brandId}
                onPress={() => setModalKind('model')}
              >
                <Text style={styles.selectLabel}>{t.home.model}</Text>
                <View style={styles.selectValRow}>
                  <Text style={styles.selectVal} numberOfLines={1}>
                    {selectedModel?.name || t.common.allModels}
                  </Text>
                  <ChevronDown size={16} color={COLORS.muted} />
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.row2}>
              <TouchableOpacity
                style={[styles.selectBox, { flex: 1 }]}
                onPress={() => setModalKind('price')}
              >
                <Text style={styles.selectLabel}>{t.home.maxPrice}</Text>
                <View style={styles.selectValRow}>
                  <Text style={styles.selectVal} numberOfLines={1}>
                    {priceOptions.find((p) => p.value === priceMax)?.label || t.common.allPrices}
                  </Text>
                  <ChevronDown size={16} color={COLORS.muted} />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.selectBox, { flex: 1 }]}
                onPress={() => setModalKind('city')}
              >
                <Text style={styles.selectLabel}>{t.home.city}</Text>
                <View style={styles.selectValRow}>
                  <Text style={styles.selectVal} numberOfLines={1}>
                    {city || t.common.allCameroon}
                  </Text>
                  <ChevronDown size={16} color={COLORS.muted} />
                </View>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.searchBtn} onPress={handleSearch} activeOpacity={0.85}>
              <Search size={18} color={COLORS.white} />
              <Text style={styles.searchBtnText}>
                {meta?.total_active
                  ? t.home.showCountOffers.replace('{count}', String(meta.total_active))
                  : t.home.showOffers}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.detailedLink}
              onPress={() =>
                navigation.navigate('DetailedSearch', {
                  initialFilters: {
                    vehicle_type: vehicleType,
                    brand_id: brandId || undefined,
                    car_model_id: modelId || undefined,
                    price_max: priceMax || undefined,
                    city: city || undefined,
                  },
                })
              }
            >
              <SlidersHorizontal size={15} color={COLORS.orange} />
              <Text style={styles.detailedLinkText}>{t.home.detailedSearch}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Shortcuts */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          <TouchableOpacity
            style={styles.quickChip}
            onPress={() =>
              navigation.navigate('SearchResults', {
                filters: { price_max: '5000000' },
                title: t.home.under5m,
              })
            }
          >
            <Sparkles size={14} color={COLORS.orange} />
            <Text style={styles.quickChipText}>{t.home.under5m}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickChip}
            onPress={() =>
              navigation.navigate('SearchResults', {
                filters: { condition: 'import_europe' },
                title: t.home.europeImport,
              })
            }
          >
            <Text style={styles.quickChipText}>{t.home.europeImport}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickChip}
            onPress={() =>
              navigation.navigate('SearchResults', {
                filters: { ev: '1' },
                title: t.home.evHybrid,
              })
            }
          >
            <Zap size={14} color={COLORS.emerald} />
            <Text style={styles.quickChipText}>{t.home.evHybrid}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickChip}
            onPress={() =>
              navigation.navigate('SearchResults', {
                filters: { verified: '1' },
                title: t.home.verifiedSellers,
              })
            }
          >
            <Text style={styles.quickChipText}>{t.home.verifiedSellers}</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Featured Carousel */}
        {featuredVehicles.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t.home.featuredTitle}</Text>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('SearchResults', {
                    filters: { featured: '1' },
                    title: t.home.featuredTitle,
                  })
                }
              >
                <Text style={styles.seeAll}>{t.common.seeAll}</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={featuredVehicles}
              keyExtractor={(item) => `feat-${item.id}`}
              contentContainerStyle={{ paddingHorizontal: 14 }}
              renderItem={({ item }) => (
                <VehicleCard
                  vehicle={item}
                  compact
                  onPress={() => navigation.navigate('VehicleDetail', { vehicleId: item.id })}
                  onAuthRequired={openAuth}
                />
              )}
            />
          </View>
        )}

        {/* Recent Vehicles */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t.home.recentTitle}</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('SearchResults', { filters: {} })}
            >
              <Text style={styles.seeAll}>{t.common.seeAll}</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator color={COLORS.orange} style={{ marginVertical: 24 }} />
          ) : recentVehicles.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>{t.home.emptyHint}</Text>
            </View>
          ) : (
            <View style={{ paddingHorizontal: 14 }}>
              {recentVehicles.map((v) => (
                <VehicleCard
                  key={v.id}
                  vehicle={v}
                  onPress={() => navigation.navigate('VehicleDetail', { vehicleId: v.id })}
                  onAuthRequired={openAuth}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <SelectModal
        visible={modalKind === 'brand'}
        title={t.home.brand}
        options={(meta?.brands ?? []).map((b) => ({
          value: String(b.id),
          label: b.name,
          subtitle: b.vehicles_count !== undefined ? `${b.vehicles_count}` : undefined,
        }))}
        selectedValue={brandId}
        clearLabel={t.common.all}
        onSelect={(val) => {
          setBrandId(val);
          setModelId('');
        }}
        onClose={() => setModalKind(null)}
      />

      <SelectModal
        visible={modalKind === 'model'}
        title={t.home.model}
        options={availableModels.map((m) => ({
          value: String(m.id),
          label: m.name,
        }))}
        selectedValue={modelId}
        clearLabel={t.common.allModels}
        onSelect={setModelId}
        onClose={() => setModalKind(null)}
      />

      <SelectModal
        visible={modalKind === 'price'}
        title={t.home.maxPrice}
        options={priceOptions}
        selectedValue={priceMax}
        searchable={false}
        clearLabel={t.common.allPrices}
        onSelect={setPriceMax}
        onClose={() => setModalKind(null)}
      />

      <SelectModal
        visible={modalKind === 'city'}
        title={t.home.city}
        options={(meta?.cities ?? []).map((c) => ({
          value: c.name,
          label: c.name,
          subtitle: `${c.count}`,
        }))}
        selectedValue={city}
        clearLabel={t.common.allCameroon}
        onSelect={setCity}
        onClose={() => setModalKind(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoMarkText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '900',
  },
  logoTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.white,
  },
  logoSub: {
    fontSize: 11,
    color: COLORS.muted,
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
  },
  scroll: {
    paddingBottom: 24,
  },
  searchCard: {
    margin: 14,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  typeTabs: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  typeTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  typeTabActive: {
    backgroundColor: COLORS.orange,
    borderColor: COLORS.orange,
  },
  typeTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.muted,
  },
  typeTabTextActive: {
    color: COLORS.white,
    fontWeight: '700',
  },
  fields: {
    padding: 12,
    gap: 10,
  },
  row2: {
    flexDirection: 'row',
    gap: 10,
  },
  selectBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  selectLabel: {
    fontSize: 11,
    color: COLORS.muted,
    marginBottom: 2,
  },
  selectValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  selectVal: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  searchBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },
  searchBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  detailedLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  detailedLinkText: {
    color: COLORS.orange,
    fontSize: 13,
    fontWeight: '600',
  },
  chipsScroll: {
    paddingHorizontal: 14,
    gap: 8,
    marginBottom: 8,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  quickChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    marginTop: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.white,
  },
  seeAll: {
    color: COLORS.orange,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyBox: {
    marginHorizontal: 14,
    padding: 16,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 19,
  },
});
