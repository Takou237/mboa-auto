import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Camera, ChevronDown, X } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal, type SelectOption } from '../components/SelectModal';
import { CAMEROON_NEIGHBORHOODS_BY_CITY } from '../data/cameroonLocations';
import { pickPhotos, type PickedPhoto } from '../lib/mediaPicker';
import { appAlert } from '../providers/AlertProvider';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { sparePartService } from '../services/sparePartService';
import type { RootStackParamList } from '../navigation/types';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { SparePartMeta } from '../types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const FALLBACK_PART_TYPES = [
  { value: 'moteur', label_fr: 'Moteur & distribution', label_en: 'Engine & timing' },
  { value: 'freinage', label_fr: 'Freinage', label_en: 'Braking' },
  { value: 'suspension', label_fr: 'Suspension & direction', label_en: 'Suspension & steering' },
  { value: 'carrosserie', label_fr: 'Carrosserie & vitrage', label_en: 'Body & glass' },
  { value: 'electricite', label_fr: 'Électricité & éclairage', label_en: 'Electrical & lighting' },
  { value: 'filtration', label_fr: 'Filtration & entretien', label_en: 'Filters & maintenance' },
  { value: 'pneumatiques', label_fr: 'Pneus & jantes', label_en: 'Tires & wheels' },
  { value: 'transmission', label_fr: 'Boîte & transmission', label_en: 'Gearbox & transmission' },
  { value: 'refroidissement', label_fr: 'Refroidissement & clim', label_en: 'Cooling & A/C' },
  { value: 'autre', label_fr: 'Autre pièce', label_en: 'Other part' },
];

