import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ArrowUpDown, Bookmark, SlidersHorizontal, X } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal } from '../components/SelectModal';
import { VehicleCard } from '../components/VehicleCard';
import { useRetryOnAppActive } from '../hooks/useRetryOnAppActive';
import {
  buildActiveFilterChips,
  countActiveFilters,
  removeFilterKey,
} from '../lib/searchFilters';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useMeta } from '../providers/MetaProvider';
import { useTheme } from '../providers/ThemeProvider';
import { favoritesService } from '../services/favoritesService';
import { vehicleService } from '../services/vehicleService';
import type { RootStackParamList } from '../navigation/types';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { Vehicle, VehicleSearchFilters } from '../types';
import { appAlert } from '../providers/AlertProvider';

type Props = NativeStackScreenProps<RootStackParamList, 'SearchResults'>;

export function SearchResultsScreen({ navigation, route }: Props) {
  const { token } = useAuth();
  const { lang, t } = useLanguage();
  const { meta } = useMeta();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [filters, setFilters] = useState<VehicleSearchFilters>(route.params.filters ?? {});
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sortOpen, setSortOpen] = useState(false);

  const activeCount = useMemo(() => countActiveFilters(filters), [filters]);
  const activeChips = useMemo(
    () => buildActiveFilterChips(filters, meta, lang, t),
    [filters, meta, lang, t],
  );

  const fetchResults = useCallback(
    async (pageNum: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      try {
        setLoadError(null);
        const res = await vehicleService.search(filters, pageNum, 12);
        setVehicles((prev) => (append ? [...prev, ...res.data] : res.data));
        setPage(res.current_page);
        setLastPage(res.last_page);
        setTotal(res.total);
      } catch (err) {
        if (!append) {
          setLoadError(err instanceof Error ? err.message : t.common.error);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filters, t.common.error],
  );

  useEffect(() => {
    setFilters(route.params.filters ?? {});
  }, [route.params.filters]);

  useEffect(() => {
    fetchResults(1, false);
  }, [fetchResults]);

  const retryResults = useCallback(() => {
    fetchResults(1, false);
  }, [fetchResults]);

  useRetryOnAppActive(Boolean(loadError), retryResults, loading);

  const handleSaveSearch = async () => {
    if (!token) {
      navigation.navigate('Login');
      return;
    }
    const cleanFilters: Record<string, string> = {};
    Object.entries(filters).forEach(([k, v]) => {
      if (v) cleanFilters[k] = String(v);
    });
    const label = route.params.title || filters.city || 'MboaAuto';
    try {
      await favoritesService.createSavedSearch(label, cleanFilters);
      appAlert(t.search.savedTitle, t.search.savedBody);
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    }
  };

  const sortOptions = [
    { value: 'recent', label: t.search.sortRecent },
    { value: 'price_asc', label: t.search.sortPriceAsc },
    { value: 'price_desc', label: t.search.sortPriceDesc },
    { value: 'year_desc', label: t.search.sortYearDesc },
    { value: 'mileage_asc', label: t.search.sortMileageAsc },
  ];

  const subtitle = (total === 1 ? t.search.foundSingular : t.search.foundPlural).replace(
    '{count}',
    String(total),
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={route.params.title || t.search.resultsTitle}
        subtitle={subtitle}
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity style={styles.saveBtn} onPress={handleSaveSearch}>
            <Bookmark size={16} color={colors.orange} />
          </TouchableOpacity>
        }
      />

      {/* Listing Type Strip: Tous / À vendre / À louer */}
      <View
        style={{
          flexDirection: 'row',
          gap: 8,
          paddingHorizontal: 14,
          paddingVertical: 8,
          backgroundColor: colors.card,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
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
              onPress={() =>
                setFilters((prev) => {
                  if (!opt.key) {
                    const next = { ...prev };
                    delete next.listing_type;
                    return next;
                  }
                  return { ...prev, listing_type: opt.key };
                })
              }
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

      {/* Action Bar: Filtres + Tri + Enregistrer */}
      <View style={styles.actionBar}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => navigation.navigate('DetailedSearch', { initialFilters: filters })}
        >
          <SlidersHorizontal size={15} color={colors.orange} />
          <Text style={styles.actionBtnText}>{t.search.filters}</Text>
          {activeCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeCount}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={() => setSortOpen(true)}>
          <ArrowUpDown size={15} color={colors.textSecondary} />
          <Text style={styles.actionBtnText} numberOfLines={1}>
            {sortOptions.find((s) => s.value === (filters.sort || 'recent'))?.label}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.saveActionBtn} onPress={handleSaveSearch}>
          <Bookmark size={15} color={colors.orange} />
          <Text style={styles.saveActionText}>{t.search.saveSearch}</Text>
        </TouchableOpacity>
      </View>

      {/* Active Filter Chips */}
      {activeChips.length > 0 && (
        <View style={styles.chipsBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsContent}
          >
            {activeChips.map((chip) => (
              <TouchableOpacity
                key={chip.key}
                style={styles.chip}
                onPress={() => setFilters((prev) => removeFilterKey(prev, chip.key))}
              >
                <Text style={styles.chipText}>{chip.label}</Text>
                <X size={13} color={colors.muted} />
              </TouchableOpacity>
            ))}
            {activeChips.length >= 2 && (
              <TouchableOpacity style={styles.clearChip} onPress={() => setFilters({})}>
                <Text style={styles.clearChipText}>{t.search.clearAll}</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.orange} />
        </View>
      ) : (
        <FlatList
          data={vehicles}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[styles.list, { paddingBottom: Math.max(insets.bottom, 12) + 14 }]}
          renderItem={({ item }) => (
            <VehicleCard
              vehicle={item}
              onPress={() => navigation.navigate('VehicleDetail', { vehicleId: item.id })}
              onAuthRequired={() => navigation.navigate('Login')}
            />
          )}
          onEndReached={() => {
            if (!loadingMore && page < lastPage) {
              fetchResults(page + 1, true);
            }
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={colors.orange} style={{ marginVertical: 16 }} />
            ) : undefined
          }
          ListEmptyComponent={
            loadError ? (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>{t.common.error}</Text>
                <Text style={styles.emptySub}>{loadError}</Text>
                <TouchableOpacity
                  style={styles.resetBtn}
                  onPress={() => fetchResults(1, false)}
                >
                  <Text style={styles.resetBtnText}>{t.common.retry}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>{t.search.emptyTitle}</Text>
                <Text style={styles.emptySub}>{t.search.emptySub}</Text>
                <TouchableOpacity
                  style={styles.resetBtn}
                  onPress={() => setFilters({})}
                >
                  <Text style={styles.resetBtnText}>{t.common.resetFilters}</Text>
                </TouchableOpacity>
              </View>
            )
          }
        />
      )}

      <SelectModal
        visible={sortOpen}
        title={t.search.sortTitle}
        options={sortOptions}
        selectedValue={filters.sort || 'recent'}
        searchable={false}
        allowClear={false}
        onSelect={(val) => setFilters((prev) => ({ ...prev, sort: val }))}
        onClose={() => setSortOpen(false)}
      />
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  saveBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  actionBar: {
    flexDirection: 'row' as const,
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    height: 38,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionBtnText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600' as const,
    flexShrink: 1,
  },
  filterBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.orange,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 5,
  },
  filterBadgeText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800' as const,
  },
  saveActionBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 5,
    height: 38,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: COLORS.orangeSoft,
    borderWidth: 1,
    borderColor: COLORS.orange,
  },
  saveActionText: {
    color: COLORS.orange,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  chipsBar: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  chipsContent: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  chip: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600' as const,
  },
  clearChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: COLORS.orangeSoft,
  },
  clearChipText: {
    color: COLORS.orange,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  center: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  list: {
    padding: 14,
  },
  empty: {
    alignItems: 'center' as const,
    padding: 32,
    gap: 8,
  },
  emptyTitle: {
    color: COLORS.heading,
    fontSize: 16,
    fontWeight: '700' as const,
  },
  emptySub: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center' as const,
  },
  resetBtn: {
    marginTop: 8,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  resetBtnText: {
    color: COLORS.white,
    fontWeight: '700' as const,
    fontSize: 13,
  },
});
