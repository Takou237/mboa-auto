import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Bookmark, Heart, Play, Search, Trash2 } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { VehicleCard } from '../components/VehicleCard';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useFavorites } from '../providers/FavoritesProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { favoritesService } from '../services/favoritesService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { SavedSearch, Vehicle } from '../types';
import { appAlert } from '../providers/AlertProvider';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export function FavoritesScreen() {
  const navigation = useNavigation<NavProp>();
  const { token } = useAuth();
  const { lang, t } = useLanguage();
  const { favoriteIds } = useFavorites();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [tab, setTab] = useState<'vehicles' | 'searches'>('vehicles');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [favRes, searchRes] = await Promise.all([
        favoritesService.getFavorites(),
        favoritesService.getSavedSearches(),
      ]);
      setVehicles(favRes.favorites ?? []);
      setSearches(searchRes.saved_searches ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  useEffect(() => {
    loadData();
  }, [loadData, favoriteIds.length]);

  const handleDeleteSearch = async (id: number) => {
    try {
      await favoritesService.deleteSavedSearch(id);
      setSearches((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    }
  };

  if (!token) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader
          title={t.favorites.title}
          onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
        />
        <View style={styles.guestBox}>
          <Heart size={42} color={colors.orange} />
          <Text style={styles.guestTitle}>{t.common.loginRequired}</Text>
          <Text style={styles.guestSub}>{t.favorites.loginPrompt}</Text>
          <TouchableOpacity
            style={styles.loginBtn}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginBtnText}>{t.auth.signIn}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t.favorites.title}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      />

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === 'vehicles' && styles.tabActive]}
          onPress={() => setTab('vehicles')}
        >
          <Heart size={15} color={tab === 'vehicles' ? colors.white : colors.muted} />
          <Text style={[styles.tabText, tab === 'vehicles' && styles.tabTextActive]}>
            {t.favorites.savedVehicles} ({vehicles.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, tab === 'searches' && styles.tabActive]}
          onPress={() => setTab('searches')}
        >
          <Bookmark size={15} color={tab === 'searches' ? colors.white : colors.muted} />
          <Text style={[styles.tabText, tab === 'searches' && styles.tabTextActive]}>
            {t.favorites.savedSearches} ({searches.length})
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.orange} size="large" />
        </View>
      ) : tab === 'vehicles' ? (
        <FlatList
          data={vehicles}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14 }}
          onRefresh={loadData}
          refreshing={loading}
          renderItem={({ item }) => (
            <VehicleCard
              vehicle={item}
              onPress={() => navigation.navigate('VehicleDetail', { vehicleId: item.id })}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconBox}>
                <Heart size={32} color={colors.orange} />
              </View>
              <Text style={styles.emptyTitle}>
                {lang === 'fr' ? 'Aucun véhicule en favori' : 'No saved vehicles yet'}
              </Text>
              <Text style={styles.emptyText}>
                {lang === 'fr'
                  ? 'Appuyez sur le cœur d’une annonce pour la retrouver facilement ici et suivre son prix.'
                  : 'Tap the heart on any listing to save it here and track its price.'}
              </Text>
              <TouchableOpacity
                style={styles.ctaBtn}
                onPress={() =>
                  navigation.navigate('SearchResults', {
                    filters: {},
                    title: lang === 'fr' ? 'Toutes les annonces' : 'All listings',
                  })
                }
              >
                <Search size={16} color={colors.white} />
                <Text style={styles.ctaBtnText}>
                  {lang === 'fr' ? 'Découvrir les annonces' : 'Browse listings'}
                </Text>
              </TouchableOpacity>
            </View>
          }
        />
      ) : (
        <FlatList
          data={searches}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          onRefresh={loadData}
          refreshing={loading}
          renderItem={({ item }) => (
            <View style={styles.searchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.searchName}>{item.name}</Text>
                <Text style={styles.searchMeta} numberOfLines={1}>
                  {Object.entries(item.filters_json || {})
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' • ') || t.favorites.allCriteria}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.runBtn}
                onPress={() =>
                  navigation.navigate('SearchResults', {
                    filters: item.filters_json,
                    title: item.name,
                  })
                }
              >
                <Play size={14} color={colors.white} />
                <Text style={styles.runBtnText}>{t.favorites.runSearch}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.delBtn}
                onPress={() => handleDeleteSearch(item.id)}
              >
                <Trash2 size={16} color={colors.red} />
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconBox}>
                <Bookmark size={32} color={colors.orange} />
              </View>
              <Text style={styles.emptyTitle}>
                {lang === 'fr' ? 'Aucune recherche enregistrée' : 'No saved searches yet'}
              </Text>
              <Text style={styles.emptyText}>
                {lang === 'fr'
                  ? 'Enregistrez vos critères de recherche pour relancer vos filtres en un clic.'
                  : 'Save your search filters to re-run them in one tap.'}
              </Text>
              <TouchableOpacity
                style={styles.ctaBtn}
                onPress={() => navigation.navigate('MainTabs', { screen: 'SearchTab' })}
              >
                <Search size={16} color={colors.white} />
                <Text style={styles.ctaBtnText}>
                  {lang === 'fr' ? 'Lancer une recherche' : 'Start a search'}
                </Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  guestBox: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 28,
    gap: 10,
  },
  guestTitle: { color: COLORS.heading, fontSize: 18, fontWeight: '800' as const, marginTop: 6 },
  guestSub: { color: COLORS.muted, fontSize: 14, textAlign: 'center' as const, lineHeight: 20 },
  loginBtn: {
    marginTop: 8,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  loginBtnText: { color: COLORS.white, fontWeight: '700' as const, fontSize: 15 },
  tabs: {
    flexDirection: 'row' as const,
    margin: 14,
    marginBottom: 4,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  tabActive: { backgroundColor: COLORS.orange },
  tabText: { color: COLORS.muted, fontWeight: '600' as const, fontSize: 13 },
  tabTextActive: { color: COLORS.white, fontWeight: '700' as const },
  emptyCard: {
    marginTop: 24,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 28,
    alignItems: 'center' as const,
    gap: 10,
  },
  emptyIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 4,
  },
  emptyTitle: {
    color: COLORS.heading,
    fontSize: 17,
    fontWeight: '800' as const,
    textAlign: 'center' as const,
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center' as const,
    lineHeight: 19,
  },
  ctaBtn: {
    marginTop: 8,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  ctaBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '700' as const },
  searchRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  searchName: { color: COLORS.heading, fontSize: 14, fontWeight: '700' as const },
  searchMeta: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  runBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  runBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' as const },
  delBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: COLORS.redSoft,
  },
});
