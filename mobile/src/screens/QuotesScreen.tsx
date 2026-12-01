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
import { CheckCircle2 } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { formatDateFr, formatFcfa } from '../lib/format';
import { getWorkCategoryLabel } from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { userSpaceService } from '../services/userSpaceService';
import { COLORS } from '../theme/colors';
import type { Quote } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Quotes'>;

export function QuotesScreen({ navigation, route }: Props) {
  const { t } = useLanguage();
  const [scope, setScope] = useState<'created' | 'received'>(
    route.params?.initialScope ?? 'received',
  );
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userSpaceService.getQuotes(scope);
      setQuotes(res.quotes ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    load();
  }, [load]);

  const handleValidate = (quote: Quote) => {
    Alert.alert(
      'Valider ce devis',
      `Confirmer le devis ${quote.quote_number} (${formatFcfa(quote.total_fcfa)}) ?`,
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: 'Valider',
          onPress: async () => {
            try {
              await userSpaceService.validateQuote(quote.id, {
                work_category: quote.work_category || 'mecanique',
              });
              load();
            } catch (err) {
              Alert.alert(t.common.error, err instanceof Error ? err.message : t.common.error);
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.userSpace.quotes} onBack={() => navigation.goBack()} />

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, scope === 'received' && styles.tabActive]}
          onPress={() => setScope('received')}
        >
          <Text style={[styles.tabText, scope === 'received' && styles.tabTextActive]}>
            Reçus
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, scope === 'created' && styles.tabActive]}
          onPress={() => setScope('created')}
        >
          <Text style={[styles.tabText, scope === 'created' && styles.tabTextActive]}>
            Créés
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={quotes}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          onRefresh={load}
          refreshing={loading}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.num}>{item.quote_number}</Text>
                <Text style={styles.status}>{item.status}</Text>
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.meta}>
                {getWorkCategoryLabel(item.work_category)} • {formatDateFr(item.created_at)}
              </Text>
              <View style={styles.rowBetween}>
                <Text style={styles.total}>{formatFcfa(item.total_fcfa)}</Text>
                {scope === 'received' && item.status === 'pending_validation' && (
                  <TouchableOpacity
                    style={styles.validateBtn}
                    onPress={() => handleValidate(item)}
                  >
                    <CheckCircle2 size={14} color={COLORS.white} />
                    <Text style={styles.validateText}>Valider</Text>
                  </TouchableOpacity>
                )}
              </View>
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
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 9 },
  tabActive: { backgroundColor: COLORS.orange },
  tabText: { color: COLORS.muted, fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: COLORS.white, fontWeight: '700' },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  num: { color: COLORS.orange, fontSize: 12, fontWeight: '800' },
  status: { color: COLORS.muted, fontSize: 11, textTransform: 'uppercase', fontWeight: '700' },
  title: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  meta: { color: COLORS.muted, fontSize: 12 },
  total: { color: COLORS.white, fontSize: 16, fontWeight: '900' },
  validateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.emerald,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  validateText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  empty: { padding: 32, alignItems: 'center' },
  emptyText: { color: COLORS.muted, fontSize: 14 },
});
