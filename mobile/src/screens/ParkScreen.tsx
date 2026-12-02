import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Bell,
  BookOpen,
  Camera,
  Car,
  FileText,
  Plus,
  Share2,
  Trash2,
  Wallet,
  Wrench,
  X,
} from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal } from '../components/SelectModal';
import { resolveMediaUrl } from '../lib/config';
import { formatKm, getFuelLabel, getTransmissionLabel } from '../lib/format';
import { appendPhotoToFormData, pickPhotos, type PickedPhoto } from '../lib/mediaPicker';
import { getExpiryBadge } from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { userSpaceService } from '../services/userSpaceService';
import { COLORS } from '../theme/colors';
import type { ParkVehicle } from '../types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export function ParkScreen() {
  const navigation = useNavigation<NavProp>();
  const { token, user } = useAuth();
  const { lang, t } = useLanguage();

  const [vehicles, setVehicles] = useState<ParkVehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [brandName, setBrandName] = useState('');
  const [modelName, setModelName] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [year, setYear] = useState('2018');
  const [mileageKm, setMileageKm] = useState('0');
  const [fuelType, setFuelType] = useState('essence');
  const [transmission, setTransmission] = useState('automatique');
  const [insuranceExp, setInsuranceExp] = useState('');
  const [techVisitExp, setTechVisitExp] = useState('');
  const [vignetteExp, setVignetteExp] = useState('');
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [picker, setPicker] = useState<'fuel' | 'transmission' | null>(null);
  const [saving, setSaving] = useState(false);

  const loadPark = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await userSpaceService.getParkVehicles();
      setVehicles(res.vehicles ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadPark();
  }, [loadPark]);

  const resetForm = () => {
    setBrandName('');
    setModelName('');
    setPlateNumber('');
    setYear('2018');
    setMileageKm('0');
    setFuelType('essence');
    setTransmission('automatique');
    setInsuranceExp('');
    setTechVisitExp('');
    setVignetteExp('');
    setNotes('');
    setPhoto(null);
  };

  const handlePickPhoto = async () => {
    const picked = await pickPhotos({ lang, selectionLimit: 1 });
    if (picked[0]) setPhoto(picked[0]);
  };

  const handleAdd = async () => {
    if (!brandName.trim() || !modelName.trim()) {
      Alert.alert(t.common.error, lang === 'fr' ? 'Marque et modèle requis.' : 'Make and model are required.');
      return;
    }
    setSaving(true);
    try {
      let payload: Record<string, unknown> | FormData;
      if (photo) {
        const fd = new FormData();
        fd.append('brand_name', brandName.trim());
        fd.append('model_name', modelName.trim());
        if (plateNumber.trim()) fd.append('plate_number', plateNumber.trim());
        if (year) fd.append('year', String(Number(year)));
        fd.append('mileage_km', String(Number(mileageKm) || 0));
        fd.append('fuel_type', fuelType);
        fd.append('transmission', transmission);
        if (insuranceExp.trim()) fd.append('insurance_expires_at', insuranceExp.trim());
        if (techVisitExp.trim()) fd.append('technical_visit_expires_at', techVisitExp.trim());
        if (vignetteExp.trim()) fd.append('vignette_expires_at', vignetteExp.trim());
        if (notes.trim()) fd.append('notes', notes.trim());
        appendPhotoToFormData(fd, 'photo', photo);
        payload = fd;
      } else {
        payload = {
          brand_name: brandName.trim(),
          model_name: modelName.trim(),
          plate_number: plateNumber.trim() || null,
          year: year ? Number(year) : null,
          mileage_km: Number(mileageKm) || 0,
          fuel_type: fuelType,
          transmission,
          insurance_expires_at: insuranceExp.trim() || null,
          technical_visit_expires_at: techVisitExp.trim() || null,
          vignette_expires_at: vignetteExp.trim() || null,
          notes: notes.trim() || null,
        };
      }
      await userSpaceService.createParkVehicle(payload);
      setModalOpen(false);
      resetForm();
      loadPark();
    } catch (err) {
      Alert.alert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (v: ParkVehicle) => {
    Alert.alert(
      t.common.delete,
      lang === 'fr'
        ? `Supprimer ${v.brand_name} ${v.model_name} de votre parc ?`
        : `Remove ${v.brand_name} ${v.model_name} from your garage?`,
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.common.delete,
          style: 'destructive',
          onPress: async () => {
            try {
              await userSpaceService.deleteParkVehicle(v.id);
              setVehicles((prev) => prev.filter((item) => item.id !== v.id));
            } catch (err) {
              Alert.alert(t.common.error, err instanceof Error ? err.message : t.common.error);
            }
          },
        },
      ],
    );
  };

  const handleShareCode = (v: ParkVehicle) => {
    const clientPart = user?.client_code ? `${t.account.clientCode}: ${user.client_code} • ` : '';
    const vehicleLabel = lang === 'fr' ? 'Code Véhicule' : 'Vehicle Code';
    Share.share({
      message: `${clientPart}${vehicleLabel} (${v.brand_name} ${v.model_name}): ${v.vehicle_code}`,
    }).catch(() => {});
  };

  // TODO(auth): réactiver lorsque l'authentification sera finalisée
  /*
  if (!token) { ... }
  */

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t.userSpace.parkTitle}
        subtitle={user?.client_code ? `${t.account.clientCode}: ${user.client_code}` : undefined}
        rightElement={
          <TouchableOpacity style={styles.addBtn} onPress={() => setModalOpen(true)}>
            <Plus size={18} color={COLORS.white} />
          </TouchableOpacity>
        }
      />

      {/* Quick User Space Navigation */}
      <View style={styles.shortcuts}>
        <Shortcut icon={FileText} label={t.userSpace.quotes} onPress={() => navigation.navigate('Quotes')} />
        <Shortcut icon={Wrench} label={t.userSpace.works} onPress={() => navigation.navigate('Works')} />
        <Shortcut icon={Wallet} label={t.userSpace.expenses} onPress={() => navigation.navigate('Expenses')} />
        <Shortcut
          icon={Bell}
          label={lang === 'fr' ? 'Alertes' : 'Alerts'}
          onPress={() => navigation.navigate('Notifications')}
        />
        <Shortcut
          icon={BookOpen}
          label={lang === 'fr' ? 'Conseils' : 'Tips'}
          onPress={() => navigation.navigate('Advice')}
        />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={vehicles}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 12 }}
          onRefresh={loadPark}
          refreshing={loading}
          renderItem={({ item }) => {
            const ins = getExpiryBadge(item.insurance_expires_at, lang);
            const tv = getExpiryBadge(item.technical_visit_expires_at, lang);
            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => navigation.navigate('ParkVehicleDetail', { parkVehicleId: item.id })}
              >
                <View style={styles.cardTop}>
                  {item.photo_path ? (
                    <Image
                      source={{ uri: resolveMediaUrl(item.photo_path) }}
                      style={styles.thumb}
                    />
                  ) : (
                    <View style={[styles.thumb, styles.thumbPlaceholder]}>
                      <Car size={24} color={COLORS.muted} />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {item.brand_name} {item.model_name} {item.year ? `(${item.year})` : ''}
                    </Text>
                    <Text style={styles.cardSub}>
                      {item.plate_number || (lang === 'fr' ? 'Sans immat.' : 'No plate')} •{' '}
                      {formatKm(item.mileage_km)}
                    </Text>
                    <View style={styles.badgesRow}>
                      {ins && (
                        <View style={[styles.expiryPill, { backgroundColor: ins.bg }]}>
                          <Text style={[styles.expiryText, { color: ins.color }]}>
                            {lang === 'fr' ? 'Assur' : 'Ins'}: {ins.label}
                          </Text>
                        </View>
                      )}
                      {tv && (
                        <View style={[styles.expiryPill, { backgroundColor: tv.bg }]}>
                          <Text style={[styles.expiryText, { color: tv.color }]}>
                            {lang === 'fr' ? 'Visite' : 'Insp'}: {tv.label}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <Text style={styles.countsText}>
                    {item.validated_quotes_count ?? 0}{' '}
                    {lang === 'fr' ? 'devis validé(s)' : 'validated quote(s)'} •{' '}
                    {item.constats_count ?? 0}{' '}
                    {lang === 'fr' ? 'constat(s)' : 'report(s)'}
                  </Text>
                  <View style={styles.footerActions}>
                    <TouchableOpacity
                      style={styles.codePill}
                      onPress={() => handleShareCode(item)}
                    >
                      <Share2 size={11} color="#C4B5FD" />
                      <Text style={styles.codeText}>{item.vehicle_code}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.delIconBtn} onPress={() => handleDelete(item)}>
                      <Trash2 size={14} color={COLORS.red} />
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Car size={36} color={COLORS.muted} />
              <Text style={styles.emptyText}>
                {lang === 'fr'
                  ? 'Aucun véhicule dans votre parc. Appuyez sur + pour en ajouter un.'
                  : 'Your garage is empty. Tap + to add your first vehicle.'}
              </Text>
            </View>
          }
        />
      )}

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalCard} edges={['bottom']}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {lang === 'fr' ? 'Ajouter un véhicule au parc' : 'Add vehicle to garage'}
              </Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ gap: 10 }} keyboardShouldPersistTaps="handled">
              <TextInput
                value={brandName}
                onChangeText={setBrandName}
                placeholder={lang === 'fr' ? 'Marque (ex: Toyota) *' : 'Make (e.g. Toyota) *'}
                placeholderTextColor={COLORS.muted}
                style={styles.input}
              />
              <TextInput
                value={modelName}
                onChangeText={setModelName}
                placeholder={lang === 'fr' ? 'Modèle (ex: Corolla) *' : 'Model (e.g. Corolla) *'}
                placeholderTextColor={COLORS.muted}
                style={styles.input}
              />
              <TextInput
                value={plateNumber}
                onChangeText={setPlateNumber}
                placeholder={lang === 'fr' ? 'Immatriculation (ex: LT 123 AB)' : 'Plate number (e.g. LT 123 AB)'}
                placeholderTextColor={COLORS.muted}
                style={styles.input}
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TextInput
                  value={year}
                  onChangeText={setYear}
                  placeholder={lang === 'fr' ? 'Année' : 'Year'}
                  keyboardType="numeric"
                  placeholderTextColor={COLORS.muted}
                  style={[styles.input, { flex: 1 }]}
                />
                <TextInput
                  value={mileageKm}
                  onChangeText={setMileageKm}
                  placeholder={lang === 'fr' ? 'Kilométrage' : 'Mileage'}
                  keyboardType="numeric"
                  placeholderTextColor={COLORS.muted}
                  style={[styles.input, { flex: 1 }]}
                />
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  style={[styles.input, styles.selectInput, { flex: 1 }]}
                  onPress={() => setPicker('fuel')}
                >
                  <Text style={styles.selectText}>{getFuelLabel(fuelType, lang)}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.input, styles.selectInput, { flex: 1 }]}
                  onPress={() => setPicker('transmission')}
                >
                  <Text style={styles.selectText}>{getTransmissionLabel(transmission, lang)}</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                value={insuranceExp}
                onChangeText={setInsuranceExp}
                placeholder={lang === 'fr' ? 'Fin assurance (YYYY-MM-DD)' : 'Insurance expiry (YYYY-MM-DD)'}
                placeholderTextColor={COLORS.muted}
                style={styles.input}
              />
              <TextInput
                value={techVisitExp}
                onChangeText={setTechVisitExp}
                placeholder={lang === 'fr' ? 'Fin visite technique (YYYY-MM-DD)' : 'Inspection expiry (YYYY-MM-DD)'}
                placeholderTextColor={COLORS.muted}
                style={styles.input}
              />
              <TextInput
                value={vignetteExp}
                onChangeText={setVignetteExp}
                placeholder={lang === 'fr' ? 'Fin vignette (YYYY-MM-DD)' : 'Road tax expiry (YYYY-MM-DD)'}
                placeholderTextColor={COLORS.muted}
                style={styles.input}
              />
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder={lang === 'fr' ? 'Notes (ex: Prochaine vidange...)' : 'Notes (e.g. Next oil change...)'}
                placeholderTextColor={COLORS.muted}
                style={styles.input}
              />
              <View style={styles.photoPickerRow}>
                {photo ? (
                  <View style={styles.photoPreviewWrap}>
                    <Image source={{ uri: photo.uri }} style={styles.photoPreview} />
                    <TouchableOpacity
                      style={styles.removePhotoBtn}
                      onPress={() => setPhoto(null)}
                    >
                      <X size={12} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                ) : null}
                <TouchableOpacity style={styles.photoPickerBtn} onPress={handlePickPhoto}>
                  <Camera size={16} color={COLORS.orange} />
                  <Text style={styles.photoPickerText}>
                    {photo
                      ? lang === 'fr'
                        ? 'Changer la photo'
                        : 'Change photo'
                      : lang === 'fr'
                        ? 'Photo du véhicule (optionnel)'
                        : 'Vehicle photo (optional)'}
                  </Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAdd} disabled={saving}>
                {saving ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.saveBtnText}>{t.common.save}</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>

      <SelectModal
        visible={picker === 'fuel'}
        title={t.search.fuel}
        options={[
          { value: 'essence', label: getFuelLabel('essence', lang) },
          { value: 'diesel', label: getFuelLabel('diesel', lang) },
          { value: 'hybride', label: getFuelLabel('hybride', lang) },
          { value: 'electrique', label: getFuelLabel('electrique', lang) },
        ]}
        selectedValue={fuelType}
        searchable={false}
        allowClear={false}
        onSelect={setFuelType}
        onClose={() => setPicker(null)}
      />

      <SelectModal
        visible={picker === 'transmission'}
        title={t.search.transmission}
        options={[
          { value: 'automatique', label: getTransmissionLabel('automatique', lang) },
          { value: 'manuelle', label: getTransmissionLabel('manuelle', lang) },
        ]}
        selectedValue={transmission}
        searchable={false}
        allowClear={false}
        onSelect={setTransmission}
        onClose={() => setPicker(null)}
      />
    </SafeAreaView>
  );
}

