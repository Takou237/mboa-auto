import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Tag,
  Wrench,
} from 'lucide-react-native';
import { EmptyStateCard } from '../components/EmptyStateCard';
import { SafeImage } from '../components/SafeImage';
import { ScopedSearchBar } from '../components/ScopedSearchBar';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal, type SelectOption } from '../components/SelectModal';
import { resolveMediaUrl } from '../lib/config';
import { formatFcfa } from '../lib/format';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { sparePartService } from '../services/sparePartService';
import type { RootStackParamList } from '../navigation/types';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { SparePart, SparePartMeta, SparePartSearchFilters } from '../types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const CONDITION_LABELS: Record<string, { fr: string; en: string }> = {
  neuf: { fr: 'Neuf', en: 'New' },
  occasion: { fr: 'Occasion', en: 'Used' },
  reconditionne: { fr: 'Reconditionné', en: 'Refurbished' },
};

export function SparePartsHomeScreen() {
  const navigation = useNavigation<NavProp>();
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [meta, setMeta] = useState<SparePartMeta | null>(null);
  const [parts, setParts] = useState<SparePart[]>([]);
  const [featured, setFeatured] = useState<SparePart[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [query, setQuery] = useState('');
  const [vehicleCategory, setVehicleCategory] = useState('');
  const [partType, setPartType] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [condition, setCondition] = useState('');
  const [city, setCity] = useState('');
  const [cityModalOpen, setCityModalOpen] = useState(false);

  const filters = useMemo<SparePartSearchFilters>(
    () => ({
      ...(query.trim() ? { q: query.trim() } : {}),
      ...(vehicleCategory ? { vehicle_category: vehicleCategory } : {}),
      ...(partType ? { part_type: partType } : {}),
      ...(manufacturer ? { manufacturer } : {}),
      ...(condition ? { condition } : {}),
      ...(city ? { city } : {}),
    }),
    [query, vehicleCategory, partType, manufacturer, condition, city],
  );

  const hasFilters = Object.keys(filters).length > 0;

  const openSearchResults = (overrideFilters?: SparePartSearchFilters, title?: string) => {
    navigation.navigate('SparePartsSearchResults', {
      filters: overrideFilters ?? filters,
      title,
    });
  };

  const loadData = useCallback(async () => {
    try {
      const [metaRes, listRes, featRes] = await Promise.all([
        sparePartService.getMeta().catch(() => null),
        sparePartService.search(filters, 1, 24),
        !hasFilters
          ? sparePartService.search({ featured: '1' }, 1, 10).catch(() => null)
          : Promise.resolve(null),
      ]);
      if (metaRes) setMeta(metaRes);
      setParts(listRes.data ?? []);
      setTotal(listRes.total ?? 0);
      if (featRes) setFeatured(featRes.data ?? []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters, hasFilters]);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      loadData();
    }, 220);
    return () => clearTimeout(timer);
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const resetFilters = () => {
    setQuery('');
    setVehicleCategory('');
    setPartType('');
    setManufacturer('');
    setCondition('');
    setCity('');
  };

  const cityOptions: SelectOption[] = useMemo(
    () => [
      { value: '', label: lang === 'fr' ? 'Toutes les villes' : 'All cities' },
      ...(meta?.cities ?? []).map((c) => ({
        value: c.name,
        label: c.name,
        subtitle: `${c.count}`,
      })),
    ],
    [meta?.cities, lang],
  );

  const getConditionLabel = (cond: string) =>
    CONDITION_LABELS[cond]?.[lang] ?? cond;

  const renderPartCard = (item: SparePart, compact = false) => {
    const imgUrl = resolveMediaUrl(item.image_url);
    return (
      <TouchableOpacity
        key={item.id}
        activeOpacity={0.88}
        style={[styles.card, compact && styles.cardCompact]}
        onPress={() => navigation.navigate('SparePartDetail', { sparePartId: item.id })}
      >
        <View style={[styles.imageWrap, compact && styles.imageWrapCompact]}>
          <SafeImage uri={imgUrl} style={styles.image} resizeMode="cover" />
          <View style={styles.conditionBadge}>
            <Text style={styles.conditionBadgeText}>{getConditionLabel(item.condition)}</Text>
          </View>
          {item.is_featured && (
            <View style={styles.featuredBadge}>
              <Text style={styles.featuredBadgeText}>TOP</Text>
            </View>
          )}
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.cardPrice}>{formatFcfa(item.price_fcfa)}</Text>
          <View style={styles.metaRow}>
            <Tag size={12} color={colors.muted} />
            <Text style={styles.metaText} numberOfLines={1}>
              {item.manufacturer}
              {item.oem_reference ? ` • ${item.oem_reference}` : ''}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <MapPin size={12} color={colors.muted} />
            <Text style={styles.metaText} numberOfLines={1}>
              {item.city}
              {item.quantity > 1 ? ` • ${item.quantity} ${lang === 'fr' ? 'en stock' : 'in stock'}` : ''}
            </Text>
            {item.user?.is_verified && <ShieldCheck size={13} color={colors.emerald} />}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={lang === 'fr' ? 'Pièces détachées' : 'Spare parts'}
        subtitle={
          meta
            ? `${meta.total_active} ${lang === 'fr' ? 'pièces disponibles' : 'parts available'}`
            : undefined
        }
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
        rightElement={
          <TouchableOpacity
            style={styles.sellBtn}
            onPress={() => navigation.navigate('SparePartSell')}
          >
            <Plus size={15} color={colors.white} />
            <Text style={styles.sellBtnText}>
              {lang === 'fr' ? 'Vendre' : 'Sell'}
            </Text>
          </TouchableOpacity>
        }
      />

      <FlatList
        data={parts}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.orange}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
          {/* Quick Scoped Search Bar (Parts only — criteria shown on focus) */}
          <ScopedSearchBar
            scope="parts"
            value={query}
            onChangeText={setQuery}
            onSubmit={() => openSearchResults()}
            showSubmitButton
            onMoreDetailsPress={() =>
              navigation.navigate('MainTabs', {
                screen: 'SearchTab',
                params: { focusSearch: true, focusNonce: Date.now() },
              })
            }
            criteriaContent={
              <>
                {/* Vehicle Categories */}
                {!!meta?.vehicle_categories?.length && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.pillsRow}
                  >
                    <TouchableOpacity
                      style={[styles.pill, !vehicleCategory && styles.pillActive]}
                      onPress={() => setVehicleCategory('')}
                    >
                      <Text style={[styles.pillText, !vehicleCategory && styles.pillTextActive]}>
                        {lang === 'fr' ? 'Tous véhicules' : 'All vehicles'}
                      </Text>
                    </TouchableOpacity>
                    {meta.vehicle_categories.map((vc) => {
                      const active = vehicleCategory === vc.value;
                      return (
                        <TouchableOpacity
                          key={vc.value}
                          style={[styles.pill, active && styles.pillActive]}
                          onPress={() => setVehicleCategory(active ? '' : vc.value)}
                        >
                          <Text style={[styles.pillText, active && styles.pillTextActive]}>
                            {lang === 'fr' ? vc.label_fr : vc.label_en} ({vc.count})
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}

                {/* Part Types */}
                {!!meta?.part_types?.length && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.pillsRow}
                  >
                    <TouchableOpacity
                      style={[styles.pill, !partType && styles.pillActive]}
                      onPress={() => setPartType('')}
                    >
                      <Text style={[styles.pillText, !partType && styles.pillTextActive]}>
                        {lang === 'fr' ? 'Toutes pièces' : 'All parts'}
                      </Text>
                    </TouchableOpacity>
                    {meta.part_types.map((pt) => {
                      const active = partType === pt.value;
                      return (
                        <TouchableOpacity
                          key={pt.value}
                          style={[styles.pill, active && styles.pillActive]}
                          onPress={() => setPartType(active ? '' : pt.value)}
                        >
                          <Text style={[styles.pillText, active && styles.pillTextActive]}>
                            {lang === 'fr' ? pt.label_fr : pt.label_en}
                            {pt.count > 0 ? ` (${pt.count})` : ''}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}

                {/* Condition + City + Reset */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.pillsRow}
                >
                  {(['neuf', 'occasion', 'reconditionne'] as const).map((cond) => {
                    const active = condition === cond;
                    return (
                      <TouchableOpacity
                        key={cond}
                        style={[styles.pill, active && styles.pillActive]}
                        onPress={() => setCondition(active ? '' : cond)}
                      >
                        <Text style={[styles.pillText, active && styles.pillTextActive]}>
                          {getConditionLabel(cond)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                  <TouchableOpacity
                    style={[styles.pill, city ? styles.pillActive : undefined]}
                    onPress={() => setCityModalOpen(true)}
                  >
                    <Text style={[styles.pillText, city ? styles.pillTextActive : undefined]}>
                      {city || (lang === 'fr' ? 'Ville' : 'City')}
                    </Text>
                  </TouchableOpacity>
                  {hasFilters && (
                    <TouchableOpacity style={styles.resetPill} onPress={resetFilters}>
                      <Text style={styles.resetPillText}>
                        {lang === 'fr' ? 'Réinitialiser' : 'Reset'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </ScrollView>
              </>
            }
          />

            {/* Manufacturers */}
            {!!meta?.manufacturers?.length && (
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionLabel}>
                  {lang === 'fr' ? 'Fabricants populaires' : 'Popular manufacturers'}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.pillsRow}
                >
                  {meta.manufacturers.slice(0, 12).map((m) => {
                    const active = manufacturer === m.name;
                    return (
                      <TouchableOpacity
                        key={m.name}
                        style={[styles.mfgChip, active && styles.pillActive]}
                        onPress={() =>
                          openSearchResults(
                            { ...filters, manufacturer: m.name },
                            m.name,
                          )
                        }
                      >
                        <Text style={[styles.pillText, active && styles.pillTextActive]}>
                          {m.name} ({m.count})
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* Featured Carousel */}
            {!hasFilters && featured.length > 0 && (
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeader}>
                  <Wrench size={16} color={colors.orange} />
                  <Text style={styles.sectionTitle}>
                    {lang === 'fr' ? 'Pièces à la une' : 'Featured spare parts'}
                  </Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 12, paddingVertical: 4 }}
                >
                  {featured.map((item) => renderPartCard(item, true))}
                </ScrollView>
              </View>
            )}

            <View style={styles.resultsHeader}>
              <Text style={styles.sectionTitle}>
                {lang === 'fr' ? 'Catalogue pièces' : 'Parts catalog'} ({total})
              </Text>
            </View>
          </View>
        }
        renderItem={({ item }) => renderPartCard(item, false)}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.orange} style={{ marginVertical: 32 }} />
          ) : (
            <EmptyStateCard
              icon={<Package size={36} color={colors.muted} />}
              title={
                lang === 'fr' ? 'Aucune pièce trouvée' : 'No spare parts found'
              }
              description={
                lang === 'fr'
                  ? 'Essayez d’ajuster vos filtres ou publiez votre annonce de pièce.'
                  : 'Try adjusting your filters or publish your own spare part listing.'
              }
              ctaLabel={lang === 'fr' ? 'Publier une pièce' : 'Post a spare part'}
              onCtaPress={() => navigation.navigate('SparePartSell')}
            />
          )
        }
      />

      <SelectModal
        visible={cityModalOpen}
        title={lang === 'fr' ? 'Ville' : 'City'}
        options={cityOptions}
        searchable
        selectedValue={city}
        onSelect={(val) => setCity(val)}
        onClose={() => setCityModalOpen(false)}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemePalette) => ({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  sellBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    backgroundColor: colors.orange,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  sellBtnText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  headerBlock: {
    gap: 12,
    marginBottom: 12,
  },
  searchRow: {
    flexDirection: 'row' as const,
    gap: 8,
    alignItems: 'center' as const,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
  },
  searchBtn: {
    backgroundColor: colors.orange,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  searchBtnText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800' as const,
  },
  viewAllBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: colors.orange,
    borderRadius: 12,
    height: 48,
    marginTop: 4,
  },
  viewAllBtnText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800' as const,
  },
  searchBox: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  pillsRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  pill: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  mfgChip: {
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pillActive: {
    backgroundColor: colors.orangeSoft,
    borderColor: colors.orange,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  pillTextActive: {
    color: colors.orange,
    fontWeight: '700' as const,
  },
  resetPill: {
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  resetPillText: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: colors.orange,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: colors.muted,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.4,
  },
  sectionHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800' as const,
    color: colors.heading,
  },
  resultsHeader: {
    marginTop: 4,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden' as const,
    marginBottom: 12,
  },
  cardCompact: {
    width: 220,
    marginBottom: 0,
  },
  imageWrap: {
    height: 160,
    backgroundColor: colors.surface,
    position: 'relative' as const,
  },
  imageWrapCompact: {
    height: 126,
  },
  image: {
    width: '100%' as const,
    height: '100%' as const,
  },
  conditionBadge: {
    position: 'absolute' as const,
    top: 10,
    left: 10,
    backgroundColor: 'rgba(18,19,22,0.78)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  conditionBadgeText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700' as const,
  },
  featuredBadge: {
    position: 'absolute' as const,
    top: 10,
    right: 10,
    backgroundColor: colors.orange,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  featuredBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '800' as const,
  },
  cardBody: {
    padding: 12,
    gap: 5,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.heading,
  },
  cardPrice: {
    fontSize: 16,
    fontWeight: '800' as const,
    color: colors.orange,
  },
  metaRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
  },
  metaText: {
    fontSize: 12,
    color: colors.muted,
    flex: 1,
  },
});
