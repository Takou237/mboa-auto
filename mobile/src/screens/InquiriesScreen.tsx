import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenHeader } from '../components/ScreenHeader';
import { formatDate } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { vehicleService } from '../services/vehicleService';
import { COLORS } from '../theme/colors';
import type { Inquiry } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Inquiries'>;

export function InquiriesScreen({ navigation }: Props) {
  const { lang, t } = useLanguage();
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    vehicleService
      .getMyInquiries()
      .then((res) => setInquiries(res.inquiries ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.account.myInquiries} onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={inquiries}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.sender}>
                {item.sender_name} • {item.sender_phone}
              </Text>
              {!!item.vehicle && <Text style={styles.vehicle}>{item.vehicle.title}</Text>}
              <Text style={styles.message}>{item.message}</Text>
              <Text style={styles.date}>{formatDate(item.created_at, lang)}</Text>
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
    gap: 5,
  },
  sender: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  vehicle: { color: COLORS.orange, fontSize: 12, fontWeight: '600' },
  message: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19 },
  date: { color: COLORS.muted, fontSize: 11 },
  empty: { padding: 32, alignItems: 'center' },
  emptyText: { color: COLORS.muted, fontSize: 14 },
});
