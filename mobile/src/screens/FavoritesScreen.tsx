import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Bookmark, Heart, Play, Trash2 } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { VehicleCard } from '../components/VehicleCard';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useFavorites } from '../providers/FavoritesProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { favoritesService } from '../services/favoritesService';
import { COLORS } from '../theme/colors';
import type { SavedSearch, Vehicle } from '../types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export function FavoritesScreen() {
  const navigation = useNavigation<NavProp>();
  const { token } = useAuth();
  const { t } = useLanguage();
  const { favoriteIds } = useFavorites();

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

  useEffect(() => {
    loadData();
  }, [loadData, favoriteIds.length]);

  const handleDeleteSearch = async (id: number) => {
    try {
      await favoritesService.deleteSavedSearch(id);
      setSearches((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      Alert.alert(t.common.error, err instanceof Error ? err.message : t.common.error);
    }
  };

  // TODO(auth): réactiver lorsque l'authentification sera finalisée
  /*
  if (!token) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title={t.favorites.title} />
        <View style={styles.guestBox}>
          <Heart size={42} color={COLORS.orange} />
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
  */

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.favorites.title} />

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === 'vehicles' && styles.tabActive]}
          onPress={() => setTab('vehicles')}
        >
          <Heart size={15} color={tab === 'vehicles' ? COLORS.white : COLORS.muted} />
          <Text style={[styles.tabText, tab === 'vehicles' && styles.tabTextActive]}>
            {t.favorites.savedVehicles} ({vehicles.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, tab === 'searches' && styles.tabActive]}
          onPress={() => setTab('searches')}
        >
          <Bookmark size={15} color={tab === 'searches' ? COLORS.white : COLORS.muted} />
          <Text style={[styles.tabText, tab === 'searches' && styles.tabTextActive]}>
            {t.favorites.savedSearches} ({searches.length})
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.orange} size="large" />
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
            <View style={styles.empty}>
              <Text style={styles.emptyText}>{t.favorites.emptyVehicles}</Text>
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
                <Play size={14} color={COLORS.white} />
                <Text style={styles.runBtnText}>{t.favorites.runSearch}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.delBtn}
                onPress={() => handleDeleteSearch(item.id)}
              >
                <Trash2 size={16} color={COLORS.red} />
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>{t.favorites.emptySearches}</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  guestBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 10,
  },
  guestTitle: { color: COLORS.white, fontSize: 18, fontWeight: '800', marginTop: 6 },
  guestSub: { color: COLORS.muted, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  loginBtn: {
    marginTop: 8,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  loginBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
  tabs: {
    flexDirection: 'row',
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  tabActive: { backgroundColor: COLORS.orange },
  tabText: { color: COLORS.muted, fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: COLORS.white, fontWeight: '700' },
  empty: { padding: 32, alignItems: 'center' },
  emptyText: { color: COLORS.muted, fontSize: 14, textAlign: 'center' },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  searchName: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  searchMeta: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  runBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  runBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  delBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: COLORS.redSoft,
  },
});
