import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CheckCircle2, Pencil, Trash2 } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { resolveMediaUrl } from '../lib/config';
import { formatFcfa } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { vehicleService } from '../services/vehicleService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { Vehicle } from '../types';
import { appAlert } from '../providers/AlertProvider';

type Props = NativeStackScreenProps<RootStackParamList, 'MyVehicles'>;

export function MyVehiclesScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await vehicleService.getMyVehicles();
      setVehicles(res.vehicles ?? res.data ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggleSold = async (v: Vehicle) => {
    const nextStatus: Vehicle['status'] = v.status === 'sold' ? 'active' : 'sold';
    try {
      const res = await vehicleService.updateVehicle(v.id, { status: nextStatus });
      setVehicles((prev) => prev.map((item) => (item.id === v.id ? res.vehicle : item)));
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleDelete = (id: number) => {
    appAlert(t.common.delete, t.listings.deleteConfirm, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: async () => {
          try {
            await vehicleService.deleteVehicle(id);
            setVehicles((prev) => prev.filter((v) => v.id !== id));
          } catch (err) {
            appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
          }
        },
      },
    ]);
  };

  const getStatusBadge = (s: Vehicle['status']) => {
    if (s === 'sold') {
      return { label: t.listings.statusSold, bg: colors.redSoft, color: colors.red };
    }
    if (s === 'draft') {
      return { label: t.listings.statusDraft, bg: colors.inputBg, color: colors.muted };
    }
    return { label: t.listings.statusActive, bg: colors.emeraldSoft, color: colors.emerald };
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.account.myVehicles} onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={vehicles}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          onRefresh={load}
          refreshing={loading}
          renderItem={({ item }) => {
            const badge = getStatusBadge(item.status);
            const thumb = resolveMediaUrl(item.images?.[0]?.path);
            return (
              <View style={styles.card}>
                <TouchableOpacity
                  style={styles.cardTop}
                  onPress={() => navigation.navigate('VehicleDetail', { vehicleId: item.id })}
                >
                  <Image source={{ uri: thumb }} style={styles.thumb} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={styles.titleRow}>
                      <Text style={styles.title} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.badgeText, { color: badge.color }]}>
                          {badge.label}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.price}>{formatFcfa(item.price_fcfa)}</Text>
                    <Text style={styles.meta}>
                      {item.city} • {item.views_count} {t.listings.views}
                    </Text>
                  </View>
                </TouchableOpacity>

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.soldBtn}
                    onPress={() => handleToggleSold(item)}
                  >
                    <CheckCircle2 size={14} color={colors.emerald} />
                    <Text style={styles.soldBtnText}>
                      {item.status === 'sold' ? t.listings.reactivate : t.listings.markSold}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.iconBtn}
                    onPress={() =>
                      navigation.navigate('MainTabs', {
                        screen: 'SellTab',
                        params: { editVehicleId: item.id, nonce: Date.now() },
                      })
                    }
                  >
                    <Pencil size={16} color={colors.text} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.delBtn} onPress={() => handleDelete(item.id)}>
                    <Trash2 size={16} color={colors.red} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>{t.common.noResults}</Text>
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
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 10,
  },
  cardTop: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12 },
  thumb: { width: 76, height: 60, borderRadius: 8, backgroundColor: COLORS.inputBg },
  titleRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6 },
  title: { flex: 1, color: COLORS.heading, fontSize: 14, fontWeight: '700' as const },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '800' as const },
  price: { color: COLORS.orange, fontSize: 14, fontWeight: '800' as const },
  meta: { color: COLORS.muted, fontSize: 12 },
  actionsRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
  },
  soldBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  soldBtnText: { color: COLORS.text, fontSize: 12, fontWeight: '700' as const },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  delBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.redSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  empty: { padding: 32, alignItems: 'center' as const },
  emptyText: { color: COLORS.muted, fontSize: 14 },
});
