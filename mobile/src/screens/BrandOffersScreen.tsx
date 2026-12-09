import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Car, Cog, MapPin, Tag } from 'lucide-react-native';
import { BrandLogo } from '../components/BrandLogo';
import { SafeImage } from '../components/SafeImage';
import { ScreenHeader } from '../components/ScreenHeader';
import { VehicleCard } from '../components/VehicleCard';
import { resolveMediaUrl } from '../lib/config';
import { formatFcfa } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { sparePartService } from '../services/sparePartService';
import { vehicleService } from '../services/vehicleService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { SparePart, Vehicle } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'BrandOffers'>;
type TabMode = 'all' | 'vehicles' | 'parts';

export function BrandOffersScreen({ navigation, route }: Props) {
  const { brandId, brandName, logoUrl } = route.params;
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [tab, setTab] = useState<TabMode>('all');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [parts, setParts] = useState<SparePart[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [vRes, pRes] = await Promise.all([
        vehicleService.search({ brand_id: String(brandId) }, 1, 24).catch(() => ({ data: [] })),
        sparePartService.search({ compatible_brand: brandName }, 1, 24).catch(() => ({ data: [] })),
      ]);
      setVehicles(vRes.data ?? []);
      setParts(pRes.data ?? []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [brandId, brandName]);

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [loadData]);

  const showVehicles = tab === 'all' || tab === 'vehicles';
  const showParts = tab === 'all' || tab === 'parts';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={brandName}
        subtitle={`${vehicles.length} ${lang === 'fr' ? 'véhicules' : 'vehicles'} • ${parts.length} ${lang === 'fr' ? 'pièces' : 'parts'}`}
        onBack={() => navigation.goBack()}
        rightElement={<BrandLogo name={brandName} size={30} />}
      />

      <View style={styles.tabBar}>
        {(
          [
            { key: 'all', label: `${lang === 'fr' ? 'Tout' : 'All'} (${vehicles.length + parts.length})` },
            { key: 'vehicles', label: `Auto (${vehicles.length})` },
            { key: 'parts', label: `${lang === 'fr' ? 'Pièces' : 'Parts'} (${parts.length})` },
          ] as const
        ).map((item) => {
          const active = tab === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
              onPress={() => setTab(item.key)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.orange} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadData();
              }}
              tintColor={colors.orange}
            />
          }
        >
          {showVehicles && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Car size={16} color={colors.orange} />
                <Text style={styles.sectionTitle}>
                  {lang === 'fr' ? `Véhicules ${brandName}` : `${brandName} vehicles`} ({vehicles.length})
                </Text>
              </View>
              {vehicles.length === 0 ? (
                <Text style={styles.emptyText}>
                  {lang === 'fr' ? 'Aucun véhicule pour cette marque.' : 'No vehicles for this brand.'}
                </Text>
              ) : (
                <View style={styles.listGap}>
                  {vehicles.map((v) => (
                    <VehicleCard
                      key={v.id}
                      vehicle={v}
                      onPress={() => navigation.navigate('VehicleDetail', { vehicleId: v.id })}
                    />
                  ))}
                </View>
              )}
            </View>
          )}

          {showParts && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Cog size={16} color={colors.orange} />
                <Text style={styles.sectionTitle}>
                  {lang === 'fr' ? `Pièces compatibles ${brandName}` : `${brandName} compatible parts`} ({parts.length})
                </Text>
              </View>
              {parts.length === 0 ? (
                <Text style={styles.emptyText}>
                  {lang === 'fr' ? 'Aucune pièce compatible.' : 'No compatible parts.'}
                </Text>
              ) : (
                <View style={styles.listGap}>
                  {parts.map((part) => (
                    <TouchableOpacity
                      key={part.id}
                      style={styles.partCard}
                      activeOpacity={0.85}
                      onPress={() => navigation.navigate('SparePartDetail', { sparePartId: part.id })}
                    >
                      <SafeImage
                        uri={resolveMediaUrl(part.image_url)}
                        style={styles.partImg}
                        resizeMode="cover"
                      />
                      <View style={styles.partBody}>
                        <Text style={styles.partTitle} numberOfLines={2}>
                          {part.title}
                        </Text>
                        <Text style={styles.partPrice}>{formatFcfa(part.price_fcfa)}</Text>
                        <View style={styles.metaRow}>
                          <Tag size={12} color={colors.muted} />
                          <Text style={styles.metaText} numberOfLines={1}>
                            {part.manufacturer}
                          </Text>
                        </View>
                        <View style={styles.metaRow}>
                          <MapPin size={12} color={colors.muted} />
                          <Text style={styles.metaText} numberOfLines={1}>
                            {part.city}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  tabBar: {
    flexDirection: 'row' as const,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center' as const,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: { borderBottomColor: COLORS.orange },
  tabText: { color: COLORS.muted, fontSize: 12, fontWeight: '700' as const },
  tabTextActive: { color: COLORS.orange },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  scroll: { padding: 14, gap: 20, paddingBottom: 36 },
  section: { gap: 10 },
  sectionHeader: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  sectionTitle: { color: COLORS.heading, fontSize: 15, fontWeight: '800' as const },
  emptyText: { color: COLORS.muted, fontSize: 13 },
  listGap: { gap: 12 },
  partCard: {
    flexDirection: 'row' as const,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden' as const,
  },
  partImg: { width: 106, height: 106, backgroundColor: COLORS.inputBg },
  partBody: { flex: 1, padding: 10, gap: 4, justifyContent: 'center' as const },
  partTitle: { color: COLORS.heading, fontSize: 14, fontWeight: '700' as const },
  partPrice: { color: COLORS.orange, fontSize: 14, fontWeight: '800' as const },
  metaRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 5 },
  metaText: { color: COLORS.muted, fontSize: 12 },
});
