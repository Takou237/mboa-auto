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
import { CheckCheck } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { formatDate } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useNotifications } from '../providers/NotificationsProvider';
import { userSpaceService } from '../services/userSpaceService';
import { COLORS } from '../theme/colors';
import type { UserNotification } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;

export function NotificationsScreen({ navigation }: Props) {
  const { lang, t } = useLanguage();
  const { refreshNotifications } = useNotifications();
  const [items, setItems] = useState<UserNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userSpaceService.getNotifications();
      setItems(res.notifications ?? []);
      await refreshNotifications();
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: number) => {
    await userSpaceService.markNotificationRead(id);
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n)),
    );
    refreshNotifications();
  };

  const markAll = async () => {
    await userSpaceService.markAllNotificationsRead();
    setItems((prev) => prev.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() })));
    refreshNotifications();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t.userSpace.notifications}
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity onPress={markAll} style={styles.markAllBtn}>
            <CheckCheck size={18} color={COLORS.orange} />
          </TouchableOpacity>
        }
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          onRefresh={load}
          refreshing={loading}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, !item.read_at && styles.cardUnread]}
              onPress={() => !item.read_at && markRead(item.id)}
            >
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.body}>{item.body}</Text>
              <Text style={styles.date}>{formatDate(item.created_at, lang)}</Text>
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
  markAllBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 5,
  },
  cardUnread: {
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orangeSoft,
  },
  title: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  body: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19 },
  date: { color: COLORS.muted, fontSize: 11, marginTop: 2 },
  empty: { padding: 32, alignItems: 'center' },
  emptyText: { color: COLORS.muted, fontSize: 14 },
});
