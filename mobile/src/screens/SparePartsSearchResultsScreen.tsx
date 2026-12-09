import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MapPin, Package, Search, ShieldCheck, Tag } from 'lucide-react-native';
import { EmptyStateCard } from '../components/EmptyStateCard';
import { SafeImage } from '../components/SafeImage';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal, type SelectOption } from '../components/SelectModal';
import { resolveMediaUrl } from '../lib/config';
import { formatFcfa } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { sparePartService } from '../services/sparePartService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { SparePart, SparePartMeta, SparePartSearchFilters } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'SparePartsSearchResults'>;

const CONDITION_LABELS: Record<string, { fr: string; en: string }> = {
  neuf: { fr: 'Neuf', en: 'New' },
  occasion: { fr: 'Occasion', en: 'Used' },
  reconditionne: { fr: 'Reconditionné', en: 'Refurbished' },
};

export function SparePartsSearchResultsScreen({ navigation, route }: Props) {
  const { filters: initialFilters, title } = route.params;
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [meta, setMeta] = useState<SparePartMeta | null>(null);
  const [query, setQuery] = useState(initialFilters.q ?? '');
  const [vehicleCategory, setVehicleCategory] = useState(initialFilters.vehicle_category ?? '');
  const [partType, setPartType] = useState(initialFilters.part_type ?? '');
  const [manufacturer, setManufacturer] = useState(initialFilters.manufacturer ?? '');
  const [condition, setCondition] = useState(initialFilters.condition ?? '');
  const [city, setCity] = useState(initialFilters.city ?? '');
  const [sort, setSort] = useState(initialFilters.sort ?? 'recent');
  const [cityModalOpen, setCityModalOpen] = useState(false);

  const [parts, setParts] = useState<SparePart[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const activeFilters = useMemo<SparePartSearchFilters>(
    () => ({
      ...(query.trim() ? { q: query.trim() } : {}),
      ...(vehicleCategory ? { vehicle_category: vehicleCategory } : {}),
      ...(partType ? { part_type: partType } : {}),
      ...(manufacturer ? { manufacturer } : {}),
      ...(condition ? { condition } : {}),
      ...(city ? { city } : {}),
      ...(sort && sort !== 'recent' ? { sort } : {}),
    }),
    [query, vehicleCategory, partType, manufacturer, condition, city, sort],
  );

  useEffect(() => {
    sparePartService.getMeta().then(setMeta).catch(() => {});
  }, []);

  const fetchPage = useCallback(
    async (targetPage: number, append: boolean) => {
      if (targetPage === 1 && !append) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      try {
        const res = await sparePartService.search(activeFilters, targetPage, 20);
        setParts((prev) => (append ? [...prev, ...(res.data ?? [])] : res.data ?? []));
        setTotal(res.total ?? 0);
        setPage(res.current_page ?? targetPage);
        setLastPage(res.last_page ?? 1);
      } catch {
        if (!append) setParts([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [activeFilters],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPage(1, false);
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchPage]);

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

  const resetAll = () => {
    setQuery('');
    setVehicleCategory('');
    setPartType('');
    setManufacturer('');
    setCondition('');
    setCity('');
    setSort('recent');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={title || (lang === 'fr' ? 'Résultats pièces détachées' : 'Spare parts results')}
        subtitle={`${total} ${lang === 'fr' ? 'pièces trouvées' : 'parts found'}`}
        onBack={() => navigation.goBack()}
      />

      <View style={styles.filterBox}>
        <View style={styles.searchWrap}>
          <Search size={16} color={colors.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={lang === 'fr' ? 'Nom de pièce, référence OEM...' : 'Part name, OEM ref...'}
            placeholderTextColor={colors.muted}
            style={styles.searchInput}
            returnKeyType="search"
          />
        </View>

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
                    {lang === 'fr' ? vc.label_fr : vc.label_en}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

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
                  {CONDITION_LABELS[cond][lang]}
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
          {manufacturer ? (
            <TouchableOpacity
              style={[styles.pill, styles.pillActive]}
              onPress={() => setManufacturer('')}
            >
              <Text style={[styles.pillText, styles.pillTextActive]}>{manufacturer} ✕</Text>
            </TouchableOpacity>
          ) : null}
          {partType ? (
            <TouchableOpacity
              style={[styles.pill, styles.pillActive]}
              onPress={() => setPartType('')}
            >
              <Text style={[styles.pillText, styles.pillTextActive]}>{partType} ✕</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={[styles.pill, sort === 'price_asc' && styles.pillActive]}
            onPress={() => setSort(sort === 'price_asc' ? 'recent' : 'price_asc')}
          >
            <Text style={[styles.pillText, sort === 'price_asc' && styles.pillTextActive]}>
              {lang === 'fr' ? 'Prix ↑' : 'Price ↑'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.pill, sort === 'price_desc' && styles.pillActive]}
            onPress={() => setSort(sort === 'price_desc' ? 'recent' : 'price_desc')}
          >
            <Text style={[styles.pillText, sort === 'price_desc' && styles.pillTextActive]}>
              {lang === 'fr' ? 'Prix ↓' : 'Price ↓'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.orange} />
        </View>
      ) : (
        <FlatList
          data={parts}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchPage(1, false);
              }}
              tintColor={colors.orange}
            />
          }
          onEndReachedThreshold={0.35}
          onEndReached={() => {
            if (!loadingMore && page < lastPage) {
              fetchPage(page + 1, true);
            }
          }}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator style={{ marginVertical: 16 }} color={colors.orange} />
            ) : undefined
          }
          ListEmptyComponent={
            <EmptyStateCard
              icon={<Package size={30} color={colors.muted} />}
              title={lang === 'fr' ? 'Aucune pièce trouvée' : 'No spare part found'}
              description={
                lang === 'fr'
                  ? 'Essayez d’élargir vos critères de recherche.'
                  : 'Try broadening your search criteria.'
              }
              ctaLabel={lang === 'fr' ? 'Réinitialiser' : 'Reset'}
              onCtaPress={resetAll}
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.card}
              onPress={() => navigation.navigate('SparePartDetail', { sparePartId: item.id })}
            >
              <View style={styles.imageWrap}>
                <SafeImage uri={resolveMediaUrl(item.image_url)} style={styles.image} resizeMode="cover" />
                <View style={styles.conditionBadge}>
                  <Text style={styles.conditionBadgeText}>
                    {CONDITION_LABELS[item.condition]?.[lang] ?? item.condition}
                  </Text>
                </View>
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
                  </Text>
                  {item.user?.is_verified && <ShieldCheck size={13} color={colors.emerald} />}
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      <SelectModal
        visible={cityModalOpen}
        title={lang === 'fr' ? 'Choisir une ville' : 'Select a city'}
        options={cityOptions}
        selectedValue={city}
        onSelect={setCity}
        onClose={() => setCityModalOpen(false)}
      />
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  filterBox: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  searchWrap: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14 },
  pillsRow: { gap: 6 },
  pill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActive: { backgroundColor: COLORS.orangeSoft, borderColor: COLORS.orange },
  pillText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' as const },
  pillTextActive: { color: COLORS.orange, fontWeight: '700' as const },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  listContent: { padding: 14, gap: 12, paddingBottom: 32 },
  card: {
    flexDirection: 'row' as const,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden' as const,
  },
  imageWrap: {
    width: 118,
    height: 118,
    backgroundColor: COLORS.inputBg,
    position: 'relative' as const,
  },
  image: { width: '100%' as const, height: '100%' as const },
  conditionBadge: {
    position: 'absolute' as const,
    bottom: 6,
    left: 6,
    backgroundColor: 'rgba(0,0,0,0.72)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  conditionBadgeText: { color: COLORS.white, fontSize: 10, fontWeight: '700' as const },
  cardBody: { flex: 1, padding: 12, gap: 4, justifyContent: 'center' as const },
  cardTitle: { color: COLORS.heading, fontSize: 14, fontWeight: '700' as const },
  cardPrice: { color: COLORS.orange, fontSize: 15, fontWeight: '800' as const },
  metaRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 5 },
  metaText: { color: COLORS.muted, fontSize: 12, flex: 1 },
});
