import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Calendar,
  Clock,
  FileText,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Search,
  ShieldCheck,
  Wrench,
} from 'lucide-react-native';
import { DatePickerField } from '../components/DatePickerField';
import { GarageQuoteModal } from '../components/GarageQuoteModal';
import { ScreenHeader } from '../components/ScreenHeader';
import { FormModal } from '../components/FormModal';
import { SafeImage } from '../components/SafeImage';
import { ScopedSearchBar } from '../components/ScopedSearchBar';
import { resolveMediaUrl } from '../lib/config';
import { formatDate } from '../lib/format';
import {
  GARAGE_VEHICLE_TYPES,
  getGarageVehicleTypeLabel,
  getWorkCategoryLabel,
  WORK_CATEGORIES,
} from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { GarageAppointment, GaragePartner, ParkVehicle } from '../types';
import { appAlert } from '../providers/AlertProvider';

type Props = {
  navigation: NativeStackScreenProps<RootStackParamList, 'Garages'>['navigation'];
};
type TabMode = 'garages' | 'appointments';

const CITIES = ['', 'Douala', 'Yaoundé', 'Bafoussam', 'Garoua', 'Bamenda', 'Limbé', 'Kribi'];

export function GaragesScreen({ navigation }: Props) {
  const { token, user } = useAuth();
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [tab, setTab] = useState<TabMode>('garages');
  const [garages, setGarages] = useState<GaragePartner[]>([]);
  const [appointments, setAppointments] = useState<GarageAppointment[]>([]);
  const [parkVehicles, setParkVehicles] = useState<ParkVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQ, setSearchQ] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('');
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState('');

  // Quote modal
  const [quoteGarage, setQuoteGarage] = useState<GaragePartner | null>(null);

  // Booking modal
  const [bookingGarage, setBookingGarage] = useState<GaragePartner | null>(null);
  const [specialty, setSpecialty] = useState('Révision & Vidange');
  const [selectedParkId, setSelectedParkId] = useState<number | null>(null);
  const [preferredDate, setPreferredDate] = useState(() =>
    new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [gRes, aRes, pRes] = await Promise.all([
        userSpaceService.getGarages({
          city: cityFilter || undefined,
          q: searchQ.trim() || undefined,
          specialty: specialtyFilter || undefined,
          vehicle_type: vehicleTypeFilter || undefined,
        }),
        token
          ? userSpaceService.getAppointments().catch(() => ({ appointments: [] }))
          : Promise.resolve({ appointments: [] }),
        token
          ? userSpaceService.getParkVehicles().catch(() => ({ vehicles: [] }))
          : Promise.resolve({ vehicles: [] }),
      ]);
      setGarages(gRes.garages || []);
      setAppointments(aRes.appointments || []);
      setParkVehicles(pRes.vehicles || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [cityFilter, searchQ, specialtyFilter, vehicleTypeFilter, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openGarageMaps = (garage: GaragePartner) => {
    const hasCoords = garage.latitude != null && garage.longitude != null;
    const loc = [garage.address || garage.garage_address, garage.city, 'Cameroun']
      .filter(Boolean)
      .join(', ');
    if (!hasCoords && !loc) return;
    const query = hasCoords
      ? `${garage.latitude},${garage.longitude}`
      : encodeURIComponent(loc);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`).catch(() => {});
  };

  const openQuoteModal = (garage: GaragePartner) => {
    if (!token) {
      appAlert(t.common.loginRequired, 'Connectez-vous pour demander un devis.', [
        { text: t.common.cancel, style: 'cancel' },
        { text: t.auth.signIn, onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    setQuoteGarage(garage);
  };

  const handleUpdateAppointmentStatus = async (
    id: number,
    status: 'confirmed' | 'completed' | 'cancelled',
  ) => {
    try {
      await userSpaceService.updateAppointmentStatus(id, status);
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status } : a)),
      );
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    }
  };

  const openBooking = (garage: GaragePartner) => {
    if (!token) {
      appAlert(t.common.loginRequired, 'Connectez-vous pour prendre rendez-vous.', [
        { text: t.common.cancel, style: 'cancel' },
        { text: t.auth.signIn, onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    setBookingGarage(garage);
    setSpecialty(garage.garage_specialties?.[0] || 'Révision & Vidange');
    setSelectedParkId(parkVehicles[0]?.id ?? null);
    setMessage('');
  };

  const handleBook = async () => {
    if (!bookingGarage || !preferredDate.trim()) return;
    setSubmitting(true);
    try {
      const res = await userSpaceService.createAppointment({
        garage_id: bookingGarage.id,
        park_vehicle_id: selectedParkId,
        specialty: specialty.trim() || 'Entretien général',
        preferred_date: preferredDate.trim(),
        message: message.trim() || `Client: ${user?.name || ''} (${user?.phone || ''})`,
      });
      setAppointments((prev) => [res.appointment, ...prev]);
      setBookingGarage(null);
      setTab('appointments');
      appAlert(t.common.success, 'Rendez-vous envoyé au garage.');
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelAppointment = (id: number) => {
    appAlert('Annuler le rendez-vous', 'Confirmer l’annulation de ce rendez-vous ?', [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: 'Annuler le RDV',
        style: 'destructive',
        onPress: async () => {
          try {
            await userSpaceService.updateAppointmentStatus(id, 'cancelled');
            setAppointments((prev) =>
              prev.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a)),
            );
          } catch (err) {
            appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
          }
        },
      },
    ]);
  };

  const statusMeta = useMemo(
    () => ({
      pending: { label: 'En attente', bg: colors.amberSoft, color: colors.amber },
      confirmed: { label: 'Confirmé', bg: colors.emeraldSoft, color: colors.emerald },
      completed: { label: 'Terminé', bg: colors.purpleSoft, color: colors.purple },
      cancelled: { label: 'Annulé', bg: colors.redSoft, color: colors.red },
    }),
    [colors],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Garages & Rendez-vous"
        subtitle="Réseau de garages partenaires MboaAuto"
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
        rightElement={
          <TouchableOpacity
            style={styles.myGaragesBtn}
            onPress={() => navigation.navigate(token ? 'MyGarages' : 'Login')}
          >
            <Wrench size={14} color={colors.orange} />
            <Text style={styles.myGaragesBtnText}>Mes garages</Text>
          </TouchableOpacity>
        }
      />

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'garages' && styles.tabBtnActive]}
          onPress={() => setTab('garages')}
        >
          <Text style={[styles.tabText, tab === 'garages' && styles.tabTextActive]}>
            Garages ({garages.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'appointments' && styles.tabBtnActive]}
          onPress={() => setTab('appointments')}
        >
          <Text style={[styles.tabText, tab === 'appointments' && styles.tabTextActive]}>
            Mes RDV ({appointments.length})
          </Text>
        </TouchableOpacity>
      </View>

      {tab === 'garages' ? (
        <>
          <View style={styles.filterBox}>
            <ScopedSearchBar
              scope="garages"
              value={searchQ}
              onChangeText={setSearchQ}
              onMoreDetailsPress={() =>
                navigation.navigate('DetailedSearch', {
                  focusSearch: true,
                  focusNonce: Date.now(),
                })
              }
              criteriaContent={
                <>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.citiesRow}
                  >
                    {CITIES.map((c) => {
                      const active = cityFilter === c;
                      return (
                        <TouchableOpacity
                          key={c || 'all'}
                          style={[styles.cityPill, active && styles.cityPillActive]}
                          onPress={() => setCityFilter(c)}
                        >
                          <Text style={[styles.cityText, active && styles.cityTextActive]}>
                            {c || 'Toutes villes'}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.citiesRow}
                  >
                    <TouchableOpacity
                      style={[styles.cityPill, vehicleTypeFilter === '' && styles.cityPillActive]}
                      onPress={() => setVehicleTypeFilter('')}
                    >
                      <Text style={[styles.cityText, vehicleTypeFilter === '' && styles.cityTextActive]}>
                        Tous véhicules
                      </Text>
                    </TouchableOpacity>
                    {GARAGE_VEHICLE_TYPES.map((vt) => {
                      const active = vehicleTypeFilter === vt.value;
                      return (
                        <TouchableOpacity
                          key={vt.value}
                          style={[styles.cityPill, active && styles.cityPillActive]}
                          onPress={() => setVehicleTypeFilter(active ? '' : vt.value)}
                        >
                          <Text style={[styles.cityText, active && styles.cityTextActive]}>
                            {vt.label_fr}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.citiesRow}
                  >
                    <TouchableOpacity
                      style={[styles.cityPill, specialtyFilter === '' && styles.cityPillActive]}
                      onPress={() => setSpecialtyFilter('')}
                    >
                      <Text style={[styles.cityText, specialtyFilter === '' && styles.cityTextActive]}>
                        Toutes spécialités
                      </Text>
                    </TouchableOpacity>
                    {WORK_CATEGORIES.map((sp) => {
                      const active = specialtyFilter === sp.value;
                      return (
                        <TouchableOpacity
                          key={sp.value}
                          style={[styles.cityPill, active && styles.cityPillActive]}
                          onPress={() => setSpecialtyFilter(active ? '' : sp.value)}
                        >
                          <Text style={[styles.cityText, active && styles.cityTextActive]}>
                            {sp.label_fr}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </>
              }
            />
          </View>

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator color={colors.orange} size="large" />
            </View>
          ) : (
            <FlatList
              data={garages}
              keyExtractor={(item) => String(item.id)}
              contentContainerStyle={styles.listContent}
              onRefresh={loadData}
              refreshing={loading}
              ListEmptyComponent={
                <View style={styles.emptyBox}>
                  <Wrench size={34} color={colors.muted} />
                  <Text style={styles.emptyText}>Aucun garage trouvé.</Text>
                </View>
              }
              renderItem={({ item }) => (
                <View style={styles.card}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() =>
                      navigation.navigate('GarageDetail', {
                        garageId: item.id,
                        initialGarage: item,
                      })
                    }
                  >
                    <View style={styles.cardTop}>
                      {item.garage_photo_path ? (
                        <SafeImage
                          uri={resolveMediaUrl(item.garage_photo_path)}
                          style={styles.garageImg}
                        />
                      ) : (
                        <View style={[styles.garageImg, styles.garageImgPlaceholder]}>
                          <Wrench size={22} color={colors.orange} />
                        </View>
                      )}
                      <View style={{ flex: 1, gap: 4 }}>
                        <View style={styles.nameRow}>
                          <Text style={styles.garageName} numberOfLines={1}>
                            {item.company_name || item.name}
                          </Text>
                          {item.is_verified && <ShieldCheck size={15} color={colors.emerald} />}
                        </View>
                        <View style={styles.locRow}>
                          <MapPin size={13} color={colors.orange} />
                          <Text style={styles.locText} numberOfLines={1}>
                            {item.city}
                            {item.garage_address ? ` · ${item.garage_address}` : ''}
                          </Text>
                        </View>
                        {!!(item.specialties?.length || item.garage_specialties?.length) && (
                          <View style={styles.specsWrap}>
                            {(item.specialties ?? item.garage_specialties ?? []).slice(0, 3).map((sp) => (
                              <View key={sp} style={styles.specTag}>
                                <Text style={styles.specTagText}>{getWorkCategoryLabel(sp)}</Text>
                              </View>
                            ))}
                          </View>
                        )}
                        {!!item.vehicle_types?.length && (
                          <View style={styles.specsWrap}>
                            {item.vehicle_types.map((vt) => (
                              <View key={vt} style={styles.vTypeTag}>
                                <Text style={styles.vTypeTagText}>
                                  {getGarageVehicleTypeLabel(vt)}
                                </Text>
                              </View>
                            ))}
                          </View>
                        )}
                        {!!item.opening_hours && (
                          <View style={styles.locRow}>
                            <Clock size={12} color={colors.muted} />
                            <Text style={styles.locText} numberOfLines={1}>
                              {item.opening_hours}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>

                    {!!(item.description || item.garage_description) && (
                      <Text style={[styles.desc, { marginTop: 8 }]} numberOfLines={2}>
                        {item.description || item.garage_description}
                      </Text>
                    )}
                    <Text style={{ color: colors.orange, fontSize: 12, fontWeight: '700', marginTop: 6 }}>
                      Voir les détails & services →
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      style={styles.bookBtn}
                      onPress={() => openBooking(item)}
                    >
                      <Calendar size={14} color={colors.white} />
                      <Text style={styles.bookBtnText}>RDV</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.quoteBtn}
                      onPress={() => openQuoteModal(item)}
                    >
                      <FileText size={14} color={colors.orange} />
                      <Text style={styles.quoteBtnText}>Devis</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.callBtn}
                      onPress={() => openGarageMaps(item)}
                    >
                      <Navigation size={15} color={colors.orange} />
                    </TouchableOpacity>
                    {!!item.whatsapp_number && (
                      <TouchableOpacity
                        style={styles.waBtn}
                        onPress={() =>
                          Linking.openURL(
                            `https://wa.me/${item.whatsapp_number!.replace(/[^0-9]/g, '')}`,
                          )
                        }
                      >
                        <MessageCircle size={16} color={colors.emerald} />
                      </TouchableOpacity>
                    )}
                    {!!item.phone && (
                      <TouchableOpacity
                        style={styles.callBtn}
                        onPress={() => Linking.openURL(`tel:${item.phone}`)}
                      >
                        <Phone size={16} color={colors.text} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}
            />
          )}
        </>
      ) : (
        <FlatList
          data={appointments}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          onRefresh={loadData}
          refreshing={loading}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Calendar size={34} color={colors.muted} />
              <Text style={styles.emptyText}>Aucun rendez-vous pour le moment.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const st = statusMeta[item.status] || statusMeta.pending;
            return (
              <View style={styles.card}>
                <View style={styles.nameRow}>
                  <Text style={styles.garageName} numberOfLines={1}>
                    {item.garage?.company_name || item.garage?.name || 'Garage partenaire'}
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                    <Text style={[styles.statusText, { color: st.color }]}>{st.label}</Text>
                  </View>
                </View>
                <Text style={styles.specLabel}>{item.specialty}</Text>
                <Text style={styles.locText}>
                  Date souhaitée : {formatDate(item.preferred_date)}
                  {item.garage?.city ? ` · ${item.garage.city}` : ''}
                </Text>
                {item.park_vehicle && (
                  <Text style={styles.locText}>
                    Véhicule : {item.park_vehicle.brand_name} {item.park_vehicle.model_name} (
                    {item.park_vehicle.vehicle_code})
                  </Text>
                )}
                {item.status !== 'cancelled' && item.status !== 'completed' && (
                  <View style={styles.actionsRow}>
                    {item.garage_id === user?.id && item.status === 'pending' && (
                      <TouchableOpacity
                        style={[styles.bookBtn, { height: 36, backgroundColor: colors.emerald }]}
                        onPress={() => handleUpdateAppointmentStatus(item.id, 'confirmed')}
                      >
                        <Text style={styles.bookBtnText}>Confirmer</Text>
                      </TouchableOpacity>
                    )}
                    {item.garage_id === user?.id && item.status === 'confirmed' && (
                      <TouchableOpacity
                        style={[styles.bookBtn, { height: 36, backgroundColor: colors.purple }]}
                        onPress={() => handleUpdateAppointmentStatus(item.id, 'completed')}
                      >
                        <Text style={styles.bookBtnText}>Marquer terminé</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={[styles.cancelBtn, { flex: 1 }]}
                      onPress={() => handleCancelAppointment(item.id)}
                    >
                      <Text style={styles.cancelBtnText}>Annuler</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          }}
        />
      )}

      {/* Booking Modal */}
      <FormModal
        visible={bookingGarage !== null}
        title={`RDV — ${bookingGarage?.company_name || bookingGarage?.name || ''}`}
        onClose={() => setBookingGarage(null)}
      >
            <Text style={styles.fieldLabel}>Prestation / Spécialité</Text>
            <TextInput
              value={specialty}
              onChangeText={setSpecialty}
              style={styles.input}
              placeholder="Ex: Révision, Diagnostic, Freinage..."
              placeholderTextColor={colors.muted}
            />

            {parkVehicles.length > 0 && (
              <>
                <Text style={styles.fieldLabel}>Véhicule (Mon Parc)</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6 }}
                >
                  {parkVehicles.map((pv) => {
                    const active = selectedParkId === pv.id;
                    return (
                      <TouchableOpacity
                        key={pv.id}
                        style={[styles.cityPill, active && styles.cityPillActive]}
                        onPress={() => setSelectedParkId(active ? null : pv.id)}
                      >
                        <Text style={[styles.cityText, active && styles.cityTextActive]}>
                          {pv.brand_name} {pv.model_name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </>
            )}

            <Text style={styles.fieldLabel}>Date souhaitée</Text>
            <DatePickerField
              value={preferredDate}
              onChange={setPreferredDate}
              placeholder="2026-12-10"
              modalTitle="Date souhaitée"
            />

            <Text style={styles.fieldLabel}>Message / Détails</Text>
            <TextInput
              value={message}
              onChangeText={setMessage}
              style={[styles.input, { height: 80, textAlignVertical: 'top', paddingTop: 10 }]}
              multiline
              placeholder="Décrivez votre besoin..."
              placeholderTextColor={colors.muted}
            />

            <TouchableOpacity
              style={[styles.bookBtn, { height: 46, marginTop: 4 }, submitting && { opacity: 0.6 }]}
              disabled={submitting}
              onPress={handleBook}
            >
              {submitting ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.bookBtnText}>Confirmer le rendez-vous</Text>
              )}
            </TouchableOpacity>
      </FormModal>
      {/* Quote Request Modal */}
      <GarageQuoteModal
        garage={quoteGarage}
        parkVehicles={parkVehicles}
        onClose={() => setQuoteGarage(null)}
      />
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  tabBar: {
    flexDirection: 'row' as const,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center' as const,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: { borderBottomColor: COLORS.orange },
  tabText: { color: COLORS.muted, fontSize: 13, fontWeight: '700' as const },
  tabTextActive: { color: COLORS.orange },
  filterBox: { padding: 14, paddingBottom: 6, gap: 10 },
  searchWrap: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14 },
  citiesRow: { gap: 8 },
  cityPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cityPillActive: { backgroundColor: COLORS.orangeSoft, borderColor: COLORS.orange },
  cityText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' as const },
  cityTextActive: { color: COLORS.orange, fontWeight: '700' as const },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  listContent: { padding: 14, gap: 12, paddingBottom: 32 },
  emptyBox: { alignItems: 'center' as const, padding: 40, gap: 10 },
  emptyText: { color: COLORS.muted, fontSize: 14 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  cardTop: { flexDirection: 'row' as const, gap: 12 },
  garageImg: { width: 64, height: 64, borderRadius: 12, backgroundColor: COLORS.inputBg },
  garageImgPlaceholder: { alignItems: 'center' as const, justifyContent: 'center' as const },
  nameRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 6,
  },
  garageName: { flex: 1, color: COLORS.heading, fontSize: 15, fontWeight: '800' as const },
  locRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4 },
  locText: { color: COLORS.muted, fontSize: 12 },
  specsWrap: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 5, marginTop: 2 },
  specTag: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  specTagText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' as const },
  desc: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 18 },
  actionsRow: { flexDirection: 'row' as const, gap: 8 },
  bookBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    backgroundColor: COLORS.orange,
    borderRadius: 10,
    height: 40,
  },
  bookBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '700' as const },
  waBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.emeraldSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  callBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  myGaragesBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    backgroundColor: COLORS.orangeSoft,
    borderWidth: 1,
    borderColor: COLORS.orange,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  myGaragesBtnText: { color: COLORS.orange, fontSize: 11, fontWeight: '800' as const },
  vTypeTag: {
    backgroundColor: COLORS.orangeSoft,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  vTypeTagText: { color: COLORS.orange, fontSize: 10, fontWeight: '700' as const },
  quoteBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 5,
    backgroundColor: COLORS.orangeSoft,
    borderWidth: 1,
    borderColor: COLORS.orange,
    borderRadius: 10,
    height: 40,
  },
  quoteBtnText: { color: COLORS.orange, fontSize: 13, fontWeight: '700' as const },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 11, fontWeight: '700' as const },
  specLabel: { color: COLORS.orange, fontSize: 13, fontWeight: '700' as const },
  cancelBtn: {
    borderWidth: 1,
    borderColor: COLORS.red,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center' as const,
  },
  cancelBtnText: { color: COLORS.red, fontSize: 12, fontWeight: '700' as const },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end' as const,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    gap: 10,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  modalHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
  },
  modalTitle: { color: COLORS.heading, fontSize: 16, fontWeight: '800' as const, flex: 1 },
  fieldLabel: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' as const },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    color: COLORS.text,
    fontSize: 14,
  },
});
