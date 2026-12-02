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
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Trash2 } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { formatFcfa } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { vehicleService } from '../services/vehicleService';
import { COLORS } from '../theme/colors';
import type { Vehicle } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'MyVehicles'>;

export function MyVehiclesScreen({ navigation }: Props) {
  const { lang, t } = useLanguage();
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

  const handleDelete = (id: number) => {
    Alert.alert(
      t.common.delete,
      lang === 'fr' ? 'Supprimer cette annonce ?' : 'Delete this listing?',
      [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: async () => {
          await vehicleService.deleteVehicle(id);
          setVehicles((prev) => prev.filter((v) => v.id !== id));
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.account.myVehicles} onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={vehicles}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          onRefresh={load}
          refreshing={loading}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('VehicleDetail', { vehicleId: item.id })}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.price}>{formatFcfa(item.price_fcfa)}</Text>
                <Text style={styles.meta}>
                  {item.city} • {item.views_count} {lang === 'fr' ? 'vues' : 'views'}
                </Text>
              </View>
              <TouchableOpacity style={styles.delBtn} onPress={() => handleDelete(item.id)}>
                <Trash2 size={16} color={COLORS.red} />
              </TouchableOpacity>
            </TouchableOpacity>
          )}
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

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  title: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  price: { color: COLORS.orange, fontSize: 14, fontWeight: '800', marginTop: 2 },
  meta: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  delBtn: { padding: 8, borderRadius: 8, backgroundColor: COLORS.redSoft },
  empty: { padding: 32, alignItems: 'center' },
  emptyText: { color: COLORS.muted, fontSize: 14 },
});
