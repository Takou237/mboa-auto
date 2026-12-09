import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  PermissionsAndroid,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Camera,
  Check,
  Clock,
  Edit3,
  ExternalLink,
  LocateFixed,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react-native';
import { FormModal } from '../components/FormModal';
import { SafeImage } from '../components/SafeImage';
import { ScreenHeader } from '../components/ScreenHeader';
import { resolveMediaUrl } from '../lib/config';
import { formatDate } from '../lib/format';
import { pickPhotos, type PickedPhoto } from '../lib/mediaPicker';
import {
  GARAGE_VEHICLE_TYPES,
  getGarageVehicleTypeLabel,
  getWorkCategoryLabel,
  WORK_CATEGORIES,
} from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { appAlert } from '../providers/AlertProvider';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { GarageAppointment, GaragePartner } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'MyGarages'>;
type TabMode = 'garages' | 'appointments';

const CITIES = ['Douala', 'Yaoundé', 'Bafoussam', 'Garoua', 'Bamenda', 'Limbé', 'Kribi'];
const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  Douala: { lat: 4.0511, lng: 9.7679 },
  Yaoundé: { lat: 3.848, lng: 11.5021 },
  Bafoussam: { lat: 5.4778, lng: 10.4176 },
  Garoua: { lat: 9.3014, lng: 13.3977 },
  Bamenda: { lat: 5.9631, lng: 10.1591 },
  Limbé: { lat: 4.0167, lng: 9.2 },
  Kribi: { lat: 2.9373, lng: 9.9077 },
};

