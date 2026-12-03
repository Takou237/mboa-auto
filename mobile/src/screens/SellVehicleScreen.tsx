import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Camera, ChevronDown, X } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal, type SelectOption } from '../components/SelectModal';
import { CAMEROON_NEIGHBORHOODS_BY_CITY, getNeighborhoodsForCity } from '../data/cameroonLocations';
import {
  CAMPER_BODY_TYPES,
  MOTO_BODY_TYPES,
  getBodyTypeLabel,
  getFuelLabel,
  getTransmissionLabel,
} from '../lib/format';
import { appendPhotoToFormData, pickPhotos, type PickedPhoto } from '../lib/mediaPicker';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useMeta } from '../providers/MetaProvider';
import { useTheme } from '../providers/ThemeProvider';
import { vehicleService } from '../services/vehicleService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

type PickerKind =
  | 'brand'
  | 'model'
  | 'fuel'
  | 'transmission'
  | 'body_type'
  | 'condition'
  | 'city'
  | 'neighborhood'
  | null;

export function SellVehicleScreen() {
  const navigation = useNavigation<NavProp>();
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const { meta } = useMeta();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [vehicleType, setVehicleType] = useState<'car' | 'pickup' | 'moto' | 'utility' | 'camper'>('car');
  const [brandId, setBrandId] = useState('');
  const [modelId, setModelId] = useState('');
  const [title, setTitle] = useState('');
  const [priceFcfa, setPriceFcfa] = useState('');
  const [year, setYear] = useState('2018');
  const [mileageKm, setMileageKm] = useState('80000');
  const [fuelType, setFuelType] = useState('essence');
  const [transmission, setTransmission] = useState('automatique');
  const [bodyType, setBodyType] = useState('berline');
  const [condition, setCondition] = useState('occasion_cameroun');
  const [city, setCity] = useState(user?.city || 'Douala');
  const [neighborhood, setNeighborhood] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [picker, setPicker] = useState<PickerKind>(null);
  const [submitting, setSubmitting] = useState(false);

  const handlePickPhotos = async () => {
    const remaining = Math.max(1, 8 - photos.length);
    const picked = await pickPhotos({ lang, selectionLimit: remaining });
    if (picked.length > 0) {
      setPhotos((prev) => [...prev, ...picked].slice(0, 8));
    }
  };

  const filteredBrands = useMemo(
    () =>
      (meta?.brands ?? []).filter((b) =>
        (b.car_models ?? []).some((m) => !m.vehicle_type || m.vehicle_type === vehicleType),
      ),
    [meta, vehicleType],
  );
  const selectedBrand = useMemo(
    () => meta?.brands?.find((b) => String(b.id) === brandId),
    [meta, brandId],
  );
  const models = useMemo(
    () =>
      (selectedBrand?.car_models ?? []).filter(
        (m) => !m.vehicle_type || m.vehicle_type === vehicleType,
      ),
    [selectedBrand, vehicleType],
  );
  const selectedModel = useMemo(
    () => models.find((m) => String(m.id) === modelId),
    [models, modelId],
  );

  const pickerConfig = useMemo((): {
    title: string;
    options: SelectOption[];
    searchable: boolean;
  } => {
    switch (picker) {
      case 'brand':
        return {
          title: t.home.brand,
          searchable: true,
          options: filteredBrands.map((b) => ({ value: String(b.id), label: b.name })),
        };
      case 'model':
        return {
          title: t.home.model,
          searchable: true,
          options: models.map((m) => ({ value: String(m.id), label: m.name })),
        };
      case 'fuel':
        return {
          title: t.search.fuel,
          searchable: false,
          options: (meta?.fuel_types ?? []).map((f) => ({
            value: f.value,
            label: lang === 'fr' ? f.label_fr : f.label_en,
          })),
        };
      case 'transmission':
        return {
          title: t.search.transmission,
          searchable: false,
          options: (meta?.transmissions ?? []).map((tr) => ({
            value: tr.value,
            label: lang === 'fr' ? tr.label_fr : tr.label_en,
          })),
        };
      case 'body_type': {
        const bodyList =
          vehicleType === 'moto'
            ? (meta?.moto_body_types ??
                MOTO_BODY_TYPES.map((m) => ({
                  value: m.value,
                  label_fr: m.fr,
                  label_en: m.en,
                })))
            : vehicleType === 'camper'
              ? (meta?.camper_body_types ??
                  CAMPER_BODY_TYPES.map((c) => ({
                    value: c.value,
                    label_fr: c.fr,
                    label_en: c.en,
                  })))
              : (meta?.body_types ?? []).filter((b) => b.value !== 'moto');
        return {
          title:
            vehicleType === 'moto' || vehicleType === 'camper'
              ? t.search.vehicleType
              : t.search.bodyType,
          searchable: vehicleType === 'moto' || vehicleType === 'camper',
          options: bodyList.map((b) => ({
            value: b.value,
            label: lang === 'fr' ? b.label_fr : b.label_en,
          })),
        };
      }
      case 'condition':
        return {
          title: t.search.condition,
          searchable: false,
          options: (meta?.conditions ?? []).map((c) => ({
            value: c.value,
            label: lang === 'fr' ? c.label_fr : c.label_en,
          })),
        };
      case 'city':
        return {
          title: t.home.city,
          searchable: true,
          options: Object.keys(CAMEROON_NEIGHBORHOODS_BY_CITY).map((c) => ({
            value: c,
            label: c,
          })),
        };
      case 'neighborhood':
        return {
          title: t.sell.neighborhood,
          searchable: true,
          options: getNeighborhoodsForCity(city).map((n) => ({ value: n, label: n })),
        };
      default:
        return { title: '', options: [], searchable: false };
    }
  }, [picker, meta, filteredBrands, models, lang, city, t, vehicleType]);

  const handleSubmit = async () => {
    if (!brandId || !modelId || !title.trim() || !priceFcfa || !year || !mileageKm) {
      Alert.alert(t.common.error, t.sell.requiredFields);
      return;
    }

    setSubmitting(true);
    try {
      let payload: Record<string, unknown> | FormData;
      if (photos.length > 0) {
        const fd = new FormData();
        fd.append('vehicle_type', vehicleType);
        fd.append('brand_id', String(Number(brandId)));
        fd.append('car_model_id', String(Number(modelId)));
        fd.append('title', title.trim());
        fd.append('price_fcfa', String(Number(priceFcfa)));
        fd.append('year', String(Number(year)));
        fd.append('mileage_km', String(Number(mileageKm)));
        fd.append('fuel_type', fuelType);
        fd.append('transmission', transmission);
        fd.append('body_type', bodyType);
        fd.append('condition', condition);
        fd.append('city', city);
        if (neighborhood) fd.append('neighborhood', neighborhood);
        if (description.trim()) fd.append('description', description.trim());
        photos.forEach((p) => appendPhotoToFormData(fd, 'images[]', p));
        payload = fd;
      } else {
        payload = {
          vehicle_type: vehicleType,
          brand_id: Number(brandId),
          car_model_id: Number(modelId),
          title: title.trim(),
          price_fcfa: Number(priceFcfa),
          year: Number(year),
          mileage_km: Number(mileageKm),
          fuel_type: fuelType,
          transmission,
          body_type: bodyType,
          condition,
          city,
          neighborhood: neighborhood || null,
          description: description.trim() || null,
        };
      }
      const res = await vehicleService.createVehicle(payload);
      Alert.alert(t.common.success, t.sell.published);
      navigation.navigate('VehicleDetail', { vehicleId: res.vehicle.id });
    } catch (err) {
      Alert.alert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  // TODO(auth): réactiver le blocage lorsque l'authentification sera finalisée
  /*
  if (!token) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title={t.sell.title} subtitle={t.sell.subtitle} />
        <View style={styles.guestBox}>
          <PlusCircle size={42} color={COLORS.orange} />
          <Text style={styles.guestTitle}>{t.common.loginRequired}</Text>
          <Text style={styles.guestSub}>{t.sell.loginPrompt}</Text>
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
  */

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.sell.title} subtitle={t.sell.subtitle} />

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.typeRow}>
            {(['car', 'pickup', 'moto', 'camper', 'utility'] as const).map((vt) => (
              <TouchableOpacity
                key={vt}
                style={[styles.typePill, vehicleType === vt && styles.typePillActive]}
                onPress={() => {
                  const defaultBody: Record<typeof vt, string> = {
                    car: 'suv',
                    pickup: 'pickup',
                    moto: 'moto',
                    camper: 'camper_van',
                    utility: 'utilitaire',
                  };
                  setVehicleType(vt);
                  setBodyType(defaultBody[vt]);
                  setTransmission(vt === 'moto' ? 'manuelle' : 'automatique');
                  setBrandId('');
                  setModelId('');
                }}
              >
                <Text style={[styles.typeText, vehicleType === vt && styles.typeTextActive]}>
                  {vt === 'car'
                    ? t.home.cars
                    : vt === 'pickup'
                      ? '4x4'
                      : vt === 'moto'
                        ? t.home.motos
                        : vt === 'camper'
                          ? t.home.campers
                          : t.home.utilities}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.selectBox} onPress={() => setPicker('brand')}>
            <Text style={styles.label}>{t.home.brand} *</Text>
            <View style={styles.selectRow}>
              <Text style={styles.selectVal}>{selectedBrand?.name || t.sell.choose}</Text>
              <ChevronDown size={16} color={colors.muted} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.selectBox, !brandId && { opacity: 0.5 }]}
            disabled={!brandId}
            onPress={() => setPicker('model')}
          >
            <Text style={styles.label}>{t.home.model} *</Text>
            <View style={styles.selectRow}>
              <Text style={styles.selectVal}>{selectedModel?.name || t.sell.choose}</Text>
              <ChevronDown size={16} color={colors.muted} />
            </View>
          </TouchableOpacity>

          <Text style={styles.label}>{t.sell.vehicleTitle}</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Ex: Toyota RAV4 Limited 2019"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />

          <Text style={styles.label}>{t.sell.price}</Text>
          <TextInput
            value={priceFcfa}
            onChangeText={setPriceFcfa}
            keyboardType="numeric"
            placeholder="Ex: 11500000"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />

          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{t.sell.year}</Text>
              <TextInput
                value={year}
                onChangeText={setYear}
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{t.sell.mileage}</Text>
              <TextInput
                value={mileageKm}
                onChangeText={setMileageKm}
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.row2}>
            <TouchableOpacity
              style={[styles.selectBox, { flex: 1 }]}
              onPress={() => setPicker('fuel')}
            >
              <Text style={styles.label}>{t.search.fuel}</Text>
              <Text style={styles.selectVal}>{getFuelLabel(fuelType, lang)}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.selectBox, { flex: 1 }]}
              onPress={() => setPicker('transmission')}
            >
              <Text style={styles.label}>{t.search.transmission}</Text>
              <Text style={styles.selectVal}>{getTransmissionLabel(transmission, lang)}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.row2}>
            <TouchableOpacity
              style={[styles.selectBox, { flex: 1 }]}
              onPress={() => setPicker('body_type')}
            >
              <Text style={styles.label}>
                {vehicleType === 'moto' || vehicleType === 'camper'
                  ? t.search.vehicleType
                  : t.search.bodyType}
              </Text>
              <Text style={styles.selectVal}>{getBodyTypeLabel(bodyType, lang)}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.selectBox, { flex: 1 }]}
              onPress={() => setPicker('condition')}
            >
              <Text style={styles.label}>{t.search.condition}</Text>
              <Text style={styles.selectVal}>
                {meta?.conditions?.find((c) => c.value === condition)?.[
                  lang === 'fr' ? 'label_fr' : 'label_en'
                ] || condition}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.row2}>
            <TouchableOpacity
              style={[styles.selectBox, { flex: 1 }]}
              onPress={() => setPicker('city')}
            >
              <Text style={styles.label}>{t.home.city}</Text>
              <Text style={styles.selectVal}>{city}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.selectBox, { flex: 1 }]}
              onPress={() => setPicker('neighborhood')}
            >
              <Text style={styles.label}>{t.sell.neighborhood}</Text>
              <Text style={styles.selectVal}>{neighborhood || '—'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>{t.sell.description}</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            placeholder={t.sell.descPlaceholder}
            placeholderTextColor={colors.muted}
            style={[styles.input, { height: 90, textAlignVertical: 'top', paddingTop: 10 }]}
          />

          <Text style={styles.label}>
            {t.sell.photos} ({photos.length}/8)
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.photosRow}
          >
            {photos.length < 8 && (
              <TouchableOpacity style={styles.addPhotoBox} onPress={handlePickPhotos}>
                <Camera size={22} color={colors.orange} />
                <Text style={styles.addPhotoText}>{t.sell.addPhotos}</Text>
              </TouchableOpacity>
            )}
            {photos.map((p, idx) => (
              <View key={`${p.uri}-${idx}`} style={styles.photoThumbWrap}>
                <Image source={{ uri: p.uri }} style={styles.photoThumb} />
                <TouchableOpacity
                  style={styles.removePhotoBtn}
                  onPress={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <X size={12} color={colors.white} />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.submitText}>{t.sell.publish}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      <SelectModal
        visible={picker !== null}
        title={pickerConfig.title}
        options={pickerConfig.options}
        searchable={pickerConfig.searchable}
        allowClear={false}
        onSelect={(val) => {
          if (picker === 'brand') {
            setBrandId(val);
            setModelId('');
          } else if (picker === 'model') setModelId(val);
          else if (picker === 'fuel') setFuelType(val);
          else if (picker === 'transmission') setTransmission(val);
          else if (picker === 'body_type') setBodyType(val);
          else if (picker === 'condition') setCondition(val);
          else if (picker === 'city') {
            setCity(val);
            setNeighborhood('');
          } else if (picker === 'neighborhood') setNeighborhood(val);
        }}
        onClose={() => setPicker(null)}
      />
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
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
  scroll: { padding: 14, gap: 12, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  typeRow: { flexDirection: 'row' as const, gap: 6 },
  typePill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
  },
  typePillActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  typeText: { color: COLORS.muted, fontSize: 12, fontWeight: '600' as const },
  typeTextActive: { color: COLORS.white, fontWeight: '700' as const },
  label: { fontSize: 12, color: COLORS.muted, fontWeight: '600' as const },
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
  selectBox: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 3,
  },
  selectRow: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const },
  selectVal: { color: COLORS.text, fontSize: 14, fontWeight: '600' as const },
  row2: { flexDirection: 'row' as const, gap: 10 },
  photosRow: { flexDirection: 'row' as const, gap: 10, paddingVertical: 4 },
  addPhotoBox: {
    width: 96,
    height: 82,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed' as const,
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 4,
    paddingHorizontal: 6,
  },
  addPhotoText: { color: COLORS.orange, fontSize: 11, fontWeight: '700' as const, textAlign: 'center' as const },
  photoThumbWrap: { position: 'relative' as const, width: 96, height: 82 },
  photoThumb: { width: 96, height: 82, borderRadius: 10, backgroundColor: COLORS.inputBg },
  removePhotoBtn: {
    position: 'absolute' as const,
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  submitBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 48,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  submitText: { color: COLORS.white, fontSize: 15, fontWeight: '800' as const },
});
