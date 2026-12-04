import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MessageCircle, MessageSquare, Phone } from 'lucide-react-native';
import { EmptyStateCard } from '../components/EmptyStateCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { formatDate, formatFcfa } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { vehicleService } from '../services/vehicleService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { Inquiry } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Inquiries'>;

export function InquiriesScreen({ navigation }: Props) {
  const { lang, t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await vehicleService.getMyInquiries();
      setInquiries(res.inquiries ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCall = (phone: string) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`).catch(() => {});
  };

  const handleWhatsApp = (item: Inquiry) => {
    const digits = item.sender_phone.replace(/\D+/g, '');
    if (!digits) return;
    const text = encodeURIComponent(
      t.inquiries.whatsappPrefill
        .replace('{name}', item.sender_name)
        .replace('{vehicle}', item.vehicle?.title ?? 'MboaAuto.cm'),
    );
    Linking.openURL(`https://wa.me/${digits}?text=${text}`).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.account.myInquiries} onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={inquiries}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10, flexGrow: 1 }}
          onRefresh={load}
          refreshing={loading}
          renderItem={({ item }) => {
            const cleanDigits = item.sender_phone.replace(/\D+/g, '');
            return (
              <View style={styles.card}>
                <View style={styles.headerRow}>
                  <Text style={styles.sender}>
                    {item.sender_name} • {item.sender_phone}
                  </Text>
                  <Text style={styles.date}>{formatDate(item.created_at, lang)}</Text>
                </View>

                {!!item.vehicle && (
                  <TouchableOpacity
                    onPress={() =>
                      navigation.navigate('VehicleDetail', { vehicleId: item.vehicle!.id })
                    }
                  >
                    <Text style={styles.vehicle}>
                      {t.inquiries.listingLabel}: {item.vehicle.title} (
                      {formatFcfa(item.vehicle.price_fcfa)})
                    </Text>
                  </TouchableOpacity>
                )}

                <View style={styles.msgBox}>
                  <Text style={styles.message}>{item.message}</Text>
                </View>

                <View style={styles.actionsRow}>
                  {!!item.sender_phone && (
                    <TouchableOpacity
                      style={styles.callBtn}
                      onPress={() => handleCall(item.sender_phone)}
                    >
                      <Phone size={14} color={colors.text} />
                      <Text style={styles.callActionText}>{t.inquiries.call}</Text>
                    </TouchableOpacity>
                  )}
                  {!!cleanDigits && (
                    <TouchableOpacity
                      style={styles.waBtn}
                      onPress={() => handleWhatsApp(item)}
                    >
                      <MessageCircle size={14} color={colors.white} />
                      <Text style={styles.actionText}>{t.inquiries.replyWhatsapp}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyStateCard
              icon={<MessageSquare size={32} color={colors.orange} />}
              title={lang === 'fr' ? 'Aucun message reçu' : 'No messages yet'}
              description={t.inquiries.empty}
              ctaLabel={lang === 'fr' ? 'Parcourir les annonces' : 'Browse listings'}
              onCtaPress={() => navigation.navigate('MainTabs', { screen: 'HomeTab' })}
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
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 8,
  },
  sender: { flex: 1, color: COLORS.heading, fontSize: 14, fontWeight: '700' as const },
  date: { color: COLORS.muted, fontSize: 11 },
  vehicle: { color: COLORS.orange, fontSize: 12, fontWeight: '600' as const },
  msgBox: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
  },
  message: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19 },
  actionsRow: { flexDirection: 'row' as const, gap: 8, marginTop: 2 },
  callBtn: {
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
  callActionText: { color: COLORS.text, fontSize: 12, fontWeight: '700' as const },
  waBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#16A34A',
  },
  actionText: { color: COLORS.white, fontSize: 12, fontWeight: '700' as const },
  empty: { padding: 32, alignItems: 'center' as const },
  emptyText: { color: COLORS.muted, fontSize: 14 },
});
