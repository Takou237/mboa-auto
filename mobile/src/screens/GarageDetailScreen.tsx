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
  Car,
  Clock,
  ExternalLink,
  FileText,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Wrench,
} from 'lucide-react-native';
import { GarageQuoteModal } from '../components/GarageQuoteModal';
import { SafeImage } from '../components/SafeImage';
import { ScreenHeader } from '../components/ScreenHeader';
import { resolveMediaUrl } from '../lib/config';
import { formatWhatsAppDigits } from '../lib/format';
import { getGarageVehicleTypeLabel, getWorkCategoryLabel } from '../lib/userSpace';
import { appAlert } from '../providers/AlertProvider';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import { vehicleService } from '../services/vehicleService';
import { sparePartService } from '../services/sparePartService';
import type { RootStackParamList } from '../navigation/types';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { GarageDetailResponse, GaragePartner, ParkVehicle } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'GarageDetail'>;

export function GarageDetailScreen({ navigation, route }: Props) {
  const { garageId, initialGarage } = route.params;
  const { token } = useAuth();
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  const [garage, setGarage] = useState<GaragePartner | null>(initialGarage ?? null);
  const [stats, setStats] = useState<GarageDetailResponse['stats'] | null>(null);
  const [parkVehicles, setParkVehicles] = useState<ParkVehicle[]>([]);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [loading, setLoading] = useState(!initialGarage);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [res, pRes] = await Promise.all([
        userSpaceService.getGarageDetail(garageId),
        token
          ? userSpaceService.getParkVehicles().catch(() => ({ vehicles: [] }))
          : Promise.resolve({ vehicles: [] }),
      ]);
      setGarage(res.garage);
      setStats(res.stats);
      setParkVehicles(pRes.vehicles || []);
    } catch (err) {
      if (initialGarage) {
        setGarage(initialGarage);
        try {
          const [vRes, pRes] = await Promise.all([
            vehicleService.search({}, 1, 50).catch(() => ({ data: [] })),
            sparePartService.search({}, 1, 50).catch(() => ({ data: [] })),
          ]);
          setStats({
            vehicles_count: (vRes.data ?? []).filter((v) => v.user_id === garageId).length,
            spare_parts_count: (pRes.data ?? []).filter((p) => p.user_id === garageId).length,
          });
        } catch {
          // ignore
        }
      } else {
        setError(err instanceof Error ? err.message : 'Erreur de chargement');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [garageId, initialGarage, token]);

  useEffect(() => {
    load();
  }, [load]);

  const title = garage?.company_name || garage?.name || (lang === 'fr' ? 'Garage' : 'Garage');
  const specialties = garage?.specialties ?? garage?.garage_specialties ?? [];
  const vehicleTypes = garage?.vehicle_types ?? [];
  const fullLocation = [
    garage?.address || garage?.garage_address,
    garage?.city,
    'Cameroun',
  ]
    .filter(Boolean)
    .join(', ');

  const openMaps = () => {
    const hasCoords = garage?.latitude != null && garage?.longitude != null;
    if (!hasCoords && !fullLocation) return;
    const query = hasCoords
      ? `${garage!.latitude},${garage!.longitude}`
      : encodeURIComponent(fullLocation);
    const url = `https://www.google.com/maps/search/?api=1&query=${query}`;
    Linking.openURL(url).catch(() => {});
  };

  const handleOpenQuote = () => {
    if (!token) {
      appAlert(
        lang === 'fr' ? 'Connexion requise' : 'Login required',
        lang === 'fr'
          ? 'Connectez-vous pour demander un devis à ce garage.'
          : 'Sign in to request a quote from this garage.',
        [
          { text: lang === 'fr' ? 'Annuler' : 'Cancel', style: 'cancel' },
          { text: lang === 'fr' ? 'Se connecter' : 'Sign in', onPress: () => navigation.navigate('Login') },
        ],
      );
      return;
    }
    setQuoteModalOpen(true);
  };

  const handleWhatsApp = () => {
    const digits = formatWhatsAppDigits(garage?.whatsapp_number || garage?.phone);
    if (!digits) {
      appAlert('WhatsApp', lang === 'fr' ? 'Numéro WhatsApp indisponible.' : 'WhatsApp number unavailable.');
      return;
    }
    const text = encodeURIComponent(
      lang === 'fr'
        ? `Bonjour ${title}, je souhaite prendre des informations / rendez-vous depuis MboaAuto.`
        : `Hello ${title}, I would like more information / to book an appointment from MboaAuto.`,
    );
    Linking.openURL(`https://wa.me/${digits}?text=${text}`).catch(() => {});
  };

  const handleCall = () => {
    const raw = garage?.phone || garage?.whatsapp_number;
    if (!raw) {
      appAlert(lang === 'fr' ? 'Téléphone' : 'Phone', lang === 'fr' ? 'Numéro indisponible.' : 'Number unavailable.');
      return;
    }
    Linking.openURL(`tel:${raw}`).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={title}
        subtitle={garage?.city || undefined}
        onBack={() => navigation.goBack()}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.orange} />
        </View>
      ) : error || !garage ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error || (lang === 'fr' ? 'Garage introuvable' : 'Garage not found')}</Text>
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
          {/* Banner / Photo */}
          {garage.garage_photo_path ? (
            <SafeImage
              uri={resolveMediaUrl(garage.garage_photo_path)}
              style={styles.bannerImg}
            />
          ) : (
            <View style={styles.bannerPlaceholder}>
              <Wrench size={38} color={colors.orange} />
              <Text style={styles.bannerPlaceholderText}>
                {lang === 'fr' ? 'Garage partenaire MboaAuto' : 'MboaAuto Partner Garage'}
              </Text>
            </View>
          )}

          {/* Main Info Card */}
          <View style={styles.card}>
            <View style={styles.nameRow}>
              <Text style={styles.garageName}>{title}</Text>
              {garage.is_verified && (
                <View style={styles.verifiedBadge}>
                  <ShieldCheck size={14} color={colors.emerald} />
                  <Text style={styles.verifiedText}>
                    {lang === 'fr' ? 'Vérifié' : 'Verified'}
                  </Text>
                </View>
              )}
            </View>

            {(garage.description || garage.garage_description) ? (
              <Text style={styles.description}>{garage.description || garage.garage_description}</Text>
            ) : (
              <Text style={styles.mutedText}>
                {lang === 'fr'
                  ? 'Atelier automobile partenaire MboaAuto à votre service.'
                  : 'MboaAuto partner automotive workshop at your service.'}
              </Text>
            )}

            {!!garage.opening_hours && (
              <View style={styles.hoursRow}>
                <Clock size={14} color={colors.orange} />
                <Text style={styles.hoursText}>{garage.opening_hours}</Text>
              </View>
            )}

            <View style={styles.contactRow}>
              {!!(garage.whatsapp_number || garage.phone) && (
                <TouchableOpacity style={styles.waBtn} onPress={handleWhatsApp}>
                  <MessageCircle size={16} color={colors.white} />
                  <Text style={styles.contactBtnText}>WhatsApp</Text>
                </TouchableOpacity>
              )}
              {!!(garage.phone || garage.whatsapp_number) && (
                <TouchableOpacity style={styles.callBtn} onPress={handleCall}>
                  <Phone size={16} color={colors.white} />
                  <Text style={styles.contactBtnText}>
                    {lang === 'fr' ? 'Appeler' : 'Call'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity style={styles.quoteBtn} onPress={handleOpenQuote}>
              <FileText size={16} color={colors.orange} />
              <Text style={styles.quoteBtnText}>
                {lang === 'fr' ? 'Demander un devis' : 'Request a quote'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Services Offered */}
          <View style={styles.card}>
            <View style={styles.sectionHeaderRow}>
              <Wrench size={17} color={colors.orange} />
              <Text style={styles.sectionTitle}>
                {lang === 'fr' ? 'Services offerts' : 'Services offered'}
              </Text>
            </View>

            {specialties.length === 0 ? (
              <Text style={styles.mutedText}>
                {lang === 'fr'
                  ? 'Mécanique générale, entretien et diagnostic.'
                  : 'General mechanics, maintenance and diagnostics.'}
              </Text>
            ) : (
              <View style={styles.servicesWrap}>
                {specialties.map((spec) => (
                  <View key={spec} style={styles.serviceChip}>
                    <Text style={styles.serviceChipText}>
                      {getWorkCategoryLabel(spec, lang)}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {vehicleTypes.length > 0 && (
              <View style={styles.vehicleTypesSection}>
                <Text style={styles.subLabel}>
                  {lang === 'fr' ? 'Types de véhicules pris en charge' : 'Supported vehicle types'}
                </Text>
                <View style={styles.servicesWrap}>
                  {vehicleTypes.map((vt) => (
                    <View key={vt} style={styles.vehicleTypeChip}>
                      <Text style={styles.vehicleTypeChipText}>
                        {getGarageVehicleTypeLabel(vt, lang)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>

          {/* Location */}
          <View style={styles.card}>
            <View style={styles.sectionHeaderRow}>
              <MapPin size={17} color={colors.orange} />
              <Text style={styles.sectionTitle}>
                {lang === 'fr' ? 'Localisation' : 'Location'}
              </Text>
            </View>

            <View style={styles.locationBlock}>
              <Text style={styles.cityText}>{garage.city}</Text>
              {!!(garage.address || garage.garage_address) && (
                <Text style={styles.addressText}>{garage.address || garage.garage_address}</Text>
              )}
              {garage.latitude != null && garage.longitude != null && (
                <Text style={styles.mutedText}>
                  GPS : {garage.latitude.toFixed(5)}, {garage.longitude.toFixed(5)}
                </Text>
              )}
            </View>

            {(!!fullLocation || (garage.latitude != null && garage.longitude != null)) && (
              <TouchableOpacity style={styles.mapBtn} onPress={openMaps}>
                <ExternalLink size={15} color={colors.orange} />
                <Text style={styles.mapBtnText}>
                  {lang === 'fr' ? 'Ouvrir dans Google Maps' : 'Open in Google Maps'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Seller listings link if garage also has vehicles or spare parts */}
          {!!stats && stats.vehicles_count + stats.spare_parts_count > 0 && (
            <TouchableOpacity
              style={styles.listingsCard}
              onPress={() =>
                navigation.navigate('SellerProfile', {
                  userId: garage.user_id ?? garage.id,
                  initialName: title,
                })
              }
            >
              <Car size={18} color={colors.orange} />
              <View style={{ flex: 1 }}>
                <Text style={styles.listingsTitle}>
                  {lang === 'fr' ? 'Annonces de ce garage' : 'Listings from this garage'}
                </Text>
                <Text style={styles.listingsSub}>
                  {stats.vehicles_count} {lang === 'fr' ? 'véhicules' : 'vehicles'} • {stats.spare_parts_count}{' '}
                  {lang === 'fr' ? 'pièces détachées' : 'spare parts'}
                </Text>
              </View>
              <ExternalLink size={16} color={colors.muted} />
            </TouchableOpacity>
          )}
        </ScrollView>
      )}

      <GarageQuoteModal
        garage={quoteModalOpen ? garage : null}
        parkVehicles={parkVehicles}
        onClose={() => setQuoteModalOpen(false)}
      />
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
    bannerImg: {
      width: '100%',
      height: 190,
      borderRadius: 16,
      backgroundColor: colors.inputBg,
    },
    bannerPlaceholder: {
      width: '100%',
      height: 150,
      borderRadius: 16,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    bannerPlaceholderText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 12,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    garageName: { color: colors.heading, fontSize: 18, fontWeight: '800', flex: 1 },
    verifiedBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: 'rgba(16, 185, 129, 0.12)',
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 999,
    },
    verifiedText: { color: colors.emerald, fontSize: 11, fontWeight: '700' },
    description: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },
    mutedText: { color: colors.muted, fontSize: 13 },
    contactRow: { flexDirection: 'row', gap: 10, marginTop: 2 },
    waBtn: {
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
    hoursRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    hoursText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
    quoteBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.orangeSoft,
      borderWidth: 1,
      borderColor: colors.orange,
      borderRadius: 11,
      paddingVertical: 11,
    },
    quoteBtnText: { color: colors.orange, fontSize: 13, fontWeight: '800' },
    vehicleTypesSection: { gap: 8, marginTop: 4 },
    subLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
    vehicleTypeChip: {
      backgroundColor: colors.inputBg,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
    },
    vehicleTypeChipText: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' },
    sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    sectionTitle: { color: colors.heading, fontSize: 15, fontWeight: '800' },
    servicesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    serviceChip: {
      backgroundColor: colors.orangeSoft,
      borderWidth: 1,
      borderColor: colors.orange,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 999,
    },
    serviceChipText: { color: colors.orange, fontSize: 12, fontWeight: '700' },
    locationBlock: { gap: 4 },
    cityText: { color: colors.heading, fontSize: 14, fontWeight: '700' },
    addressText: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
    mapBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.inputBg,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingVertical: 10,
    },
    mapBtnText: { color: colors.orange, fontSize: 13, fontWeight: '700' },
    listingsCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
    },
    listingsTitle: { color: colors.heading, fontSize: 14, fontWeight: '700' },
    listingsSub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  });
