import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Bell, Car, CheckCheck } from 'lucide-react-native';
import { EmptyStateCard } from '../components/EmptyStateCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { formatDate } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useNotifications } from '../providers/NotificationsProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { UserNotification } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;

export function NotificationsScreen({ navigation }: Props) {
  const { lang, t } = useLanguage();
  const { refreshNotifications } = useNotifications();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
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
            <CheckCheck size={18} color={colors.orange} />
          </TouchableOpacity>
        }
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.orange} size="large" />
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
              onPress={() => {
                if (!item.read_at) markRead(item.id);
                const vid = Number(item.data_json?.vehicle_id);
                if (vid > 0) {
                  navigation.navigate('VehicleDetail', { vehicleId: vid });
                }
              }}
            >
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.body}>{item.body}</Text>
              <Text style={styles.date}>{formatDate(item.created_at, lang)}</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <EmptyStateCard
              icon={<Bell size={32} color={colors.orange} />}
              title={lang === 'fr' ? 'Aucune alerte pour le moment' : 'No alerts yet'}
              description={
                lang === 'fr'
                  ? 'Vos rappels d’assurance, visite technique, vignette et nouveaux devis apparaîtront ici.'
                  : 'Your insurance, inspection, vignette reminders and new quotes will appear here.'
              }
              ctaLabel={lang === 'fr' ? 'Gérer Mon Parc' : 'Manage My Park'}
              ctaIcon={<Car size={16} color={colors.white} />}
              onCtaPress={() => navigation.navigate('MainTabs', { screen: 'ParkTab' })}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  markAllBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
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
  title: { color: COLORS.heading, fontSize: 14, fontWeight: '700' as const },
  body: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19 },
  date: { color: COLORS.muted, fontSize: 11, marginTop: 2 },
});