function Shortcut({
  icon: Icon,
  label,
  onPress,
}: {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.shortcutItem} onPress={onPress}>
      <View style={styles.shortcutIcon}>
        <Icon size={17} color={COLORS.orange} />
      </View>
      <Text style={styles.shortcutLabel} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcuts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  shortcutItem: { alignItems: 'center', gap: 5, flex: 1 },
  shortcutIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutLabel: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  thumb: { width: 68, height: 56, borderRadius: 10 },
  thumbPlaceholder: {
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  cardSub: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  expiryPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  expiryText: { fontSize: 10, fontWeight: '700' },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  countsText: { color: COLORS.muted, fontSize: 11 },
  footerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  codePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.purpleSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  codeText: { color: '#C4B5FD', fontSize: 11, fontWeight: '700' },
  delIconBtn: {
    padding: 6,
    borderRadius: 7,
    backgroundColor: COLORS.redSoft,
  },
  empty: { padding: 36, alignItems: 'center', gap: 10 },
  emptyText: { color: COLORS.muted, fontSize: 14, textAlign: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    maxHeight: '88%',
    gap: 10,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  modalTitle: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    color: COLORS.text,
    fontSize: 14,
  },
  selectInput: { justifyContent: 'center' },
  selectText: { color: COLORS.text, fontSize: 14 },
  photoPickerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  photoPreviewWrap: { position: 'relative', width: 64, height: 48 },
  photoPreview: { width: 64, height: 48, borderRadius: 8, backgroundColor: COLORS.surface },
  removePhotoBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orangeSoft,
    paddingHorizontal: 10,
  },
  photoPickerText: { color: COLORS.orange, fontSize: 13, fontWeight: '700' },
  saveBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  saveBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
});
