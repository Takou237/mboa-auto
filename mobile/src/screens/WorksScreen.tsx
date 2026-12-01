import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenHeader } from '../components/ScreenHeader';
import { getWorkCategoryLabel } from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { userSpaceService } from '../services/userSpaceService';
import { COLORS } from '../theme/colors';
import type { WorkOrder } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Works'>;

export function WorksScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const [works, setWorks] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userSpaceService.getWorks();
      setWorks(res.works ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cycleStatus = async (item: WorkOrder) => {
    const next =
      item.progress_status === 'planned'
        ? 'in_progress'
        : item.progress_status === 'in_progress'
          ? 'done'
          : 'planned';
    await userSpaceService.updateWorkStatus(item.id, next);
    setWorks((prev) =>
      prev.map((w) => (w.id === item.id ? { ...w, progress_status: next } : w)),
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.userSpace.works} onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={works}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          onRefresh={load}
          refreshing={loading}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.cat}>{getWorkCategoryLabel(item.category)}</Text>
              <Text style={styles.title}>{item.title}</Text>
              {!!item.description && <Text style={styles.desc}>{item.description}</Text>}
              <TouchableOpacity style={styles.statusBtn} onPress={() => cycleStatus(item)}>
                <Text style={styles.statusText}>
                  {item.progress_status === 'done'
                    ? 'Terminé'
                    : item.progress_status === 'in_progress'
                      ? 'En cours'
                      : 'Planifié'}
                </Text>
              </TouchableOpacity>
            </View>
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
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
  },
  cat: { color: COLORS.orange, fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  title: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  desc: { color: COLORS.muted, fontSize: 13 },
  statusBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: { color: COLORS.text, fontSize: 12, fontWeight: '700' },
  empty: { padding: 32, alignItems: 'center' },
  emptyText: { color: COLORS.muted, fontSize: 14 },
});
