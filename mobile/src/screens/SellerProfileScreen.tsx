import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  BadgeCheck,
  Car,
  MapPin,
  MessageCircle,
  Phone,
  Wrench,
} from 'lucide-react-native';
import { SafeImage } from '../components/SafeImage';
import { ScreenHeader } from '../components/ScreenHeader';
import { VehicleCard } from '../components/VehicleCard';
import { resolveMediaUrl } from '../lib/config';
import { formatDate, formatFcfa, formatWhatsAppDigits } from '../lib/format';
import { appAlert } from '../providers/AlertProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import { vehicleService } from '../services/vehicleService';
import { sparePartService } from '../services/sparePartService';
import type { RootStackParamList } from '../navigation/types';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { SellerProfileResponse } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'SellerProfile'>;

export function SellerProfileScreen({ navigation, route }: Props) {
  const { userId, initialName, initialSeller } = route.params;
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  const [data, setData] = useState<SellerProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'all' | 'vehicles' | 'parts'>('all');

  const load = useCallback(async () => {
    try {
      setError(null);
      const res = await userSpaceService.getSellerProfile(userId);
      setData(res);
    } catch (err) {
      // Fallback if remote backend hasn't deployed /v1/sellers/{user} yet
      try {
        const [vRes, pRes] = await Promise.all([
          vehicleService.search({ user_id: String(userId) } as never, 1, 50).catch(() => ({ data: [] })),
          sparePartService.search({}, 1, 50).catch(() => ({ data: [] })),
        ]);
        const vehicles = (vRes.data ?? []).filter((v) => v.user_id === userId);
        const spareParts = (pRes.data ?? []).filter((p) => p.user_id === userId);
        const sampleUser = vehicles[0]?.user ?? spareParts[0]?.user;
        if (initialSeller || sampleUser || vehicles.length > 0 || spareParts.length > 0) {
          setData({
            seller: {
              id: userId,
              name: initialSeller?.name ?? sampleUser?.name ?? initialName ?? 'Vendeur',
              company_name: initialSeller?.company_name ?? sampleUser?.company_name ?? null,
              account_type: initialSeller?.account_type ?? sampleUser?.account_type ?? null,
              city: initialSeller?.city ?? sampleUser?.city ?? null,
              phone: initialSeller?.phone ?? sampleUser?.phone ?? null,
              whatsapp_number: initialSeller?.whatsapp_number ?? sampleUser?.whatsapp_number ?? null,
              is_verified: Boolean(initialSeller?.is_verified ?? sampleUser?.is_verified),
              is_garage: Boolean(initialSeller?.is_garage),
              garage_specialties: initialSeller?.garage_specialties ?? null,
              garage_address: initialSeller?.garage_address ?? null,
              garage_description: initialSeller?.garage_description ?? null,
              garage_photo_path: initialSeller?.garage_photo_path ?? null,
              created_at: initialSeller?.created_at ?? null,
            },
            vehicles,
            spare_parts: spareParts,
            stats: {
              vehicles_count: vehicles.length,
              spare_parts_count: spareParts.length,
              total_listings: vehicles.length + spareParts.length,
            },
          });
        } else {
          setError(err instanceof Error ? err.message : 'Erreur de chargement');
        }
      } catch {
        setError(err instanceof Error ? err.message : 'Erreur de chargement');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId, initialName, initialSeller]);

  useEffect(() => {
    load();
  }, [load]);

  const seller = data?.seller;
  const displayName =
    seller?.company_name || seller?.name || initialName || (lang === 'fr' ? 'Vendeur' : 'Seller');

  const handleWhatsApp = () => {
    const digits = formatWhatsAppDigits(seller?.whatsapp_number || seller?.phone);
    if (!digits) {
      appAlert('WhatsApp', lang === 'fr' ? 'Numéro WhatsApp indisponible.' : 'WhatsApp number unavailable.');
      return;
    }
    const text = encodeURIComponent(
      lang === 'fr'
        ? `Bonjour ${displayName}, je vous contacte depuis votre profil MboaAuto.`
        : `Hello ${displayName}, I am contacting you from your MboaAuto profile.`,
    );
    Linking.openURL(`https://wa.me/${digits}?text=${text}`).catch(() => {});
  };

  const handleCall = () => {
    const raw = seller?.phone || seller?.whatsapp_number;
    if (!raw) {
      appAlert(lang === 'fr' ? 'Téléphone' : 'Phone', lang === 'fr' ? 'Numéro indisponible.' : 'Number unavailable.');
      return;
    }
    Linking.openURL(`tel:${raw}`).catch(() => {});
  };

  const vehicles = data?.vehicles ?? [];
  const spareParts = data?.spare_parts ?? [];
  const totalCount = vehicles.length + spareParts.length;

  const accountLabel =
    seller?.is_garage
      ? lang === 'fr'
        ? 'Garage partenaire'
        : 'Partner garage'
      : seller?.account_type === 'concessionnaire' || seller?.account_type === 'pro'
      ? lang === 'fr'
        ? 'Concessionnaire'
        : 'Dealer'
      : lang === 'fr'
      ? 'Particulier'
      : 'Private seller';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={displayName}
        subtitle={
          data
            ? `${totalCount} ${lang === 'fr' ? (totalCount > 1 ? 'annonces actives' : 'annonce active') : 'active listings'}`
            : undefined
        }
        onBack={() => navigation.goBack()}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.orange} />
        </View>
      ) : error || !seller ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error || (lang === 'fr' ? 'Vendeur introuvable' : 'Seller not found')}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={load}>
            <Text style={styles.retryBtnText}>{lang === 'fr' ? 'Réessayer' : 'Retry'}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 16) + 24 }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load();
              }}
              tintColor={colors.orange}
            />
          }
        >
          {/* Seller Header Card */}
          <View style={styles.profileCard}>
            <View style={styles.profileTop}>
              {seller.garage_photo_path ? (
                <SafeImage
                  uri={resolveMediaUrl(seller.garage_photo_path)}
                  style={styles.avatarImg}
                />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarInitial}>
                    {displayName.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}

              <View style={{ flex: 1, gap: 4 }}>
                <View style={styles.nameRow}>
                  <Text style={styles.sellerName} numberOfLines={2}>
                    {displayName}
                  </Text>
                  {seller.is_verified && <BadgeCheck size={18} color="#10B981" />}
                </View>

                <Text style={styles.accountMeta}>
                  {accountLabel}
                  {seller.created_at
                    ? ` • ${lang === 'fr' ? 'Membre depuis' : 'Member since'} ${formatDate(seller.created_at, lang)}`
                    : ''}
                </Text>

                {!!(seller.city || seller.garage_address) && (
                  <View style={styles.locRow}>
                    <MapPin size={13} color={colors.orange} />
                    <Text style={styles.locText} numberOfLines={2}>
                      {[seller.city, seller.garage_address].filter(Boolean).join(' — ')}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {!!seller.garage_description && (
              <Text style={styles.bio}>{seller.garage_description}</Text>
            )}

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{vehicles.length}</Text>
                <Text style={styles.statLabel}>
                  {lang === 'fr' ? 'Véhicules' : 'Vehicles'}
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{spareParts.length}</Text>
                <Text style={styles.statLabel}>
                  {lang === 'fr' ? 'Pièces' : 'Parts'}
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{totalCount}</Text>
                <Text style={styles.statLabel}>
                  {lang === 'fr' ? 'Total' : 'Total'}
                </Text>
              </View>
            </View>

            <View style={styles.contactRow}>
              {!!(seller.whatsapp_number || seller.phone) && (
                <TouchableOpacity style={styles.whatsappBtn} onPress={handleWhatsApp}>
                  <MessageCircle size={16} color={colors.white} />
                  <Text style={styles.contactBtnText}>WhatsApp</Text>
                </TouchableOpacity>
              )}
              {!!(seller.phone || seller.whatsapp_number) && (
                <TouchableOpacity style={styles.callBtn} onPress={handleCall}>
                  <Phone size={16} color={colors.white} />
                  <Text style={styles.contactBtnText}>
                    {lang === 'fr' ? 'Appeler' : 'Call'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {seller.is_garage && (
              <TouchableOpacity
                style={styles.garageLinkBtn}
                onPress={() => navigation.navigate('GarageDetail', { garageId: seller.id })}
              >
                <Wrench size={15} color={colors.orange} />
                <Text style={styles.garageLinkText}>
                  {lang === 'fr' ? 'Voir la fiche du garage & services' : 'View garage services & details'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Filter Tabs */}
          <View style={styles.tabsRow}>
            {(
              [
                { key: 'all' as const, label: `${lang === 'fr' ? 'Toutes' : 'All'} (${totalCount})` },
                { key: 'vehicles' as const, label: `${lang === 'fr' ? 'Véhicules' : 'Vehicles'} (${vehicles.length})` },
                { key: 'parts' as const, label: `${lang === 'fr' ? 'Pièces' : 'Parts'} (${spareParts.length})` },
              ]
            ).map((item) => {
              const active = tab === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  style={[styles.tabPill, active && styles.tabPillActive]}
                  onPress={() => setTab(item.key)}
                >
                  <Text style={[styles.tabPillText, active && styles.tabPillTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Listings */}
          {totalCount === 0 ? (
            <View style={styles.emptyBox}>
              <Car size={32} color={colors.muted} />
              <Text style={styles.emptyText}>
                {lang === 'fr'
                  ? 'Aucune annonce active pour ce vendeur.'
                  : 'No active listings for this seller.'}
              </Text>
            </View>
          ) : (
            <View style={styles.listingsWrap}>
              {(tab === 'all' || tab === 'vehicles') &&
                vehicles.map((v) => (
                  <VehicleCard
                    key={`v-${v.id}`}
                    vehicle={v}
                    onPress={() => navigation.navigate('VehicleDetail', { vehicleId: v.id })}
                    onAuthRequired={() => navigation.navigate('Login')}
                  />
                ))}

              {(tab === 'all' || tab === 'parts') &&
                spareParts.map((part) => (
                  <TouchableOpacity
                    key={`p-${part.id}`}
                    style={styles.partCard}
                    onPress={() => navigation.navigate('SparePartDetail', { sparePartId: part.id })}
                  >
                    <SafeImage
                      uri={resolveMediaUrl(part.image_url)}
                      style={styles.partImg}
                    />
                    <View style={{ flex: 1, gap: 4, justifyContent: 'center' }}>
                      <Text style={styles.partTitle} numberOfLines={2}>
                        {part.title}
                      </Text>
                      <Text style={styles.partMeta}>
                        {part.manufacturer || 'OEM'} • {part.city}
                      </Text>
                      <Text style={styles.partPrice}>{formatFcfa(part.price_fcfa)}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
    scroll: { padding: 16, gap: 14 },
    errorText: { color: colors.textSecondary, fontSize: 14, textAlign: 'center' },
    retryBtn: {
      backgroundColor: colors.orange,
      paddingHorizontal: 18,
      paddingVertical: 10,
      borderRadius: 10,
    },
    retryBtnText: { color: colors.white, fontWeight: '700', fontSize: 13 },
    profileCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 12,
    },
    profileTop: { flexDirection: 'row', gap: 12, alignItems: 'center' },
    avatarImg: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.inputBg },
    avatarFallback: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.orangeSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitial: { color: colors.orange, fontSize: 24, fontWeight: '800' },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    sellerName: { color: colors.heading, fontSize: 17, fontWeight: '800', flexShrink: 1 },
    accountMeta: { color: colors.muted, fontSize: 12 },
    locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    locText: { color: colors.textSecondary, fontSize: 12, flex: 1 },
    bio: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
    statsRow: {
      flexDirection: 'row',
      gap: 8,
      paddingTop: 6,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    statBox: {
      flex: 1,
      backgroundColor: colors.inputBg,
      borderRadius: 10,
      paddingVertical: 8,
      alignItems: 'center',
    },
    statValue: { color: colors.heading, fontSize: 16, fontWeight: '800' },
    statLabel: { color: colors.muted, fontSize: 11, fontWeight: '600' },
    contactRow: { flexDirection: 'row', gap: 10 },
    whatsappBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: '#16A34A',
      borderRadius: 11,
      paddingVertical: 11,
    },
    callBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.orange,
      borderRadius: 11,
      paddingVertical: 11,
    },
    contactBtnText: { color: colors.white, fontSize: 13, fontWeight: '700' },
    garageLinkBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.orangeSoft,
      borderWidth: 1,
      borderColor: colors.orange,
      borderRadius: 10,
      paddingVertical: 9,
    },
    garageLinkText: { color: colors.orange, fontSize: 13, fontWeight: '700' },
    tabsRow: { flexDirection: 'row', gap: 8 },
    tabPill: {
      flex: 1,
      paddingVertical: 9,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      alignItems: 'center',
    },
    tabPillActive: {
      backgroundColor: colors.orangeSoft,
      borderColor: colors.orange,
    },
    tabPillText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
    tabPillTextActive: { color: colors.orange },
    listingsWrap: { gap: 10 },
    emptyBox: {
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 28,
      alignItems: 'center',
      gap: 10,
    },
    emptyText: { color: colors.muted, fontSize: 13, textAlign: 'center' },
    partCard: {
      flexDirection: 'row',
      gap: 12,
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 10,
    },
    partImg: { width: 92, height: 76, borderRadius: 10, backgroundColor: colors.inputBg },
    partTitle: { color: colors.heading, fontSize: 14, fontWeight: '700' },
    partMeta: { color: colors.muted, fontSize: 12 },
    partPrice: { color: colors.orange, fontSize: 14, fontWeight: '800' },
  });
