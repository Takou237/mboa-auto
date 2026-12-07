import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import {
  type CompositeNavigationProp,
  useFocusEffect,
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowLeft,
  Car,
  CheckCircle2,
  ChevronRight,
  Circle,
  FileText,
  FolderOpen,
  MapPin,
  RotateCcw,
  Sliders,
  Trash2,
  X,
  Zap,
} from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import {
  Step1VehicleDataForm,
  Step2EquipmentForm,
  Step3DetailsForm,
  Step4ContactForm,
} from '../components/sell/SellStepForms';
import { resolveMediaUrl } from '../lib/config';
import { formatFcfa } from '../lib/format';
import { appendPhotoToFormData, pickPhotos, type PickedPhoto } from '../lib/mediaPicker';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useMeta } from '../providers/MetaProvider';
import { useTheme } from '../providers/ThemeProvider';
import { vehicleService } from '../services/vehicleService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { Vehicle, VehicleImage } from '../types';
import { createInitialSellDraft, type SellDraftData } from '../types/sellFlow';
import { appAlert } from '../providers/AlertProvider';

type NavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'SellTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;
type StepId = 1 | 2 | 3 | 4;

const STEP_MAX_SUBSTEPS: Record<StepId, number> = {
  1: 3,
  2: 5,
  3: 3,
  4: 3,
};