export function SparePartSellScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProp<RootStackParamList, 'SparePartSell'>>();
  const { user } = useAuth();
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [meta, setMeta] = useState<SparePartMeta | null>(null);
  const [listingType, setListingType] = useState<'sale' | 'rent'>(
    route.params?.initialListingType ?? 'sale',
  );
  const [title, setTitle] = useState('');
  const [partType, setPartType] = useState('moteur');
  const [vehicleCategory, setVehicleCategory] = useState<'car' | 'moto' | 'utility' | 'heavy_machinery'>('car');
  const [manufacturer, setManufacturer] = useState('');
  const [oemReference, setOemReference] = useState('');
  const [compatibleBrands, setCompatibleBrands] = useState('');
  const [compatibleModels, setCompatibleModels] = useState('');
  const [condition, setCondition] = useState<'neuf' | 'occasion' | 'reconditionne'>('neuf');
  const [priceFcfa, setPriceFcfa] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [city, setCity] = useState(user?.city || 'Douala');
  const [neighborhood, setNeighborhood] = useState('');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [picker, setPicker] = useState<'partType' | 'city' | null>(null);

  useEffect(() => {
    sparePartService.getMeta().then(setMeta).catch(() => {});
  }, []);

  const partTypeOptions: SelectOption[] = useMemo(() => {
    const list = meta?.part_types?.length ? meta.part_types : FALLBACK_PART_TYPES;
    return list.map((pt) => ({
      value: pt.value,
      label: lang === 'fr' ? pt.label_fr : pt.label_en,
    }));
  }, [meta?.part_types, lang]);

  const cityOptions: SelectOption[] = useMemo(
    () => Object.keys(CAMEROON_NEIGHBORHOODS_BY_CITY).map((c) => ({ value: c, label: c })),
    [],
  );

  const handlePickPhoto = async () => {
    const picked = await pickPhotos({ lang, selectionLimit: 1 });
    if (picked.length > 0) {
      setPhoto(picked[0]);
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      navigation.navigate('Login', { initialMode: 'login' });
      return;
    }
    if (!title.trim() || !manufacturer.trim() || !city.trim()) {
      appAlert(
        lang === 'fr' ? 'Champs requis' : 'Required fields',
        lang === 'fr'
          ? 'Veuillez renseigner le titre, le fabricant et la ville.'
          : 'Please enter the title, manufacturer, and city.',
      );
      return;
    }
    const numPrice = Number(priceFcfa) || 0;
    if (numPrice < 500) {
      appAlert(
        lang === 'fr' ? 'Prix invalide' : 'Invalid price',
        lang === 'fr'
          ? 'Le prix minimum d’une pièce est de 500 FCFA.'
          : 'Minimum price is 500 FCFA.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      const finalTitle =
        listingType === 'rent' && !title.trim().toLowerCase().startsWith('[location]')
          ? `[Location] ${title.trim()}`
          : title.trim();
      formData.append('title', finalTitle);
      formData.append('listing_type', listingType);
      formData.append('part_type', partType);
      formData.append('vehicle_category', vehicleCategory);
      formData.append('manufacturer', manufacturer.trim());
      if (oemReference.trim()) formData.append('oem_reference', oemReference.trim());
      if (compatibleBrands.trim()) formData.append('compatible_brands', compatibleBrands.trim());
      if (compatibleModels.trim()) formData.append('compatible_models', compatibleModels.trim());
      formData.append('condition', condition);
      formData.append('price_fcfa', String(numPrice));
      formData.append('quantity', String(Math.max(1, Number(quantity) || 1)));
      formData.append('city', city.trim());
      if (neighborhood.trim()) formData.append('neighborhood', neighborhood.trim());
      if (contactPhone.trim()) formData.append('contact_phone', contactPhone.trim());
      if (description.trim()) formData.append('description', description.trim());
      if (photo) {
        formData.append('image', {
          uri: photo.uri,
          type: photo.type || 'image/jpeg',
          name: photo.name || `part-${Date.now()}.jpg`,
        } as unknown as Blob);
      }

      const res = await sparePartService.create(formData);
      appAlert(
        lang === 'fr' ? 'Succès' : 'Success',
        lang === 'fr'
          ? 'Votre annonce de pièce détachée est publiée.'
          : 'Your spare part listing has been published.',
      );
      navigation.replace('SparePartDetail', { sparePartId: res.spare_part.id });
    } catch (err) {
      appAlert(
        lang === 'fr' ? 'Erreur' : 'Error',
        err instanceof Error ? err.message : 'Error',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={
          listingType === 'rent'
            ? lang === 'fr'
              ? 'Louer une pièce détachée'
              : 'Rent a spare part'
            : lang === 'fr'
              ? 'Vendre une pièce détachée'
              : 'Sell a spare part'
        }
        onBack={() => navigation.goBack()}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={styles.label}>
              {lang === 'fr' ? 'Type d’annonce' : 'Listing type'}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {(
                [
                  { key: 'sale' as const, label: lang === 'fr' ? 'Vendre' : 'Sell' },
                  { key: 'rent' as const, label: lang === 'fr' ? 'Louer' : 'Rent' },
                ]
              ).map((opt) => {
                const active = listingType === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={{
                      flex: 1,
                      paddingVertical: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: active ? colors.orange : colors.border,
                      backgroundColor: active ? colors.orangeSoft : colors.inputBg,
                      alignItems: 'center',
                    }}
                    onPress={() => setListingType(opt.key)}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '700',
                        color: active ? colors.orange : colors.textSecondary,
                      }}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
          {!user && (
            <TouchableOpacity
              style={styles.authBanner}
              onPress={() => navigation.navigate('Login', { initialMode: 'login' })}
            >
              <Text style={styles.authBannerText}>
                {lang === 'fr'
                  ? 'Connectez-vous pour publier une pièce détachée.'
                  : 'Sign in to publish a spare part.'}
              </Text>
            </TouchableOpacity>
          )}

          {/* Photo */}
          <View style={styles.card}>
            <Text style={styles.label}>{lang === 'fr' ? 'Photo de la pièce' : 'Part photo'}</Text>
            {photo ? (
              <View style={styles.photoPreviewBox}>
                <Image source={{ uri: photo.uri }} style={styles.photoPreview} />
                <TouchableOpacity
                  style={styles.removePhotoBtn}
                  onPress={() => setPhoto(null)}
                >
                  <X size={16} color={colors.white} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.photoPickBtn} onPress={handlePickPhoto}>
                <Camera size={22} color={colors.orange} />
                <Text style={styles.photoPickText}>
                  {lang === 'fr' ? 'Ajouter une photo' : 'Add a photo'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>
              {lang === 'fr' ? 'Titre de l’annonce *' : 'Listing title *'}
            </Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder={lang === 'fr' ? 'ex: Plaquettes de frein Bosch Toyota RAV4' : 'e.g. Bosch brake pads'}
              placeholderTextColor={colors.muted}
            />

            <Text style={styles.label}>
              {lang === 'fr' ? 'Catégorie de véhicule *' : 'Vehicle category *'}
            </Text>
            <View style={styles.pillsWrap}>
              {(
                [
                  { value: 'car', label: lang === 'fr' ? 'Voiture' : 'Car' },
                  { value: 'moto', label: 'Moto' },
                  { value: 'utility', label: lang === 'fr' ? 'Utilitaire' : 'Utility' },
                  { value: 'heavy_machinery', label: lang === 'fr' ? 'Engin lourd' : 'Heavy' },
                ] as const
              ).map((vc) => {
                const active = vehicleCategory === vc.value;
                return (
                  <TouchableOpacity
                    key={vc.value}
                    style={[styles.pill, active && styles.pillActive]}
                    onPress={() => setVehicleCategory(vc.value)}
                  >
                    <Text style={[styles.pillText, active && styles.pillTextActive]}>
                      {vc.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity style={styles.selectBox} onPress={() => setPicker('partType')}>
              <Text style={styles.selectLabel}>
                {lang === 'fr' ? 'Type de pièce *' : 'Part type *'}
              </Text>
              <View style={styles.selectRow}>
                <Text style={styles.selectValue}>
                  {partTypeOptions.find((o) => o.value === partType)?.label || partType}
                </Text>
                <ChevronDown size={16} color={colors.muted} />
              </View>
            </TouchableOpacity>

            <Text style={styles.label}>{lang === 'fr' ? 'Fabricant *' : 'Manufacturer *'}</Text>
            <TextInput
              style={styles.input}
              value={manufacturer}
              onChangeText={setManufacturer}
              placeholder="ex: Bosch, Denso, Valeo, Toyota OEM..."
              placeholderTextColor={colors.muted}
            />

            <Text style={styles.label}>{lang === 'fr' ? 'Référence OEM' : 'OEM reference'}</Text>
            <TextInput
              style={styles.input}
              value={oemReference}
              onChangeText={setOemReference}
              placeholder="ex: 04465-42180"
              placeholderTextColor={colors.muted}
            />

            <Text style={styles.label}>
              {lang === 'fr' ? 'Marques compatibles' : 'Compatible brands'}
            </Text>
            <TextInput
              style={styles.input}
              value={compatibleBrands}
              onChangeText={setCompatibleBrands}
              placeholder="ex: Toyota, Lexus"
              placeholderTextColor={colors.muted}
            />

            <Text style={styles.label}>
              {lang === 'fr' ? 'Modèles compatibles' : 'Compatible models'}
            </Text>
            <TextInput
              style={styles.input}
              value={compatibleModels}
              onChangeText={setCompatibleModels}
              placeholder="ex: RAV4 2015-2021, Camry"
              placeholderTextColor={colors.muted}
            />

            <Text style={styles.label}>{lang === 'fr' ? 'État *' : 'Condition *'}</Text>
            <View style={styles.pillsWrap}>
              {(
                [
                  { value: 'neuf', label: lang === 'fr' ? 'Neuf' : 'New' },
                  { value: 'occasion', label: lang === 'fr' ? 'Occasion' : 'Used' },
                  { value: 'reconditionne', label: lang === 'fr' ? 'Reconditionné' : 'Refurbished' },
                ] as const
              ).map((c) => {
                const active = condition === c.value;
                return (
                  <TouchableOpacity
                    key={c.value}
                    style={[styles.pill, active && styles.pillActive]}
                    onPress={() => setCondition(c.value)}
                  >
                    <Text style={[styles.pillText, active && styles.pillTextActive]}>
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.row2}>
              <View style={{ flex: 2 }}>
                <Text style={styles.label}>{lang === 'fr' ? 'Prix (FCFA) *' : 'Price (FCFA) *'}</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={priceFcfa}
                  onChangeText={(v) => setPriceFcfa(v.replace(/\D/g, ''))}
                  placeholder="ex: 25000"
                  placeholderTextColor={colors.muted}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>{lang === 'fr' ? 'Quantité' : 'Qty'}</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={quantity}
                  onChangeText={(v) => setQuantity(v.replace(/\D/g, ''))}
                  placeholder="1"
                  placeholderTextColor={colors.muted}
                />
              </View>
            </View>

            <TouchableOpacity style={styles.selectBox} onPress={() => setPicker('city')}>
              <Text style={styles.selectLabel}>{lang === 'fr' ? 'Ville *' : 'City *'}</Text>
              <View style={styles.selectRow}>
                <Text style={styles.selectValue}>{city}</Text>
                <ChevronDown size={16} color={colors.muted} />
              </View>
            </TouchableOpacity>

            <Text style={styles.label}>{lang === 'fr' ? 'Quartier' : 'Neighborhood'}</Text>
            <TextInput
              style={styles.input}
              value={neighborhood}
              onChangeText={setNeighborhood}
              placeholder="ex: Akwa, Bonapriso, Bastos..."
              placeholderTextColor={colors.muted}
            />

            <Text style={styles.label}>
              {lang === 'fr' ? 'Téléphone de contact' : 'Contact phone'}
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="phone-pad"
              value={contactPhone}
              onChangeText={setContactPhone}
              placeholder="+237 6XX XX XX XX"
              placeholderTextColor={colors.muted}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]}
              multiline
              value={description}
              onChangeText={setDescription}
              placeholder={
                lang === 'fr'
                  ? 'Détails complémentaires sur la pièce, compatibilité, livraison...'
                  : 'Extra details about the part, compatibility, delivery...'
              }
              placeholderTextColor={colors.muted}
            />
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
            disabled={submitting}
            onPress={handleSubmit}
          >
            {submitting ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.submitBtnText}>
                {lang === 'fr' ? 'Publier la pièce détachée' : 'Publish spare part'}
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <SelectModal
        visible={picker !== null}
        title={
          picker === 'partType'
            ? lang === 'fr'
              ? 'Type de pièce'
              : 'Part type'
            : lang === 'fr'
              ? 'Ville'
              : 'City'
        }
        options={picker === 'partType' ? partTypeOptions : cityOptions}
        searchable
        selectedValue={picker === 'partType' ? partType : city}
        onSelect={(val) => {
          if (picker === 'partType') setPartType(val);
          else setCity(val);
        }}
        onClose={() => setPicker(null)}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  authBanner: {
    backgroundColor: colors.orangeSoft,
    borderWidth: 1,
    borderColor: colors.orange,
    borderRadius: 12,
    padding: 12,
  },
  authBannerText: { color: colors.orange, fontWeight: '700' as const, fontSize: 13 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
  },
  label: { fontSize: 12, fontWeight: '700' as const, color: colors.textSecondary },
  input: {
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.heading,
  },
  row2: { flexDirection: 'row' as const, gap: 10 },
  pillsWrap: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8 },
  pill: {
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pillActive: { backgroundColor: colors.orangeSoft, borderColor: colors.orange },
  pillText: { fontSize: 12, fontWeight: '600' as const, color: colors.textSecondary },
  pillTextActive: { color: colors.orange, fontWeight: '700' as const },
  selectBox: {
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  selectLabel: { fontSize: 11, color: colors.muted, fontWeight: '600' as const },
  selectRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  selectValue: { fontSize: 14, fontWeight: '600' as const, color: colors.heading },
  photoPickBtn: {
    height: 110,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed' as const,
    borderColor: colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: colors.inputBg,
  },
  photoPickText: { fontSize: 13, fontWeight: '700' as const, color: colors.orange },
  photoPreviewBox: {
    height: 180,
    borderRadius: 12,
    overflow: 'hidden' as const,
    position: 'relative' as const,
  },
  photoPreview: { width: '100%' as const, height: '100%' as const },
  removePhotoBtn: {
    position: 'absolute' as const,
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  submitBtn: {
    backgroundColor: colors.orange,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  submitBtnText: { color: colors.white, fontSize: 15, fontWeight: '800' as const },
});
