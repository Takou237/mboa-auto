import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Share,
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
  ChevronDown,
  FileText,
  Plus,
  QrCode,
  Share2,
  Trash2,
  Wallet,
  Wrench,
  X,
} from 'lucide-react-native';
import { DatePickerField } from '../components/DatePickerField';
import { ScreenHeader } from '../components/ScreenHeader';
import { FormModal } from '../components/FormModal';
import { SelectModal } from '../components/SelectModal';
import { resolveMediaUrl } from '../lib/config';
import { formatKm, getFuelLabel, getTransmissionLabel } from '../lib/format';
import { appendPhotoToFormData, pickPhotos, type PickedPhoto } from '../lib/mediaPicker';
import {
  extractVehicleCodeFromQr,
  isQrScannerSupported,
  scanQrCode,
} from '../lib/qrScanner';
import { getExpiryBadge } from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useMeta } from '../providers/MetaProvider';
import { useTheme } from '../providers/ThemeProvider';
import { syncParkVehicleReminders } from '../services/pushService';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { ParkVehicle } from '../types';
import { appAlert } from '../providers/AlertProvider';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export function ParkScreen() {
  const navigation = useNavigation<NavProp>();
  const { token, user } = useAuth();
  const { lang, t } = useLanguage();
  const { meta } = useMeta();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [vehicles, setVehicles] = useState<ParkVehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [qrManualOpen, setQrManualOpen] = useState(false);
  const [qrManualInput, setQrManualInput] = useState('');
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
  const [picker, setPicker] = useState<'fuel' | 'transmission' | 'brand' | 'model' | null>(null);
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const loadPark = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await userSpaceService.getParkVehicles();
      const list = res.vehicles ?? [];
      setVehicles(list);
      syncParkVehicleReminders(list);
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
      appAlert(t.common.error, lang === 'fr' ? 'Marque et modèle requis.' : 'Make and model are required.');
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
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (v: ParkVehicle) => {
    appAlert(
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
              appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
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

  const handleScanQr = async () => {
    if (isQrScannerSupported()) {
      try {
        const raw = await scanQrCode();
        const code = extractVehicleCodeFromQr(raw);
        if (code) {
          navigation.navigate('ParkVehiclePublic', { vehicleCode: code });
        } else {
          appAlert(
            t.common.error,
            lang === 'fr'
              ? 'QR Code non reconnu comme un carnet véhicule MboaAuto.'
              : 'QR Code not recognized as a MboaAuto vehicle log.',
          );
        }
        return;
      } catch (err: unknown) {
        const errCode = (err as { code?: string })?.code;
        if (errCode === 'QR_CANCELLED') return;
      }
    }
    setQrManualInput('');
    setQrManualOpen(true);
  };

  const handleOpenManualQr = () => {
    const code = extractVehicleCodeFromQr(qrManualInput);
    if (!code) {
      appAlert(
        t.common.error,
        lang === 'fr'
          ? 'Veuillez saisir un code véhicule ou un lien /parc-auto/...'
          : 'Please enter a vehicle code or /parc-auto/... link.',
      );
      return;
    }
    setQrManualOpen(false);
    navigation.navigate('ParkVehiclePublic', { vehicleCode: code });
  };

  if (!token) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title={t.userSpace.parkTitle} />
        <View style={styles.guestBox}>
          <Car size={42} color={colors.orange} />
          <Text style={styles.guestTitle}>{t.common.loginRequired}</Text>
          <Text style={styles.guestSub}>
            {lang === 'fr'
              ? 'Connectez-vous pour gérer vos véhicules, devis et dépenses.'
              : 'Sign in to manage your vehicles, quotes and expenses.'}
          </Text>
          <TouchableOpacity
            style={styles.loginBtn}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginBtnText}>{t.auth.signIn}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t.userSpace.parkTitle}
        subtitle={user?.client_code ? `${t.account.clientCode}: ${user.client_code}` : undefined}
        rightElement={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity
              style={[styles.addBtn, { backgroundColor: colors.purple }]}
              onPress={handleScanQr}
            >
              <QrCode size={18} color={colors.white} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.addBtn} onPress={() => setModalOpen(true)}>
              <Plus size={18} color={colors.white} />
            </TouchableOpacity>
          </View>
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
          <ActivityIndicator color={colors.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={vehicles}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 12 }}
          onRefresh={loadPark}
          refreshing={loading}
          renderItem={({ item }) => {
            const ins = getExpiryBadge(item.insurance_expires_at, lang, colors);
            const tv = getExpiryBadge(item.technical_visit_expires_at, lang, colors);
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
                      <Car size={24} color={colors.muted} />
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
                      <Share2 size={11} color={colors.purple} />
                      <Text style={styles.codeText}>{item.vehicle_code}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.delIconBtn} onPress={() => handleDelete(item)}>
                      <Trash2 size={14} color={colors.red} />
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Car size={36} color={colors.muted} />
              <Text style={styles.emptyText}>
                {lang === 'fr'
                  ? 'Aucun véhicule dans votre parc. Appuyez sur + pour en ajouter un.'
                  : 'Your garage is empty. Tap + to add your first vehicle.'}
              </Text>
            </View>
          }
        />
      )}

      <FormModal
        visible={modalOpen}
        title={lang === 'fr' ? 'Ajouter un véhicule au parc' : 'Add vehicle to garage'}
        onClose={() => setModalOpen(false)}
      >
              <TouchableOpacity
                style={[styles.input, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                onPress={() => setPicker('brand')}
              >
                <Text style={{ color: brandName ? colors.text : colors.muted }}>
                  {brandName || (lang === 'fr' ? 'Marque (ex: Toyota) *' : 'Make (e.g. Toyota) *')}
                </Text>
                <ChevronDown size={16} color={colors.muted} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.input, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                onPress={() => setPicker('model')}
              >
                <Text style={{ color: modelName ? colors.text : colors.muted }}>
                  {modelName || (lang === 'fr' ? 'Modèle (ex: Corolla) *' : 'Model (e.g. Corolla) *')}
                </Text>
                <ChevronDown size={16} color={colors.muted} />
              </TouchableOpacity>
              <TextInput
                value={plateNumber}
                onChangeText={setPlateNumber}
                placeholder={lang === 'fr' ? 'Immatriculation (ex: LT 123 AB)' : 'Plate number (e.g. LT 123 AB)'}
                placeholderTextColor={colors.muted}
                style={styles.input}
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TextInput
                  value={year}
                  onChangeText={setYear}
                  placeholder={lang === 'fr' ? 'Année' : 'Year'}
                  keyboardType="numeric"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { flex: 1 }]}
                />
                <TextInput
                  value={mileageKm}
                  onChangeText={setMileageKm}
                  placeholder={lang === 'fr' ? 'Kilométrage' : 'Mileage'}
                  keyboardType="numeric"
                  placeholderTextColor={colors.muted}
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
              <DatePickerField
                value={insuranceExp}
                onChange={setInsuranceExp}
                placeholder={lang === 'fr' ? 'Fin assurance' : 'Insurance expiry'}
                modalTitle={lang === 'fr' ? 'Fin assurance' : 'Insurance expiry'}
              />
              <DatePickerField
                value={techVisitExp}
                onChange={setTechVisitExp}
                placeholder={lang === 'fr' ? 'Fin visite technique' : 'Inspection expiry'}
                modalTitle={lang === 'fr' ? 'Fin visite technique' : 'Inspection expiry'}
              />
              <DatePickerField
                value={vignetteExp}
                onChange={setVignetteExp}
                placeholder={lang === 'fr' ? 'Fin vignette' : 'Road tax expiry'}
                modalTitle={lang === 'fr' ? 'Fin vignette' : 'Road tax expiry'}
              />
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder={lang === 'fr' ? 'Notes (ex: Prochaine vidange...)' : 'Notes (e.g. Next oil change...)'}
                placeholderTextColor={colors.muted}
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
                      <X size={12} color={colors.white} />
                    </TouchableOpacity>
                  </View>
                ) : null}
                <TouchableOpacity style={styles.photoPickerBtn} onPress={handlePickPhoto}>
                  <Camera size={16} color={colors.orange} />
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
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.saveBtnText}>{t.common.save}</Text>
                )}
              </TouchableOpacity>
      </FormModal>

      <SelectModal
        visible={picker === 'brand'}
        title={lang === 'fr' ? 'Choisir une marque' : 'Select make'}
        options={(meta?.brands ?? []).map((b) => ({
          value: String(b.id),
          label: b.name,
        }))}
        selectedValue={selectedBrandId}
        searchable
        allowClear={false}
        onSelect={(val) => {
          const found = (meta?.brands ?? []).find((b) => String(b.id) === val);
          setSelectedBrandId(val);
          setBrandName(found?.name ?? '');
          setModelName('');
        }}
        onClose={() => setPicker(null)}
      />

      <SelectModal
        visible={picker === 'model'}
        title={lang === 'fr' ? 'Choisir un modèle' : 'Select model'}
        options={(() => {
          const b = (meta?.brands ?? []).find((br) => String(br.id) === selectedBrandId);
          return (b?.car_models ?? []).map((m) => ({
            value: m.name,
            label: m.name,
          }));
        })()}
        selectedValue={modelName}
        searchable
        allowClear={false}
        onSelect={(val) => setModelName(val)}
        onClose={() => setPicker(null)}
      />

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

      <FormModal
        visible={qrManualOpen}
        title={lang === 'fr' ? 'Consulter un carnet QR' : 'Open QR Vehicle Log'}
        onClose={() => setQrManualOpen(false)}
      >
        <View style={{ gap: 10 }}>
          <Text style={styles.cardSub}>
            {lang === 'fr'
              ? 'Saisissez le code véhicule (ex: MA-XXXX) ou collez le lien du QR Code :'
              : 'Enter the vehicle code (e.g. MA-XXXX) or paste the QR Code link:'}
          </Text>
          <TextInput
            value={qrManualInput}
            onChangeText={setQrManualInput}
            placeholder="MA-XXXX"
            placeholderTextColor={colors.muted}
            autoCapitalize="characters"
            style={styles.input}
          />
          <TouchableOpacity style={styles.saveBtn} onPress={handleOpenManualQr}>
            <Text style={styles.saveBtnText}>
              {lang === 'fr' ? 'Voir l’historique' : 'View history'}
            </Text>
          </TouchableOpacity>
        </View>
      </FormModal>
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
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <TouchableOpacity style={styles.shortcutItem} onPress={onPress}>
      <View style={styles.shortcutIcon}>
        <Icon size={17} color={colors.orange} />
      </View>
      <Text style={styles.shortcutLabel} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.orange,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  shortcuts: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  shortcutItem: { alignItems: 'center' as const, gap: 5, flex: 1 },
  shortcutIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  shortcutLabel: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' as const },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  cardTop: { flexDirection: 'row' as const, alignItems: 'flex-start' as const, gap: 12 },
  thumb: { width: 68, height: 56, borderRadius: 10 },
  thumbPlaceholder: {
    backgroundColor: COLORS.inputBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: { color: COLORS.heading, fontSize: 15, fontWeight: '800' as const },
  cardSub: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  badgesRow: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 6, marginTop: 6 },
  expiryPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  expiryText: { fontSize: 10, fontWeight: '700' as const },
  cardFooter: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  countsText: { color: COLORS.muted, fontSize: 11 },
  footerActions: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  codePill: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    backgroundColor: COLORS.purpleSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  codeText: { color: COLORS.purple, fontSize: 11, fontWeight: '700' as const },
  delIconBtn: {
    padding: 6,
    borderRadius: 7,
    backgroundColor: COLORS.redSoft,
  },
  empty: { padding: 36, alignItems: 'center' as const, gap: 10 },
  emptyText: { color: COLORS.muted, fontSize: 14, textAlign: 'center' as const },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' as const },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    maxHeight: '88%' as const,
    gap: 10,
  },
  modalHeader: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, marginBottom: 4 },
  modalTitle: { color: COLORS.heading, fontSize: 16, fontWeight: '700' as const },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    color: COLORS.text,
    fontSize: 14,
  },
  selectInput: { justifyContent: 'center' as const },
  selectText: { color: COLORS.text, fontSize: 14 },
  photoPickerRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
  photoPreviewWrap: { position: 'relative' as const, width: 64, height: 48 },
  photoPreview: { width: 64, height: 48, borderRadius: 8, backgroundColor: COLORS.inputBg },
  removePhotoBtn: {
    position: 'absolute' as const,
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.red,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  photoPickerBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed' as const,
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orangeSoft,
    paddingHorizontal: 10,
  },
  photoPickerText: { color: COLORS.orange, fontSize: 13, fontWeight: '700' as const },
  saveBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 46,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginTop: 4,
  },
  saveBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' as const },
  guestBox: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 28,
    gap: 10,
  },
  guestTitle: { color: COLORS.heading, fontSize: 18, fontWeight: '800' as const, marginTop: 6 },
  guestSub: { color: COLORS.muted, fontSize: 14, textAlign: 'center' as const },
  loginBtn: {
    marginTop: 8,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  loginBtnText: { color: COLORS.white, fontWeight: '700' as const, fontSize: 15 },
});