export function SellVehicleScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<
    RouteProp<MainTabParamList, 'SellTab'> | RouteProp<RootStackParamList, 'SellVehicle'>
  >();
  const { user, token } = useAuth();
  const { lang, t } = useLanguage();
  const { meta } = useMeta();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 12) + 8;

  const [draft, setDraft] = useState<SellDraftData>(() =>
    createInitialSellDraft(user?.name || '', user?.city || 'Douala', user?.phone || ''),
  );
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [existingImages, setExistingImages] = useState<VehicleImage[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<number[]>([]);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [activeStep, setActiveStep] = useState<StepId | null>(null);
  const [subStep, setSubStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [draftsModalOpen, setDraftsModalOpen] = useState(false);
  const [savedDrafts, setSavedDrafts] = useState<Vehicle[]>([]);
  const [loadingDrafts, setLoadingDrafts] = useState(false);

  // Hide bottom tab bar when inside a step (1..4), restore when back on the hub
  useEffect(() => {
    navigation.setOptions({
      tabBarStyle:
        activeStep !== null
          ? { display: 'none' }
          : {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              height: 56 + bottomPadding,
              paddingBottom: bottomPadding,
              paddingTop: 6,
            },
    });
  }, [activeStep, navigation, colors.surface, colors.border, bottomPadding]);

  const loadSavedDrafts = useCallback(async () => {
    if (!token) return;
    setLoadingDrafts(true);
    try {
      const res = await vehicleService.getMyVehicles();
      setSavedDrafts((res.vehicles ?? []).filter((v) => v.status === 'draft'));
    } catch {
      setSavedDrafts([]);
    } finally {
      setLoadingDrafts(false);
    }
  }, [token]);

  const openDraftsModal = () => {
    if (!token) {
      appAlert(t.common.loginRequired, t.sell.loginPrompt, [
        { text: t.common.cancel, style: 'cancel' },
        { text: t.auth.signIn, onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    setDraftsModalOpen(true);
    loadSavedDrafts();
  };

  const handleDeleteDraft = (id: number) => {
    appAlert(
      t.common.delete,
      lang === 'fr' ? 'Supprimer ce brouillon ?' : 'Delete this draft?',
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.common.delete,
          style: 'destructive',
          onPress: async () => {
            try {
              await vehicleService.deleteVehicle(id);
              setSavedDrafts((prev) => prev.filter((d) => d.id !== id));
            } catch (err) {
              appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
            }
          },
        },
      ],
    );
  };

  const editVehicleId = route.params?.editVehicleId;
  const parkVehicle = route.params?.parkVehicle;
  const paramNonce = route.params?.nonce;
  const initialListingType = route.params?.initialListingType;

  useEffect(() => {
    if (!initialListingType || editVehicleId) return;
    setDraft((prev) => ({
      ...prev,
      listingType: initialListingType,
    }));
  }, [initialListingType, paramNonce, editVehicleId]);

  // Hydrate existing listing when editing
  useEffect(() => {
    if (!editVehicleId) return;
    let active = true;
    setLoadingEdit(true);
    setActiveStep(null);
    setSubStep(1);
    setPhotos([]);
    vehicleService
      .getById(editVehicleId)
      .then((res) => {
        if (!active) return;
        const vehicle = 'vehicle' in res ? res.vehicle : res;
        const vd = (vehicle.vehicle_details_json || {}) as Partial<SellDraftData>;
        const ed = (vehicle.equipment_details_json || {}) as Partial<SellDraftData>;
        const cd = (vehicle.contact_details_json || {}) as Partial<SellDraftData>;
        const cs = (vehicle.completed_steps_json || {}) as Partial<SellDraftData['completedSteps']>;

        const brandPrefix = vehicle.brand?.name ? `${vehicle.brand.name} ` : '';
        const titleSuffix = vehicle.title.startsWith(brandPrefix)
          ? vehicle.title.slice(brandPrefix.length)
          : vehicle.title;

        setDraft((prev) => ({
          ...createInitialSellDraft(user?.name || '', user?.city || 'Douala', user?.phone || ''),
          ...vd,
          ...ed,
          ...cd,
          vehicleId: vehicle.id,
          sellerType: vehicle.seller_type || prev.sellerType,
          listingType: vehicle.listing_type || 'sale',
          vehicleType: vehicle.vehicle_type,
          brandId: String(vehicle.brand_id),
          brandName: vehicle.brand?.name || '',
          carModelId: String(vehicle.car_model_id),
          modelName: vehicle.car_model?.name || '',
          year: String(vehicle.year),
          month: String(vehicle.first_registration_month || 1),
          mileageKm: String(vehicle.mileage_km),
          doors: (vehicle.doors as SellDraftData['doors']) || prev.doors,
          seats: vehicle.seats ? String(vehicle.seats) : prev.seats,
          bodyType: vehicle.body_type,
          fuelType: vehicle.fuel_type,
          powerValue: vehicle.power_hp ? String(vehicle.power_hp) : '',
          transmission: vehicle.transmission,
          condition: vehicle.condition,
          city: vehicle.city,
          neighborhood: vehicle.neighborhood || '',
          exteriorColor: vehicle.color || ed.exteriorColor || '',
          youtubeUrl: vehicle.youtube_url || '',
          titleSuffix,
          description: vehicle.description || '',
          priceFcfa: vehicle.price_fcfa ? String(vehicle.price_fcfa) : '',
          rentPeriod: vehicle.rent_period || 'day',
          priceType: vehicle.price_type || 'fixe',
          completedSteps: {
            step1: cs.step1 ?? true,
            step2: cs.step2 ?? Boolean(vehicle.features && vehicle.features.length > 0),
            step3:
              cs.step3 ??
              vehicle.price_fcfa >= ((vehicle.listing_type || 'sale') === 'rent' ? 1000 : 100000),
            step4: cs.step4 ?? true,
          },
        }));
        setExistingImages(vehicle.images ?? []);
        setRemovedImageIds([]);
      })
      .catch((err) => {
        if (active) {
          appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
        }
      })
      .finally(() => {
        if (active) setLoadingEdit(false);
      });
    return () => {
      active = false;
    };
  }, [editVehicleId, paramNonce, t.common.error, user?.city, user?.name, user?.phone]);

  // Pre-fill from Mon Parc vehicle
  useEffect(() => {
    if (!parkVehicle || !meta?.brands) return;
    const brandNameLower = parkVehicle.brand_name.toLowerCase();
    const modelNameLower = parkVehicle.model_name.toLowerCase();
    const matchedBrand = meta.brands.find((b) => b.name.toLowerCase() === brandNameLower);
    const matchedModel = matchedBrand?.car_models?.find(
      (m) => m.name.toLowerCase() === modelNameLower,
    );

    setActiveStep(null);
    setSubStep(1);
    setPhotos([]);
    setExistingImages([]);
    setRemovedImageIds([]);
    setDraft((prev) => ({
      ...createInitialSellDraft(user?.name || '', user?.city || 'Douala', user?.phone || ''),
      parkVehicleId: String(parkVehicle.id),
      brandId: matchedBrand ? String(matchedBrand.id) : '',
      brandName: matchedBrand ? matchedBrand.name : parkVehicle.brand_name,
      carModelId: matchedModel ? String(matchedModel.id) : '',
      modelName: matchedModel ? matchedModel.name : parkVehicle.model_name,
      vehicleType: matchedModel?.vehicle_type || prev.vehicleType,
      year: parkVehicle.year ? String(parkVehicle.year) : prev.year,
      mileageKm:
        typeof parkVehicle.mileage_km === 'number'
          ? String(parkVehicle.mileage_km)
          : prev.mileageKm,
      fuelType: (parkVehicle.fuel_type as SellDraftData['fuelType']) || prev.fuelType,
      transmission:
        (parkVehicle.transmission as SellDraftData['transmission']) || prev.transmission,
      titleSuffix: matchedModel?.name || parkVehicle.model_name,
    }));
  }, [parkVehicle, paramNonce, meta?.brands, user?.city, user?.name, user?.phone]);

  const completedCount = useMemo(() => {
    const cs = draft.completedSteps;
    return [cs.step1, cs.step2, cs.step3, cs.step4].filter(Boolean).length;
  }, [draft.completedSteps]);

  const previewTitle = useMemo(() => {
    const base = `${draft.brandName} ${draft.titleSuffix || draft.modelName}`.trim();
    return base || (lang === 'fr' ? 'Nouvelle annonce' : 'New listing');
  }, [draft.brandName, draft.modelName, draft.titleSuffix, lang]);

  const handleStepBack = useCallback(() => {
    if (subStep > 1) {
      setSubStep((s) => s - 1);
    } else {
      setActiveStep(null);
      setSubStep(1);
    }
  }, [subStep]);

  // Intercept Android hardware back button while inside a sell step (1..4)
  useFocusEffect(
    useCallback(() => {
      if (activeStep === null) return undefined;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        handleStepBack();
        return true;
      });
      return () => sub.remove();
    }, [activeStep, handleStepBack]),
  );

  const handlePickPhotos = async () => {
    const remaining = Math.max(1, 15 - (photos.length + existingImages.length));
    const picked = await pickPhotos({ lang, selectionLimit: remaining, allowVideo: true });
    if (picked.length > 0) {
      setPhotos((prev) => [...prev, ...picked].slice(0, Math.max(0, 15 - existingImages.length)));
    }
  };

  const handleRemovePhoto = (idx: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRemoveExistingImage = (imageId: number) => {
    setExistingImages((prev) => prev.filter((img) => img.id !== imageId));
    setRemovedImageIds((prev) => (prev.includes(imageId) ? prev : [...prev, imageId]));
  };

  const openStep = (step: StepId) => {
    setActiveStep(step);
    setSubStep(1);
  };

  const handleStepNext = () => {
    if (!activeStep) return;
    const max = STEP_MAX_SUBSTEPS[activeStep];
    if (subStep < max) {
      setSubStep((s) => s + 1);
      return;
    }
    const key = `step${activeStep}` as keyof SellDraftData['completedSteps'];
    setDraft((prev) => ({
      ...prev,
      completedSteps: { ...prev.completedSteps, [key]: true },
    }));
    setActiveStep(null);
    setSubStep(1);
  };

  const buildFormData = (status: 'draft' | 'active'): FormData => {
    const fd = new FormData();
    const fullTitle = `${draft.brandName} ${draft.titleSuffix || draft.modelName}`.trim();
    const powerHp =
      draft.powerValue && draft.powerUnit === 'kW'
        ? Math.round(Number(draft.powerValue) * 1.36)
        : Number(draft.powerValue) || null;

    const aggregatedFeatures = Array.from(
      new Set([
        ...draft.assistSystems,
        ...(draft.cruiseControl ? [draft.cruiseControl] : []),
        ...(draft.climatisation ? [draft.climatisation] : []),
        ...(draft.parkingCamera ? ['Caméra de recul'] : []),
        ...(draft.parkingCamera360 ? ['Caméra 360°'] : []),
        ...draft.comfortSeatsOther,
        ...draft.comfortAdditional,
        ...draft.infotainmentMultimedia,
        ...draft.infotainmentControl,
        ...draft.infotainmentConnectivity,
        ...draft.infotainmentInstruments,
        ...draft.extrasTires,
        ...draft.extrasSpecial,
        ...draft.extrasOther,
      ]),
    );

    const fields: Record<string, string> = {
      brand_id: draft.brandId,
      car_model_id: draft.carModelId,
      vehicle_type: draft.vehicleType,
      listing_type: draft.listingType,
      title: fullTitle || 'Véhicule',
      description: draft.description.trim(),
      youtube_url: draft.youtubeUrl.trim(),
      price_fcfa: String(Number(draft.priceFcfa) || 0),
      ...(draft.listingType === 'rent' ? { rent_period: draft.rentPeriod } : {}),
      price_type: draft.priceType,
      seller_type: draft.sellerType,
      status,
      year: draft.year || '2018',
      first_registration_month: draft.month || '1',
      mileage_km: String(Number(draft.mileageKm) || 0),
      fuel_type: draft.fuelType,
      transmission: draft.transmission,
      body_type: draft.bodyType,
      doors: draft.doors,
      seats: draft.seats,
      color: draft.exteriorColor,
      condition: draft.condition,
      city: draft.city || 'Douala',
      neighborhood: draft.neighborhood,
    };

    if (powerHp) fields.power_hp = String(powerHp);
    if (draft.parkVehicleId) fields.park_vehicle_id = draft.parkVehicleId;

    Object.entries(fields).forEach(([k, v]) => {
      if (v !== '' && v !== undefined && v !== null) {
        fd.append(k, v);
      }
    });

    fd.append('features', JSON.stringify(aggregatedFeatures));
    fd.append(
      'vehicle_details_json',
      JSON.stringify({
        slidingDoor: draft.slidingDoor,
        powerUnit: draft.powerUnit,
        displacementCc: draft.displacementCc,
        paddleShifters: draft.paddleShifters,
        driveType: draft.driveType,
        emissionClass: draft.emissionClass,
        ecoBadge: draft.ecoBadge,
        particulateFilter: draft.particulateFilter,
        startStop: draft.startStop,
        consumptionCombined: draft.consumptionCombined,
        consumptionUrban: draft.consumptionUrban,
        consumptionExtra: draft.consumptionExtra,
        co2Emission: draft.co2Emission,
        ownersCount: draft.ownersCount,
        damagedVehicle: draft.damagedVehicle,
        accidentVehicle: draft.accidentVehicle,
        drivable: draft.drivable,
        nonSmoker: draft.nonSmoker,
        huMonth: draft.huMonth,
        huYear: draft.huYear,
        fullServiceHistory: draft.fullServiceHistory,
        warranty: draft.warranty,
        saleTiming: draft.saleTiming,
      }),
    );
    fd.append(
      'equipment_details_json',
      JSON.stringify({
        exteriorColor: draft.exteriorColor,
        metallic: draft.metallic,
        interiorMaterial: draft.interiorMaterial,
        interiorColor: draft.interiorColor,
        assistSystems: draft.assistSystems,
        cruiseControl: draft.cruiseControl,
        speedLimiter: draft.speedLimiter,
        distanceWarning: draft.distanceWarning,
        airbags: draft.airbags,
        isofix: draft.isofix,
        isofixPassenger: draft.isofixPassenger,
        headlights: draft.headlights,
        headlightWasher: draft.headlightWasher,
        glareFreeHighBeam: draft.glareFreeHighBeam,
        highBeamAssist: draft.highBeamAssist,
        daytimeLights: draft.daytimeLights,
        corneringLights: draft.corneringLights,
        fogLights: draft.fogLights,
        alarmSystem: draft.alarmSystem,
        immobilizer: draft.immobilizer,
        climatisation: draft.climatisation,
        auxHeating: draft.auxHeating,
        heatedWindshield: draft.heatedWindshield,
        heatedSteeringWheel: draft.heatedSteeringWheel,
        parkingAuto: draft.parkingAuto,
        parkingAcousticFront: draft.parkingAcousticFront,
        parkingAcousticRear: draft.parkingAcousticRear,
        parkingCamera: draft.parkingCamera,
        parkingCamera360: draft.parkingCamera360,
        heatedSeatsFront: draft.heatedSeatsFront,
        heatedSeatsRear: draft.heatedSeatsRear,
        electricSeatsFront: draft.electricSeatsFront,
        electricSeatsRear: draft.electricSeatsRear,
        comfortSeatsOther: draft.comfortSeatsOther,
        comfortAdditional: draft.comfortAdditional,
        infotainmentMultimedia: draft.infotainmentMultimedia,
        infotainmentControl: draft.infotainmentControl,
        infotainmentConnectivity: draft.infotainmentConnectivity,
        infotainmentInstruments: draft.infotainmentInstruments,
        extrasTires: draft.extrasTires,
        breakdownAssist: draft.breakdownAssist,
        tirePressureMonitor: draft.tirePressureMonitor,
        extrasSpecial: draft.extrasSpecial,
        towBar: draft.towBar,
        extrasOther: draft.extrasOther,
      }),
    );
    fd.append(
      'contact_details_json',
      JSON.stringify({
        salutation: draft.salutation,
        firstName: draft.firstName,
        lastName: draft.lastName,
        showNameInAd: draft.showNameInAd,
        phoneCountryCode: draft.phoneCountryCode,
        phoneNumber: draft.phoneNumber,
        phoneReachability: draft.phoneReachability,
        protectedAvailability: draft.protectedAvailability,
        postalCode: draft.postalCode,
        street: draft.street,
        streetNumber: draft.streetNumber,
        country: draft.country,
      }),
    );
    fd.append('completed_steps_json', JSON.stringify(draft.completedSteps));

    if (removedImageIds.length > 0) {
      fd.append('remove_image_ids', JSON.stringify(removedImageIds));
    }
    photos.forEach((p) => appendPhotoToFormData(fd, 'images[]', p));
    return fd;
  };

  const handleSubmit = async (status: 'draft' | 'active') => {
    if (!token) {
      appAlert(t.common.loginRequired, t.sell.loginPrompt, [
        { text: t.common.cancel, style: 'cancel' },
        { text: t.auth.signIn, onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }

    if (!draft.brandId || !draft.carModelId) {
      appAlert(
        t.common.error,
        lang === 'fr'
          ? 'Veuillez sélectionner la marque et le modèle dans l’étape 1 (Données du véhicule).'
          : 'Please select the make and model in step 1 (Vehicle data).',
      );
      return;
    }

    if (status === 'active') {
      if (photos.length + existingImages.length === 0) {
        appAlert(
          t.common.error,
          lang === 'fr'
            ? 'Veuillez ajouter au moins une photo du véhicule dans l’étape 3 pour publier l’annonce.'
            : 'Please add at least one vehicle photo in step 3 to publish the listing.',
        );
        return;
      }
      if (!draft.year || !draft.mileageKm || !draft.city) {
        appAlert(t.common.error, t.sell.requiredFields);
        return;
      }
      const minPrice = draft.listingType === 'rent' ? 1000 : 100000;
      if ((Number(draft.priceFcfa) || 0) < minPrice) {
        appAlert(
          t.common.error,
          draft.listingType === 'rent'
            ? lang === 'fr'
              ? 'Le tarif de location doit être d’au moins 1 000 FCFA pour publier l’annonce (étape 3).'
              : 'Rental rate must be at least 1,000 FCFA to publish the listing (step 3).'
            : lang === 'fr'
              ? 'Le prix doit être d’au moins 100 000 FCFA pour publier l’annonce (étape 3).'
              : 'Price must be at least 100,000 FCFA to publish the listing (step 3).',
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = buildFormData(status);
      const isEditing = Boolean(draft.vehicleId);
      const res = isEditing
        ? await vehicleService.updateVehicle(draft.vehicleId!, payload)
        : await vehicleService.createVehicle(payload);
      appAlert(
        t.common.success,
        status === 'draft'
          ? lang === 'fr'
            ? 'Votre brouillon a été enregistré.'
            : 'Your draft has been saved.'
          : isEditing
            ? t.listings.updated
            : t.sell.published,
      );
      setDraft(
        createInitialSellDraft(user?.name || '', user?.city || 'Douala', user?.phone || ''),
      );
      setPhotos([]);
      setExistingImages([]);
      setRemovedImageIds([]);
      setActiveStep(null);
      setSubStep(1);
      navigation.navigate('VehicleDetail', { vehicleId: res.vehicle.id });
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    appAlert(
      lang === 'fr' ? 'Réinitialiser l’annonce' : 'Reset listing',
      lang === 'fr'
        ? 'Voulez-vous effacer toutes les informations saisies ?'
        : 'Do you want to clear all entered information?',
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: lang === 'fr' ? 'Réinitialiser' : 'Reset',
          style: 'destructive',
          onPress: () => {
            setDraft(
              createInitialSellDraft(user?.name || '', user?.city || 'Douala', user?.phone || ''),
            );
            setPhotos([]);
            setExistingImages([]);
            setRemovedImageIds([]);
            setActiveStep(null);
            setSubStep(1);
          },
        },
      ],
    );
  };

  const stepsMeta = [
    {
      id: 1 as StepId,
      title: lang === 'fr' ? '1. Données du véhicule' : '1. Vehicle data',
      subtitle: draft.brandName
        ? `${draft.brandName} ${draft.modelName || ''} · ${draft.year}`
        : lang === 'fr'
          ? 'Marque, modèle, année, kilométrage, moteur, état'
          : 'Make, model, year, mileage, engine, condition',
      done: draft.completedSteps.step1,
      icon: Car,
    },
    {
      id: 2 as StepId,
      title: lang === 'fr' ? '2. Équipement' : '2. Equipment',
      subtitle:
        draft.assistSystems.length + draft.comfortAdditional.length > 0
          ? lang === 'fr'
            ? `${draft.assistSystems.length + draft.comfortAdditional.length} option(s) sélectionnée(s)`
            : `${draft.assistSystems.length + draft.comfortAdditional.length} option(s) selected`
          : lang === 'fr'
            ? 'Couleurs, sécurité, confort, multimédia, extras'
            : 'Colors, safety, comfort, multimedia, extras',
      done: draft.completedSteps.step2,
      icon: Sliders,
    },
    {
      id: 3 as StepId,
      title: lang === 'fr' ? '3. Détails de l’annonce' : '3. Listing details',
      subtitle: `${photos.length + existingImages.length} ${lang === 'fr' ? 'média(s)' : 'media'} · ${
        Number(draft.priceFcfa) > 0
          ? formatFcfa(Number(draft.priceFcfa))
          : lang === 'fr'
            ? 'Prix à définir'
            : 'Price not set'
      }`,
      done: draft.completedSteps.step3,
      icon: FileText,
    },
    {
      id: 4 as StepId,
      title: lang === 'fr' ? '4. Contact & localisation' : '4. Contact & location',
      subtitle: `${draft.city || (lang === 'fr' ? 'Ville' : 'City')}${
        draft.neighborhood ? ` · ${draft.neighborhood}` : ''
      }`,
      done: draft.completedSteps.step4,
      icon: MapPin,
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.sell.title} subtitle={t.sell.subtitle} />

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {loadingEdit ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color={colors.orange} size="large" />
            <Text style={styles.progressText}>
              {lang === 'fr' ? 'Chargement de l’annonce...' : 'Loading listing...'}
            </Text>
          </View>
        ) : activeStep === null ? (
          <>
            {(draft.vehicleId || draft.parkVehicleId) && (
              <View style={styles.contextBanner}>
                <Text style={styles.contextBannerText}>
                  {draft.vehicleId
                    ? lang === 'fr'
                      ? `Modification de l’annonce #${draft.vehicleId}`
                      : `Editing listing #${draft.vehicleId}`
                    : lang === 'fr'
                      ? 'Véhicule issu de Mon Parc · Historique d’entretien vérifié'
                      : 'Vehicle from My Park · Verified maintenance history'}
                </Text>
              </View>
            )}
            {/* Direct Sale 24h Banner */}
            {!draft.vehicleId && (
              <TouchableOpacity
                style={styles.directSaleBanner}
                onPress={() => navigation.navigate('DirectSale')}
              >
                <View style={styles.directSaleIcon}>
                  <Zap size={18} color={colors.orange} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.directSaleTitle}>
                    {lang === 'fr' ? 'Vendre en 24h (Vente directe)' : 'Sell in 24h (Direct sale)'}
                  </Text>
                  <Text style={styles.directSaleSub}>
                    {lang === 'fr'
                      ? 'Estimation immédiate & rachat chez un partenaire certifié'
                      : 'Instant estimate & buyback at a certified partner'}
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.orange} />
              </TouchableOpacity>
            )}

            {/* Summary & progress card */}
            <View style={styles.summaryCard}>
              <View style={styles.summaryTopRow}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.summaryTitle} numberOfLines={1}>
                    {previewTitle}
                  </Text>
                  <Text style={styles.summaryPrice}>
                    {Number(draft.priceFcfa) > 0
                      ? formatFcfa(Number(draft.priceFcfa))
                      : lang === 'fr'
                        ? 'Prix non défini'
                        : 'Price not set'}
                  </Text>
                </View>
                <TouchableOpacity style={styles.resetIconBtn} onPress={handleReset}>
                  <RotateCcw size={16} color={colors.muted} />
                </TouchableOpacity>
              </View>

              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${(completedCount / 4) * 100}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                {completedCount} / 4 {lang === 'fr' ? 'étapes complétées' : 'steps completed'}
              </Text>

              {/* Seller type quick switch */}
              <View style={styles.sellerRow}>
                {(['particulier', 'commercial'] as const).map((st) => {
                  const active = draft.sellerType === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      style={[styles.sellerPill, active && styles.sellerPillActive]}
                      onPress={() => setDraft((p) => ({ ...p, sellerType: st }))}
                    >
                      <Text style={[styles.sellerPillText, active && styles.sellerPillTextActive]}>
                        {st === 'particulier'
                          ? lang === 'fr'
                            ? 'Particulier'
                            : 'Private'
                          : lang === 'fr'
                            ? 'Professionnel'
                            : 'Dealer'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* 4 Step Cards */}
            <View style={styles.stepsList}>
              {stepsMeta.map((step) => {
                const Icon = step.icon;
                return (
                  <TouchableOpacity
                    key={step.id}
                    style={[styles.stepCard, step.done && styles.stepCardDone]}
                    onPress={() => openStep(step.id)}
                  >
                    <View style={[styles.stepIconBox, step.done && styles.stepIconBoxDone]}>
                      <Icon size={20} color={step.done ? colors.emerald : colors.orange} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={styles.stepTitleRow}>
                        <Text style={styles.stepTitle}>{step.title}</Text>
                        {step.done ? (
                          <CheckCircle2 size={16} color={colors.emerald} />
                        ) : (
                          <Circle size={15} color={colors.muted} />
                        )}
                      </View>
                      <Text style={styles.stepSub} numberOfLines={1}>
                        {step.subtitle}
                      </Text>
                    </View>
                    <ChevronRight size={18} color={colors.muted} />
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Publish & Draft Actions */}
            <View style={styles.actionsWrap}>
              <TouchableOpacity
                style={[styles.submitBtn, submitting && { opacity: 0.65 }]}
                disabled={submitting}
                onPress={() => handleSubmit('active')}
              >
                {submitting ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.submitText}>{t.sell.publish}</Text>
                )}
              </TouchableOpacity>

              <View style={styles.draftRow}>
                <TouchableOpacity
                  style={[styles.draftBtn, { flex: 1 }, submitting && { opacity: 0.65 }]}
                  disabled={submitting}
                  onPress={() => handleSubmit('draft')}
                >
                  <Text style={styles.draftText}>
                    {lang === 'fr' ? 'Enregistrer en brouillon' : 'Save as draft'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.draftListBtn}
                  onPress={openDraftsModal}
                  accessibilityLabel={
                    lang === 'fr' ? 'Voir les brouillons enregistrés' : 'View saved drafts'
                  }
                >
                  <FolderOpen size={20} color={colors.orange} />
                </TouchableOpacity>
              </View>
            </View>
          </>
        ) : (
          <>
            <TouchableOpacity
              style={styles.hubBackBar}
              onPress={() => {
                setActiveStep(null);
                setSubStep(1);
              }}
            >
              <ArrowLeft size={16} color={colors.orange} />
              <Text style={styles.hubBackText}>
                {lang === 'fr' ? 'Retour au résumé de l’annonce' : 'Back to listing summary'}
              </Text>
            </TouchableOpacity>

            {activeStep === 1 && (
              <Step1VehicleDataForm
                draft={draft}
                setDraft={setDraft}
                meta={meta}
                subStep={subStep}
                onBack={handleStepBack}
                onNext={handleStepNext}
              />
            )}

            {activeStep === 2 && (
              <Step2EquipmentForm
                draft={draft}
                setDraft={setDraft}
                subStep={subStep}
                onBack={handleStepBack}
                onNext={handleStepNext}
              />
            )}

            {activeStep === 3 && (
              <Step3DetailsForm
                draft={draft}
                setDraft={setDraft}
                photos={photos}
                existingImages={existingImages}
                onPickPhotos={handlePickPhotos}
                onRemovePhoto={handleRemovePhoto}
                onRemoveExistingImage={handleRemoveExistingImage}
                subStep={subStep}
                onBack={handleStepBack}
                onNext={handleStepNext}
              />
            )}

            {activeStep === 4 && (
              <Step4ContactForm
                draft={draft}
                setDraft={setDraft}
                meta={meta}
                subStep={subStep}
                onBack={handleStepBack}
                onNext={handleStepNext}
              />
            )}
          </>
        )}
      </ScrollView>

      <Modal
        visible={draftsModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setDraftsModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDraftsModalOpen(false)} />
          <SafeAreaView style={styles.modalSheet} edges={['bottom']}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {lang === 'fr' ? 'Brouillons enregistrés' : 'Saved drafts'}
              </Text>
              <TouchableOpacity onPress={() => setDraftsModalOpen(false)} hitSlop={8}>
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>
            {loadingDrafts ? (
              <View style={styles.modalCenter}>
                <ActivityIndicator color={colors.orange} size="large" />
              </View>
            ) : (
              <FlatList
                data={savedDrafts}
                keyExtractor={(item) => String(item.id)}
                contentContainerStyle={{ paddingBottom: 16, gap: 10 }}
                renderItem={({ item }) => {
                  const thumb = resolveMediaUrl(item.images?.[0]?.path);
                  return (
                    <View style={styles.draftItemCard}>
                      <TouchableOpacity
                        style={styles.draftItemMain}
                        onPress={() => {
                          setDraftsModalOpen(false);
                          navigation.navigate('MainTabs', {
                            screen: 'SellTab',
                            params: { editVehicleId: item.id, nonce: Date.now() },
                          });
                        }}
                      >
                        {thumb ? (
                          <Image source={{ uri: thumb }} style={styles.draftThumb} />
                        ) : (
                          <View style={styles.draftThumbPlaceholder}>
                            <Car size={20} color={colors.muted} />
                          </View>
                        )}
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={styles.draftItemTitle} numberOfLines={1}>
                            {item.title || `#${item.id}`}
                          </Text>
                          <Text style={styles.draftItemMeta} numberOfLines={1}>
                            {item.price_fcfa > 0
                              ? formatFcfa(item.price_fcfa)
                              : lang === 'fr'
                                ? 'Prix non défini'
                                : 'Price not set'}
                            {item.city ? ` • ${item.city}` : ''}
                          </Text>
                        </View>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.draftDelBtn}
                        onPress={() => handleDeleteDraft(item.id)}
                      >
                        <Trash2 size={16} color={colors.red} />
                      </TouchableOpacity>
                    </View>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.modalCenter}>
                    <FolderOpen size={32} color={colors.muted} />
                    <Text style={styles.draftEmptyText}>
                      {lang === 'fr' ? 'Aucun brouillon enregistré' : 'No saved drafts yet'}
                    </Text>
                  </View>
                }
              />
            )}
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 14, gap: 12, paddingBottom: 36 },
  summaryCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 10,
  },
  summaryTopRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 10,
  },
  summaryTitle: { color: COLORS.heading, fontSize: 17, fontWeight: '800' as const },
  summaryPrice: { color: COLORS.orange, fontSize: 14, fontWeight: '700' as const },
  resetIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: COLORS.inputBg,
    overflow: 'hidden' as const,
  },
  progressFill: {
    height: '100%' as const,
    backgroundColor: COLORS.orange,
    borderRadius: 999,
  },
  progressText: { color: COLORS.muted, fontSize: 12, fontWeight: '600' as const },
  sellerRow: { flexDirection: 'row' as const, gap: 8, marginTop: 2 },
  sellerPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
  },
  sellerPillActive: {
    backgroundColor: COLORS.orangeSoft,
    borderColor: COLORS.orange,
  },
  sellerPillText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' as const },
  sellerPillTextActive: { color: COLORS.orange, fontWeight: '700' as const },
  stepsList: { gap: 10 },
  stepCard: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  stepCardDone: {
    borderColor: COLORS.emerald,
  },
  stepIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  stepIconBoxDone: {
    backgroundColor: COLORS.emeraldSoft,
  },
  stepTitleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
  },
  stepTitle: { color: COLORS.heading, fontSize: 14, fontWeight: '800' as const },
  stepSub: { color: COLORS.muted, fontSize: 12 },
  actionsWrap: { gap: 10, marginTop: 4 },
  submitBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 48,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  submitText: { color: COLORS.white, fontSize: 15, fontWeight: '800' as const },
  draftRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  draftBtn: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  draftListBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  draftText: { color: COLORS.text, fontSize: 14, fontWeight: '700' as const },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end' as const,
  },
  modalSheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    maxHeight: '78%' as const,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  modalTitle: { color: COLORS.heading, fontSize: 16, fontWeight: '800' as const },
  modalCenter: { padding: 32, alignItems: 'center' as const, gap: 10 },
  draftItemCard: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: COLORS.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    gap: 10,
  },
  draftItemMain: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  draftThumb: { width: 56, height: 42, borderRadius: 8, backgroundColor: COLORS.card },
  draftThumbPlaceholder: {
    width: 56,
    height: 42,
    borderRadius: 8,
    backgroundColor: COLORS.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  draftItemTitle: { color: COLORS.heading, fontSize: 14, fontWeight: '700' as const },
  draftItemMeta: { color: COLORS.muted, fontSize: 12 },
  draftDelBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: COLORS.redSoft,
  },
  draftEmptyText: { color: COLORS.muted, fontSize: 13, textAlign: 'center' as const },
  hubBackBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingVertical: 4,
  },
  hubBackText: { color: COLORS.orange, fontSize: 13, fontWeight: '700' as const },
  loadingCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 32,
    alignItems: 'center' as const,
    gap: 10,
  },
  contextBanner: {
    backgroundColor: COLORS.orangeSoft,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.orange,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  contextBannerText: {
    color: COLORS.orange,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  directSaleBanner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.orange,
    padding: 12,
  },
  directSaleIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  directSaleTitle: { color: COLORS.heading, fontSize: 13, fontWeight: '800' as const },
  directSaleSub: { color: COLORS.muted, fontSize: 11 },
});