export function MyGaragesScreen({ navigation }: Props) {
  const { user, refreshUser } = useAuth();
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [tab, setTab] = useState<TabMode>('garages');
  const [garages, setGarages] = useState<GaragePartner[]>([]);
  const [appointments, setAppointments] = useState<GarageAppointment[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGarage, setEditingGarage] = useState<GaragePartner | null>(null);
  const [name, setName] = useState('');
  const [city, setCity] = useState('Douala');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [openingHours, setOpeningHours] = useState('Lun - Sam : 08h00 - 18h00');
  const [description, setDescription] = useState('');
  const [specialties, setSpecialties] = useState<string[]>(['mecanique']);
  const [vehicleTypes, setVehicleTypes] = useState<string[]>(['auto']);
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [pickedPhoto, setPickedPhoto] = useState<PickedPhoto | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleDetectGps = async () => {
    setLocatingGps(true);
    const applyCityFallback = () => {
      const coords = CITY_COORDS[city] ?? CITY_COORDS.Douala;
      setLatitude(String(coords.lat));
      setLongitude(String(coords.lng));
      setLocatingGps(false);
      appAlert(
        lang === 'fr' ? 'Position estimée' : 'Estimated position',
        lang === 'fr'
          ? `Coordonnées centrées sur ${city || 'Douala'} appliquées. Vous pouvez les affiner manuellement.`
          : `Centered coordinates for ${city || 'Douala'} applied. You can refine them manually.`,
      );
    };

    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          applyCityFallback();
          return;
        }
      }
      const geo = (globalThis as unknown as {
        navigator?: {
          geolocation?: {
            getCurrentPosition: (
              ok: (pos: { coords: { latitude: number; longitude: number } }) => void,
              err: () => void,
              opts?: { enableHighAccuracy?: boolean; timeout?: number },
            ) => void;
          };
        };
      }).navigator?.geolocation;

      if (!geo?.getCurrentPosition) {
        applyCityFallback();
        return;
      }

      geo.getCurrentPosition(
        (pos) => {
          setLatitude(pos.coords.latitude.toFixed(6));
          setLongitude(pos.coords.longitude.toFixed(6));
          setLocatingGps(false);
        },
        () => applyCityFallback(),
        { enableHighAccuracy: true, timeout: 7000 },
      );
    } catch {
      applyCityFallback();
    }
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [gRes, aRes] = await Promise.all([
        userSpaceService.getMyGarages(),
        userSpaceService.getAppointments().catch(() => ({ appointments: [] })),
      ]);
      setGarages(gRes.garages || []);
      const received = (aRes.appointments || []).filter((a) => a.garage_id === user?.id);
      setAppointments(received);
    } catch (err) {
      appAlert(
        lang === 'fr' ? 'Erreur' : 'Error',
        err instanceof Error ? err.message : 'Impossible de charger vos garages.',
      );
    } finally {
      setLoading(false);
    }
  }, [lang, user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingGarage(null);
    setName(user?.company_name || '');
    setCity(user?.city || 'Douala');
    setAddress('');
    setPhone(user?.phone || '');
    setWhatsapp(user?.whatsapp_number || user?.phone || '');
    setOpeningHours('Lun - Sam : 08h00 - 18h00');
    setDescription('');
    setSpecialties(['mecanique']);
    setVehicleTypes(['auto']);
    setLatitude('');
    setLongitude('');
    setPickedPhoto(null);
    setModalOpen(true);
  };

  const openEdit = (g: GaragePartner) => {
    setEditingGarage(g);
    setName(g.name || g.company_name || '');
    setCity(g.city || 'Douala');
    setAddress(g.address || g.garage_address || '');
    setPhone(g.phone || '');
    setWhatsapp(g.whatsapp_number || '');
    setOpeningHours(g.opening_hours || 'Lun - Sam : 08h00 - 18h00');
    setDescription(g.description || g.garage_description || '');
    setSpecialties(g.specialties ?? g.garage_specialties ?? ['mecanique']);
    setVehicleTypes(g.vehicle_types ?? ['auto']);
    setLatitude(g.latitude != null ? String(g.latitude) : '');
    setLongitude(g.longitude != null ? String(g.longitude) : '');
    setPickedPhoto(null);
    setModalOpen(true);
  };

  const toggleItem = (list: string[], setList: (v: string[]) => void, value: string) => {
    if (list.includes(value)) {
      if (list.length <= 1) return;
      setList(list.filter((item) => item !== value));
    } else {
      setList([...list, value]);
    }
  };

  const handlePickPhoto = async () => {
    const photos = await pickPhotos({ lang, selectionLimit: 1 });
    if (photos.length > 0) {
      setPickedPhoto(photos[0]);
    }
  };

  const handleSave = async () => {
    if (!name.trim() || !city.trim()) {
      appAlert(
        lang === 'fr' ? 'Champs requis' : 'Required fields',
        lang === 'fr' ? 'Le nom du garage et la ville sont obligatoires.' : 'Garage name and city are required.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('city', city.trim());
      if (address.trim()) formData.append('address', address.trim());
      if (phone.trim()) formData.append('phone', phone.trim());
      if (whatsapp.trim()) formData.append('whatsapp_number', whatsapp.trim());
      if (openingHours.trim()) formData.append('opening_hours', openingHours.trim());
      if (description.trim()) formData.append('description', description.trim());
      formData.append('specialties', JSON.stringify(specialties));
      formData.append('vehicle_types', JSON.stringify(vehicleTypes));
      if (latitude.trim() && !Number.isNaN(Number(latitude.trim()))) {
        formData.append('latitude', String(Number(latitude.trim())));
      }
      if (longitude.trim() && !Number.isNaN(Number(longitude.trim()))) {
        formData.append('longitude', String(Number(longitude.trim())));
      }
      if (pickedPhoto) {
        formData.append('photo', {
          uri: pickedPhoto.uri,
          type: pickedPhoto.type,
          name: pickedPhoto.name,
        } as unknown as Blob);
      }

      if (editingGarage) {
        const res = await userSpaceService.updateGarage(editingGarage.id, formData);
        setGarages((prev) => prev.map((g) => (g.id === editingGarage.id ? res.garage : g)));
      } else {
        const res = await userSpaceService.createGarage(formData);
        setGarages((prev) => [res.garage, ...prev]);
        refreshUser().catch(() => {});
      }

      setModalOpen(false);
      appAlert(
        lang === 'fr' ? 'Succès' : 'Success',
        editingGarage
          ? lang === 'fr'
            ? 'Garage mis à jour.'
            : 'Garage updated.'
          : lang === 'fr'
            ? 'Garage enregistré ! Un administrateur le vérifiera bientôt.'
            : 'Garage registered! An admin will verify it soon.',
      );
    } catch (err) {
      appAlert(
        lang === 'fr' ? 'Erreur' : 'Error',
        err instanceof Error ? err.message : 'Erreur lors de l’enregistrement.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (g: GaragePartner) => {
    appAlert(
      lang === 'fr' ? 'Supprimer ce garage ?' : 'Delete this garage?',
      g.name,
      [
        { text: lang === 'fr' ? 'Annuler' : 'Cancel', style: 'cancel' },
        {
          text: lang === 'fr' ? 'Supprimer' : 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await userSpaceService.deleteGarage(g.id);
              setGarages((prev) => prev.filter((item) => item.id !== g.id));
              refreshUser().catch(() => {});
            } catch (err) {
              appAlert(
                lang === 'fr' ? 'Erreur' : 'Error',
                err instanceof Error ? err.message : 'Suppression impossible.',
              );
            }
          },
        },
      ],
    );
  };

  const handleAppointmentStatus = async (
    id: number,
    status: 'confirmed' | 'completed' | 'cancelled',
  ) => {
    try {
      await userSpaceService.updateAppointmentStatus(id, status);
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    } catch (err) {
      appAlert(
        lang === 'fr' ? 'Erreur' : 'Error',
        err instanceof Error ? err.message : 'Action impossible.',
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={lang === 'fr' ? 'Mes garages' : 'My Garages'}
        subtitle={
          lang === 'fr'
            ? 'Gérez vos ateliers & rendez-vous reçus'
            : 'Manage your workshops & received bookings'
        }
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity style={styles.addBtn} onPress={openCreate}>
            <Plus size={16} color={colors.white} />
            <Text style={styles.addBtnText}>{lang === 'fr' ? 'Ajouter' : 'Add'}</Text>
          </TouchableOpacity>
        }
      />

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'garages' && styles.tabBtnActive]}
          onPress={() => setTab('garages')}
        >
          <Text style={[styles.tabText, tab === 'garages' && styles.tabTextActive]}>
            {lang === 'fr' ? `Mes garages (${garages.length})` : `My garages (${garages.length})`}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'appointments' && styles.tabBtnActive]}
          onPress={() => setTab('appointments')}
        >
          <Text style={[styles.tabText, tab === 'appointments' && styles.tabTextActive]}>
            {lang === 'fr' ? `RDV reçus (${appointments.length})` : `Bookings (${appointments.length})`}
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.orange} />
        </View>
      ) : tab === 'garages' ? (
        <FlatList
          data={garages}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          onRefresh={loadData}
          refreshing={loading}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Wrench size={36} color={colors.muted} />
              <Text style={styles.emptyTitle}>
                {lang === 'fr' ? 'Aucun garage enregistré' : 'No garage registered'}
              </Text>
              <Text style={styles.emptyText}>
                {lang === 'fr'
                  ? 'Enregistrez votre garage pour apparaître dans l’annuaire et recevoir des demandes de devis et RDV.'
                  : 'Register your garage to appear in the directory and receive quote and booking requests.'}
              </Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={openCreate}>
                <Plus size={16} color={colors.white} />
                <Text style={styles.addBtnText}>
                  {lang === 'fr' ? 'Enregistrer mon garage' : 'Register my garage'}
                </Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                {item.photo_path || item.garage_photo_path ? (
                  <SafeImage
                    uri={resolveMediaUrl(item.photo_path || item.garage_photo_path)}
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
                      {item.name || item.company_name}
                    </Text>
                    {item.is_verified ? (
                      <View style={styles.verifiedBadge}>
                        <ShieldCheck size={12} color={colors.emerald} />
                        <Text style={styles.verifiedText}>Vérifié</Text>
                      </View>
                    ) : (
                      <View style={styles.pendingBadge}>
                        <Text style={styles.pendingText}>En attente</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.locRow}>
                    <MapPin size={12} color={colors.orange} />
                    <Text style={styles.locText} numberOfLines={1}>
                      {item.city}
                      {item.address || item.garage_address ? ` · ${item.address || item.garage_address}` : ''}
                    </Text>
                  </View>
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

              {!!(item.specialties?.length || item.garage_specialties?.length) && (
                <View style={styles.tagsWrap}>
                  {(item.specialties ?? item.garage_specialties ?? []).map((sp) => (
                    <View key={sp} style={styles.tag}>
                      <Text style={styles.tagText}>{getWorkCategoryLabel(sp, lang)}</Text>
                    </View>
                  ))}
                  {(item.vehicle_types ?? []).map((vt) => (
                    <View key={vt} style={styles.vTypeTag}>
                      <Text style={styles.vTypeTagText}>{getGarageVehicleTypeLabel(vt, lang)}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={styles.detailBtn}
                  onPress={() =>
                    navigation.navigate('GarageDetail', {
                      garageId: item.id,
                      initialGarage: item,
                    })
                  }
                >
                  <ExternalLink size={14} color={colors.text} />
                  <Text style={styles.detailBtnText}>Voir</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(item)}>
                  <Edit3 size={14} color={colors.orange} />
                  <Text style={styles.editBtnText}>Modifier</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
                  <Trash2 size={15} color={colors.red} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      ) : (
        <FlatList
          data={appointments}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          onRefresh={loadData}
          refreshing={loading}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Clock size={34} color={colors.muted} />
              <Text style={styles.emptyText}>
                {lang === 'fr' ? 'Aucun rendez-vous reçu.' : 'No bookings received.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.nameRow}>
                <Text style={styles.garageName} numberOfLines={1}>
                  {item.client?.name || 'Client'}
                </Text>
                <Text style={styles.statusLabel}>{item.status}</Text>
              </View>
              <Text style={styles.specText}>{getWorkCategoryLabel(item.specialty, lang)}</Text>
              <Text style={styles.locText}>
                {formatDate(item.preferred_date)}
                {item.client?.phone ? ` · ${item.client.phone}` : ''}
              </Text>
              {item.park_vehicle && (
                <Text style={styles.locText}>
                  {item.park_vehicle.brand_name} {item.park_vehicle.model_name} ({item.park_vehicle.vehicle_code})
                </Text>
              )}
              {!!item.message && <Text style={styles.descText}>{item.message}</Text>}
              {item.status !== 'cancelled' && item.status !== 'completed' && (
                <View style={styles.actionsRow}>
                  {item.status === 'pending' && (
                    <TouchableOpacity
                      style={[styles.confirmBtn, { flex: 1 }]}
                      onPress={() => handleAppointmentStatus(item.id, 'confirmed')}
                    >
                      <Check size={14} color={colors.white} />
                      <Text style={styles.addBtnText}>Confirmer</Text>
                    </TouchableOpacity>
                  )}
                  {item.status === 'confirmed' && (
                    <TouchableOpacity
                      style={[styles.confirmBtn, { flex: 1, backgroundColor: colors.purple }]}
                      onPress={() => handleAppointmentStatus(item.id, 'completed')}
                    >
                      <Check size={14} color={colors.white} />
                      <Text style={styles.addBtnText}>Terminer</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[styles.detailBtn, { flex: 1, borderColor: colors.red }]}
                    onPress={() => handleAppointmentStatus(item.id, 'cancelled')}
                  >
                    <Text style={{ color: colors.red, fontSize: 12, fontWeight: '700' }}>Annuler</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        />
      )}

      <FormModal
        visible={modalOpen}
        title={
          editingGarage
            ? lang === 'fr'
              ? 'Modifier le garage'
              : 'Edit garage'
            : lang === 'fr'
              ? 'Enregistrer un garage'
              : 'Register a garage'
        }
        onClose={() => setModalOpen(false)}
      >
        <TouchableOpacity style={styles.photoPicker} onPress={handlePickPhoto}>
          {pickedPhoto ? (
            <SafeImage uri={pickedPhoto.uri} style={styles.previewImg} />
          ) : editingGarage?.photo_path || editingGarage?.garage_photo_path ? (
            <SafeImage
              uri={resolveMediaUrl(editingGarage.photo_path || editingGarage.garage_photo_path)}
              style={styles.previewImg}
            />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Camera size={22} color={colors.orange} />
              <Text style={styles.photoPlaceholderText}>
                {lang === 'fr' ? 'Ajouter une photo du garage' : 'Add garage photo'}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        <Text style={styles.fieldLabel}>Nom du garage *</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          style={styles.input}
          placeholder="Ex: Garage Auto Express Douala"
          placeholderTextColor={colors.muted}
        />

        <Text style={styles.fieldLabel}>Ville *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
          {CITIES.map((c) => {
            const active = city === c;
            return (
              <TouchableOpacity
                key={c}
                style={[styles.pill, active && styles.pillActive]}
                onPress={() => setCity(c)}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>{c}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Text style={styles.fieldLabel}>Adresse / Quartier</Text>
        <TextInput
          value={address}
          onChangeText={setAddress}
          style={styles.input}
          placeholder="Ex: Bonapriso, Rue Toyota"
          placeholderTextColor={colors.muted}
        />

        <View style={styles.twoCols}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.fieldLabel}>Téléphone</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              style={styles.input}
              keyboardType="phone-pad"
              placeholder="6XXXXXXXX"
              placeholderTextColor={colors.muted}
            />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.fieldLabel}>WhatsApp</Text>
            <TextInput
              value={whatsapp}
              onChangeText={setWhatsapp}
              style={styles.input}
              keyboardType="phone-pad"
              placeholder="2376XXXXXXXX"
              placeholderTextColor={colors.muted}
            />
          </View>
        </View>

        <Text style={styles.fieldLabel}>Horaires d’ouverture</Text>
        <TextInput
          value={openingHours}
          onChangeText={setOpeningHours}
          style={styles.input}
          placeholder="Lun - Sam : 08h00 - 18h00"
          placeholderTextColor={colors.muted}
        />

        <Text style={styles.fieldLabel}>Types de véhicules</Text>
        <View style={styles.tagsWrap}>
          {GARAGE_VEHICLE_TYPES.map((vt) => {
            const active = vehicleTypes.includes(vt.value);
            return (
              <TouchableOpacity
                key={vt.value}
                style={[styles.pill, active && styles.pillActive]}
                onPress={() => toggleItem(vehicleTypes, setVehicleTypes, vt.value)}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {lang === 'fr' ? vt.label_fr : vt.label_en}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.fieldLabel}>Spécialités</Text>
        <View style={styles.tagsWrap}>
          {WORK_CATEGORIES.map((cat) => {
            const active = specialties.includes(cat.value);
            return (
              <TouchableOpacity
                key={cat.value}
                style={[styles.pill, active && styles.pillActive]}
                onPress={() => toggleItem(specialties, setSpecialties, cat.value)}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {lang === 'fr' ? cat.label_fr : cat.label_en}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.gpsHeaderRow}>
          <Text style={styles.fieldLabel}>Coordonnées GPS</Text>
          <TouchableOpacity
            style={styles.gpsBtn}
            onPress={handleDetectGps}
            disabled={locatingGps}
          >
            {locatingGps ? (
              <ActivityIndicator size="small" color={colors.orange} />
            ) : (
              <LocateFixed size={13} color={colors.orange} />
            )}
            <Text style={styles.gpsBtnText}>
              {lang === 'fr' ? 'Ma position actuelle' : 'Use my location'}
            </Text>
          </TouchableOpacity>
        </View>
        <View style={styles.twoCols}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.fieldLabel}>Latitude (GPS)</Text>
            <TextInput
              value={latitude}
              onChangeText={setLatitude}
              style={styles.input}
              keyboardType="numeric"
              placeholder="Ex: 4.0511"
              placeholderTextColor={colors.muted}
            />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.fieldLabel}>Longitude (GPS)</Text>
            <TextInput
              value={longitude}
              onChangeText={setLongitude}
              style={styles.input}
              keyboardType="numeric"
              placeholder="Ex: 9.7679"
              placeholderTextColor={colors.muted}
            />
          </View>
        </View>

        <Text style={styles.fieldLabel}>Description</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          style={[styles.input, styles.textArea]}
          multiline
          placeholder="Présentez vos équipements, services, marques prises en charge..."
          placeholderTextColor={colors.muted}
        />

        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
          disabled={submitting}
          onPress={handleSave}
        >
          {submitting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.submitBtnText}>
              {editingGarage ? 'Enregistrer les modifications' : 'Enregistrer le garage'}
            </Text>
          )}
        </TouchableOpacity>
      </FormModal>
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  addBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    backgroundColor: COLORS.orange,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  addBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '800' as const },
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
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  listContent: { padding: 14, gap: 12, paddingBottom: 32 },
  emptyBox: { alignItems: 'center' as const, padding: 36, gap: 10 },
  emptyTitle: { color: COLORS.heading, fontSize: 16, fontWeight: '800' as const },
  emptyText: { color: COLORS.muted, fontSize: 13, textAlign: 'center' as const, lineHeight: 19 },
  emptyBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    backgroundColor: COLORS.orange,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
    marginTop: 6,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  cardTop: { flexDirection: 'row' as const, gap: 12 },
  garageImg: { width: 62, height: 62, borderRadius: 12, backgroundColor: COLORS.inputBg },
  garageImgPlaceholder: { alignItems: 'center' as const, justifyContent: 'center' as const },
  nameRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 6,
  },
  garageName: { flex: 1, color: COLORS.heading, fontSize: 15, fontWeight: '800' as const },
  verifiedBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 3,
    backgroundColor: COLORS.emeraldSoft,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  verifiedText: { color: COLORS.emerald, fontSize: 10, fontWeight: '700' as const },
  pendingBadge: {
    backgroundColor: COLORS.amberSoft,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pendingText: { color: COLORS.amber, fontSize: 10, fontWeight: '700' as const },
  locRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4 },
  locText: { color: COLORS.muted, fontSize: 12 },
  tagsWrap: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 6 },
  tag: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' as const },
  vTypeTag: {
    backgroundColor: COLORS.orangeSoft,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  vTypeTagText: { color: COLORS.orange, fontSize: 11, fontWeight: '700' as const },
  actionsRow: { flexDirection: 'row' as const, gap: 8 },
  detailBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 5,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
    height: 36,
  },
  detailBtnText: { color: COLORS.text, fontSize: 12, fontWeight: '700' as const },
  editBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 5,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orangeSoft,
    height: 36,
  },
  editBtnText: { color: COLORS.orange, fontSize: 12, fontWeight: '700' as const },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: COLORS.redSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  confirmBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 5,
    borderRadius: 9,
    backgroundColor: COLORS.emerald,
    height: 36,
  },
  statusLabel: { color: COLORS.orange, fontSize: 11, fontWeight: '700' as const, textTransform: 'uppercase' as const },
  specText: { color: COLORS.heading, fontSize: 13, fontWeight: '700' as const },
  descText: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 17 },
  photoPicker: {
    height: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed' as const,
    overflow: 'hidden' as const,
    backgroundColor: COLORS.inputBg,
  },
  previewImg: { width: '100%' as const, height: '100%' as const },
  photoPlaceholder: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
  },
  photoPlaceholderText: { color: COLORS.muted, fontSize: 12, fontWeight: '600' as const },
  fieldLabel: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' as const },
  pillsRow: { gap: 6 },
  pill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActive: { backgroundColor: COLORS.orangeSoft, borderColor: COLORS.orange },
  pillText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' as const },
  pillTextActive: { color: COLORS.orange, fontWeight: '700' as const },
  twoCols: { flexDirection: 'row' as const, gap: 10 },
  gpsHeaderRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  gpsBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    backgroundColor: COLORS.orangeSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  gpsBtnText: { color: COLORS.orange, fontSize: 11, fontWeight: '700' as const },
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
  textArea: { height: 80, textAlignVertical: 'top' as const, paddingTop: 10 },
  submitBtn: {
    height: 46,
    borderRadius: 10,
    backgroundColor: COLORS.orange,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginTop: 4,
  },
  submitBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '800' as const },
});
