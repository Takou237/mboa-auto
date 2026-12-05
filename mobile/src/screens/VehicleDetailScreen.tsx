import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Video from 'react-native-video';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Calendar,
  ChevronRight,
  ClipboardCheck,
  Eye,
  Fuel,
  Gauge,
  Heart,
  MapPin,
  Maximize2,
  MessageCircle,
  MessageSquare,
  Phone,
  PlayCircle,
  Settings2,
  Share2,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react-native';
import { FormModal } from '../components/FormModal';
import { PriceRatingBadge } from '../components/PriceRatingBadge';
import { SafeImage } from '../components/SafeImage';
import { ScreenHeader } from '../components/ScreenHeader';
import { VehicleCard } from '../components/VehicleCard';
import { useRetryOnAppActive } from '../hooks/useRetryOnAppActive';
import { PUBLIC_WEB_ORIGIN, resolveMediaUrl } from '../lib/config';
import {
  formatFcfa,
  formatKm,
  formatVehiclePrice,
  formatWhatsAppDigits,
  getBodyTypeLabel,
  getConditionLabel,
  getFuelLabel,
  getTransmissionLabel,
  isVideoUrl,
} from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useFavorites } from '../providers/FavoritesProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import { vehicleService } from '../services/vehicleService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { Vehicle } from '../types';
import { appAlert } from '../providers/AlertProvider';

type Props = NativeStackScreenProps<RootStackParamList, 'VehicleDetail'>;
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export function VehicleDetailScreen({ navigation, route }: Props) {
  const { vehicleId } = route.params;
  const { lang, t } = useLanguage();
  const { user, token } = useAuth();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [similar, setSimilar] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const fullscreenListRef = useRef<FlatList<string> | null>(null);

  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [senderName, setSenderName] = useState(user?.name ?? '');
  const [senderPhone, setSenderPhone] = useState(user?.phone ?? '');
  const [message, setMessage] = useState(t.detail.defaultInquiry);
  const [sending, setSending] = useState(false);

  const [inspectionOpen, setInspectionOpen] = useState(false);
  const [inspectionNotes, setInspectionNotes] = useState('');
  const [requestingInspection, setRequestingInspection] = useState(false);

  const loadVehicle = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setActiveImageIdx(0);
    try {
      const res = await vehicleService.getById(vehicleId);
      if ('vehicle' in res) {
        setVehicle(res.vehicle);
        setSimilar(res.similar ?? []);
      } else {
        setVehicle(res);
        setSimilar([]);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t.common.error);
    } finally {
      setLoading(false);
    }
  }, [vehicleId, t.common.error]);

  useEffect(() => {
    loadVehicle();
  }, [loadVehicle]);

  useRetryOnAppActive(Boolean(loadError), loadVehicle, loading);

  const isFav = favoriteIds.includes(vehicleId);

  const handleToggleFav = async () => {
    try {
      await toggleFavorite(vehicleId);
    } catch {
      navigation.navigate('Login');
    }
  };

  const handleWhatsApp = () => {
    const raw = vehicle?.user?.whatsapp_number || vehicle?.user?.phone;
    if (!raw) {
      setInquiryOpen(true);
      return;
    }
    const digits = formatWhatsAppDigits(raw);
    if (!digits) {
      setInquiryOpen(true);
      return;
    }
    const text = encodeURIComponent(
      t.detail.whatsappInterest
        .replace('{title}', vehicle?.title ?? '')
        .replace('{price}', formatFcfa(vehicle?.price_fcfa ?? 0)),
    );
    Linking.openURL(`https://wa.me/${digits}?text=${text}`).catch(() => {
      setInquiryOpen(true);
    });
  };

  const handleCall = () => {
    const raw = vehicle?.user?.phone || vehicle?.user?.whatsapp_number;
    if (!raw) return;
    Linking.openURL(`tel:${raw}`);
  };

  const handleSendInquiry = async () => {
    if (!senderName.trim() || !senderPhone.trim() || !message.trim()) {
      appAlert(t.common.error, t.detail.fillAllFields);
      return;
    }
    setSending(true);
    try {
      await vehicleService.sendInquiry(vehicleId, {
        sender_name: senderName.trim(),
        sender_phone: senderPhone.trim(),
        message: message.trim(),
      });
      setInquiryOpen(false);
      appAlert(t.common.success, t.detail.inquirySent);
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSending(false);
    }
  };

  const handleRequestInspection = async () => {
    setRequestingInspection(true);
    try {
      await userSpaceService.requestInspection(vehicleId, {
        buyer_notes: inspectionNotes.trim() || undefined,
      });
      setInspectionOpen(false);
      setInspectionNotes('');
      appAlert(
        t.common.success,
        lang === 'fr'
          ? 'Votre demande d’inspection pré-achat a été enregistrée.'
          : 'Your pre-purchase inspection request has been submitted.',
      );
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setRequestingInspection(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="" onBack={() => navigation.goBack()} />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.orange} />
        </View>
        {/* Inspection Request Modal */}
      <FormModal
        visible={inspectionOpen}
        title={lang === 'fr' ? 'Inspection pré-achat' : 'Pre-purchase inspection'}
        onClose={() => setInspectionOpen(false)}
      >
        <TextInput
          value={inspectionNotes}
          onChangeText={setInspectionNotes}
          placeholder={
            lang === 'fr'
              ? 'Points à vérifier en priorité (moteur, châssis, papiers...)'
              : 'Key points to check (engine, chassis, documents...)'
          }
          placeholderTextColor={colors.muted}
          multiline
          style={[styles.modalInput, { height: 96, textAlignVertical: 'top', paddingTop: 10 }]}
        />
        <TouchableOpacity
          style={styles.sendBtn}
          onPress={handleRequestInspection}
          disabled={requestingInspection}
        >
          {requestingInspection ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.sendBtnText}>
              {lang === 'fr' ? 'Envoyer la demande' : 'Submit request'}
            </Text>
          )}
        </TouchableOpacity>
      </FormModal>
    </SafeAreaView>
    );
  }

  if (loadError || !vehicle) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="" onBack={() => navigation.goBack()} />
        <View style={styles.errorCenter}>
          <Text style={styles.errorTitle}>{t.common.error}</Text>
          <Text style={styles.errorMessage}>{loadError || t.common.noResults}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadVehicle}>
            <Text style={styles.retryBtnText}>{t.common.retry}</Text>
          </TouchableOpacity>
        </View>
        {/* Inspection Request Modal */}
      <FormModal
        visible={inspectionOpen}
        title={lang === 'fr' ? 'Inspection pré-achat' : 'Pre-purchase inspection'}
        onClose={() => setInspectionOpen(false)}
      >
        <TextInput
          value={inspectionNotes}
          onChangeText={setInspectionNotes}
          placeholder={
            lang === 'fr'
              ? 'Points à vérifier en priorité (moteur, châssis, papiers...)'
              : 'Key points to check (engine, chassis, documents...)'
          }
          placeholderTextColor={colors.muted}
          multiline
          style={[styles.modalInput, { height: 96, textAlignVertical: 'top', paddingTop: 10 }]}
        />
        <TouchableOpacity
          style={styles.sendBtn}
          onPress={handleRequestInspection}
          disabled={requestingInspection}
        >
          {requestingInspection ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.sendBtnText}>
              {lang === 'fr' ? 'Envoyer la demande' : 'Submit request'}
            </Text>
          )}
        </TouchableOpacity>
      </FormModal>
    </SafeAreaView>
    );
  }

  const images = vehicle.images?.length
    ? vehicle.images.map((img) => resolveMediaUrl(img.path))
    : [resolveMediaUrl(null)];
  const sellerName =
    vehicle.user?.account_type === 'concessionnaire'
      ? vehicle.user.company_name || vehicle.user.name
      : vehicle.user?.name || t.detail.privateSeller;

  const openFullscreenGallery = (index: number) => {
    setGalleryIdx(index);
    setZoomed(false);
    setGalleryOpen(true);
  };

  const selectGalleryThumb = (index: number) => {
    setGalleryIdx(index);
    setZoomed(false);
    fullscreenListRef.current?.scrollToIndex({ index, animated: true });
  };

  const openVideo = (url: string) => {
    setActiveVideoUrl(url);
  };

  const openVideoExternal = (url: string) => {
    Linking.openURL(url).catch(() => {
      appAlert(
        t.common.error,
        lang === 'fr'
          ? 'Impossible d’ouvrir la vidéo sur cet appareil.'
          : 'Unable to open the video on this device.',
      );
    });
  };

  const handleShare = async () => {
    const url = `${PUBLIC_WEB_ORIGIN}/vehicule/${vehicle.id}`;
    const priceLabel = formatVehiclePrice(
      vehicle.price_fcfa,
      vehicle.listing_type,
      vehicle.rent_period,
      lang,
    );
    await Share.share({
      title: vehicle.title,
      message: `${vehicle.title} — ${priceLabel} (${vehicle.city})\n${url}`,
      url,
    }).catch(() => {});
  };

  const handleShareWhatsApp = () => {
    const url = `${PUBLIC_WEB_ORIGIN}/vehicule/${vehicle.id}`;
    const priceLabel = formatVehiclePrice(
      vehicle.price_fcfa,
      vehicle.listing_type,
      vehicle.rent_period,
      lang,
    );
    const text = `${vehicle.title} — ${priceLabel} (${vehicle.city}) ${url}`;
    Linking.openURL(`https://wa.me/?text=${encodeURIComponent(text)}`).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScreenHeader
        title={vehicle.brand?.name || 'MboaAuto'}
        subtitle={vehicle.city}
        onBack={() => navigation.goBack()}
        rightElement={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <TouchableOpacity onPress={handleShare} style={styles.favHeaderBtn}>
              <Share2 size={18} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleToggleFav} style={styles.favHeaderBtn}>
              <Heart
                size={20}
                color={isFav ? colors.orange : colors.text}
              fill={isFav ? colors.orange : 'transparent'}
            />
            </TouchableOpacity>
          </View>
        }
      />

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {/* Photo Gallery */}
        <View style={styles.galleryWrap}>
          <FlatList
            data={images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(_, idx) => String(idx)}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
              setActiveImageIdx(idx);
            }}
            renderItem={({ item, index }) =>
              isVideoUrl(item) ? (
                <TouchableOpacity
                  activeOpacity={0.9}
                  style={styles.videoSlide}
                  onPress={() => openVideo(item)}
                >
                  <View style={styles.videoPlayCircle}>
                    <PlayCircle size={46} color={colors.orange} />
                  </View>
                  <Text style={styles.videoSlideTitle}>
                    {lang === 'fr' ? 'Vidéo du véhicule' : 'Vehicle video'}
                  </Text>
                  <Text style={styles.videoSlideSub}>
                    {lang === 'fr' ? 'Appuyez pour lire la vidéo' : 'Tap to play video'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity activeOpacity={0.92} onPress={() => openFullscreenGallery(index)}>
                  <SafeImage uri={item} style={styles.galleryImg} resizeMode="cover" />
                </TouchableOpacity>
              )
            }
          />
          <TouchableOpacity
            style={styles.expandBtn}
            onPress={() => openFullscreenGallery(activeImageIdx)}
          >
            <Maximize2 size={15} color={colors.white} />
          </TouchableOpacity>
          <View style={styles.counterBadge}>
            <Text style={styles.counterText}>
              {activeImageIdx + 1} / {images.length}
            </Text>
          </View>
        </View>

        {/* Title & Price */}
        <View style={styles.sectionCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <View
              style={{
                paddingHorizontal: 9,
                paddingVertical: 3,
                borderRadius: 6,
                backgroundColor: vehicle.listing_type === 'rent' ? '#7C5DFA' : '#059669',
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>
                {vehicle.listing_type === 'rent'
                  ? lang === 'fr'
                    ? 'À louer'
                    : 'For rent'
                  : lang === 'fr'
                    ? 'À vendre'
                    : 'For sale'}
              </Text>
            </View>
          </View>
          <Text style={styles.title}>{vehicle.title}</Text>
          <View style={styles.priceRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Text style={styles.price}>
                {formatVehiclePrice(vehicle.price_fcfa, vehicle.listing_type, vehicle.rent_period, lang)}
              </Text>
              {vehicle.price_type === 'negociable' && (
                <View style={styles.negoBadge}>
                  <Text style={styles.negoBadgeText}>Négociable</Text>
                </View>
              )}
            </View>
            <PriceRatingBadge rating={vehicle.price_rating} lang={lang} size="md" />
          </View>
          {vehicle.has_verified_history && (
            <View style={styles.verifiedBadge}>
              <ShieldCheck size={14} color={colors.emerald} />
              <Text style={styles.verifiedBadgeText}>Historique d’entretien vérifié</Text>
            </View>
          )}
          <View style={styles.metaRow}>
            <View style={styles.locationRow}>
              <MapPin size={14} color={colors.orange} />
              <Text style={styles.locationText}>
                {vehicle.city}
                {vehicle.neighborhood ? ` • ${vehicle.neighborhood}` : ''}
              </Text>
            </View>
            {typeof vehicle.views_count === 'number' && (
              <View style={styles.viewsRow}>
                <Eye size={14} color={colors.muted} />
                <Text style={styles.locationText}>
                  {vehicle.views_count} {t.listings.views}
                </Text>
              </View>
            )}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <TouchableOpacity
              onPress={handleShareWhatsApp}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: 'rgba(22,163,74,0.14)',
                borderWidth: 1,
                borderColor: 'rgba(22,163,74,0.35)',
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 8,
              }}
            >
              <MessageCircle size={14} color="#22C55E" />
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#22C55E' }}>
                WhatsApp
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleShare}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: colors.inputBg,
                borderWidth: 1,
                borderColor: colors.border,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 8,
              }}
            >
              <Share2 size={14} color={colors.heading} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.heading }}>
                {lang === 'fr' ? 'Partager' : 'Share'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Key Specs */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t.detail.specs}</Text>
          <View style={styles.specsGrid}>
            <SpecTile
              icon={Calendar}
              label={t.detail.year}
              value={
                vehicle.first_registration_month
                  ? `${String(vehicle.first_registration_month).padStart(2, '0')}/${vehicle.year}`
                  : String(vehicle.year)
              }
            />
            <SpecTile icon={Gauge} label={t.detail.mileage} value={formatKm(vehicle.mileage_km)} />
            <SpecTile
              icon={Fuel}
              label={t.detail.fuel}
              value={getFuelLabel(vehicle.fuel_type, lang)}
            />
            <SpecTile
              icon={Settings2}
              label={t.detail.transmission}
              value={getTransmissionLabel(vehicle.transmission, lang)}
            />
          </View>
          {vehicle.brand?.name ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>{t.detail.make}</Text>
              <Text style={styles.extraValue}>{vehicle.brand.name}</Text>
            </View>
          ) : null}
          {vehicle.car_model?.name ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>{t.detail.model}</Text>
              <Text style={styles.extraValue}>{vehicle.car_model.name}</Text>
            </View>
          ) : null}
          <View style={styles.extraRow}>
            <Text style={styles.extraLabel}>{t.detail.condition}</Text>
            <Text style={styles.extraValue}>{getConditionLabel(vehicle.condition, lang)}</Text>
          </View>
          {vehicle.body_type ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>{t.detail.bodyType}</Text>
              <Text style={styles.extraValue}>{getBodyTypeLabel(vehicle.body_type, lang)}</Text>
            </View>
          ) : null}
          {vehicle.power_hp ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>{t.detail.power}</Text>
              <Text style={styles.extraValue}>
                {vehicle.power_hp} {t.detail.hp}
              </Text>
            </View>
          ) : null}
          {vehicle.color ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>{t.detail.color}</Text>
              <Text style={styles.extraValue}>
                {vehicle.color}
                {vehicle.equipment_details_json?.metallic ? ' (Métallisée)' : ''}
              </Text>
            </View>
          ) : null}
          {vehicle.doors ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>Portes</Text>
              <Text style={styles.extraValue}>{vehicle.doors}</Text>
            </View>
          ) : null}
          {vehicle.seats ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>Places</Text>
              <Text style={styles.extraValue}>{vehicle.seats}</Text>
            </View>
          ) : null}
          {typeof vehicle.vehicle_details_json?.displacementCc === 'string' &&
          vehicle.vehicle_details_json.displacementCc ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>Cylindrée</Text>
              <Text style={styles.extraValue}>{vehicle.vehicle_details_json.displacementCc} cm³</Text>
            </View>
          ) : null}
          {typeof vehicle.vehicle_details_json?.driveType === 'string' &&
          vehicle.vehicle_details_json.driveType ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>Transmission</Text>
              <Text style={styles.extraValue}>{vehicle.vehicle_details_json.driveType}</Text>
            </View>
          ) : null}
          {typeof vehicle.vehicle_details_json?.emissionClass === 'string' &&
          vehicle.vehicle_details_json.emissionClass ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>Classe d’émission</Text>
              <Text style={styles.extraValue}>{vehicle.vehicle_details_json.emissionClass}</Text>
            </View>
          ) : null}
          {typeof vehicle.vehicle_details_json?.huYear === 'string' &&
          vehicle.vehicle_details_json.huYear ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>Contrôle technique</Text>
              <Text style={styles.extraValue}>
                {vehicle.vehicle_details_json.huMonth
                  ? `${String(vehicle.vehicle_details_json.huMonth).padStart(2, '0')}/`
                  : ''}
                {vehicle.vehicle_details_json.huYear}
              </Text>
            </View>
          ) : null}
          {typeof vehicle.vehicle_details_json?.ownersCount === 'string' &&
          vehicle.vehicle_details_json.ownersCount ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>Propriétaires</Text>
              <Text style={styles.extraValue}>{vehicle.vehicle_details_json.ownersCount}</Text>
            </View>
          ) : null}
          {vehicle.vehicle_details_json?.fullServiceHistory ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>Carnet d’entretien</Text>
              <Text style={styles.extraValue}>Complet</Text>
            </View>
          ) : null}
          {vehicle.vehicle_details_json?.warranty ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>Garantie</Text>
              <Text style={styles.extraValue}>Oui</Text>
            </View>
          ) : null}
          {vehicle.vehicle_details_json?.nonSmoker ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>Véhicule non-fumeur</Text>
              <Text style={styles.extraValue}>Oui</Text>
            </View>
          ) : null}
          {typeof vehicle.vehicle_details_json?.accidentVehicle === 'string' &&
          vehicle.vehicle_details_json.accidentVehicle ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>Véhicule accidenté</Text>
              <Text style={styles.extraValue}>
                {vehicle.vehicle_details_json.accidentVehicle === 'oui' ? 'Oui' : 'Non'}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Description & Vidéo */}
        {(!!vehicle.description || !!vehicle.youtube_url) && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>{t.detail.description}</Text>
            {!!vehicle.description && (
              <Text style={styles.description}>{vehicle.description}</Text>
            )}
            {!!vehicle.youtube_url && (
              <TouchableOpacity
                style={styles.youtubeBtn}
                onPress={() => Linking.openURL(vehicle.youtube_url!)}
              >
                <PlayCircle size={18} color={colors.orange} />
                <Text style={styles.youtubeBtnText}>Voir la vidéo YouTube</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Intérieur & Confort structurés + Features */}
        {(Boolean(vehicle.features?.length) ||
          Boolean(vehicle.equipment_details_json?.interiorMaterial) ||
          Boolean(vehicle.equipment_details_json?.headlights) ||
          Boolean(vehicle.equipment_details_json?.airbags)) && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>{t.detail.features}</Text>
            {typeof vehicle.equipment_details_json?.interiorMaterial === 'string' &&
            vehicle.equipment_details_json.interiorMaterial ? (
              <View style={styles.extraRow}>
                <Text style={styles.extraLabel}>Intérieur</Text>
                <Text style={styles.extraValue}>
                  {vehicle.equipment_details_json.interiorMaterial}
                  {typeof vehicle.equipment_details_json?.interiorColor === 'string' &&
                  vehicle.equipment_details_json.interiorColor
                    ? ` · ${vehicle.equipment_details_json.interiorColor}`
                    : ''}
                </Text>
              </View>
            ) : null}
            {typeof vehicle.equipment_details_json?.headlights === 'string' &&
            vehicle.equipment_details_json.headlights ? (
              <View style={styles.extraRow}>
                <Text style={styles.extraLabel}>Phares</Text>
                <Text style={styles.extraValue}>{vehicle.equipment_details_json.headlights}</Text>
              </View>
            ) : null}
            {typeof vehicle.equipment_details_json?.airbags === 'string' &&
            vehicle.equipment_details_json.airbags ? (
              <View style={styles.extraRow}>
                <Text style={styles.extraLabel}>Airbags</Text>
                <Text style={styles.extraValue}>{vehicle.equipment_details_json.airbags}</Text>
              </View>
            ) : null}
            {!!vehicle.features?.length && (
              <View style={styles.tagsWrap}>
                {vehicle.features.map((feat, idx) => (
                  <View key={idx} style={styles.tag}>
                    <Text style={styles.tagText}>{feat}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Seller Info */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t.detail.seller}</Text>
          <TouchableOpacity
            style={styles.sellerRow}
            activeOpacity={0.75}
            onPress={() =>
              navigation.navigate('SellerProfile', {
                userId: vehicle.user_id,
                initialName: sellerName,
                initialSeller: vehicle.user
                  ? {
                      id: vehicle.user.id,
                      name: vehicle.user.name,
                      company_name: vehicle.user.company_name,
                      account_type: vehicle.user.account_type,
                      city: vehicle.user.city || vehicle.city,
                      phone: vehicle.user.phone,
                      whatsapp_number: vehicle.user.whatsapp_number,
                      is_verified: vehicle.user.is_verified,
                    }
                  : undefined,
              })
            }
          >
            <View style={styles.sellerAvatar}>
              <Text style={styles.sellerAvatarText}>
                {sellerName.slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.sellerName}>{sellerName}</Text>
                {vehicle.user?.is_verified && <ShieldCheck size={15} color={colors.emerald} />}
              </View>
              <Text style={styles.sellerMeta}>
                {vehicle.seller_type === 'commercial' ||
                vehicle.user?.account_type === 'concessionnaire'
                  ? t.detail.dealer
                  : t.detail.privateSeller}{' '}
                • {vehicle.user?.city || vehicle.city}
                {vehicle.neighborhood ? ` — ${vehicle.neighborhood}` : ''}
              </Text>
              {typeof vehicle.contact_details_json?.protectedAvailability === 'string' &&
              vehicle.contact_details_json.protectedAvailability ? (
                <Text style={styles.sellerMeta}>
                  Disponibilité : {vehicle.contact_details_json.protectedAvailability}
                </Text>
              ) : null}
              <Text style={[styles.sellerMeta, { color: colors.orange, fontWeight: '600' }]}>
                {lang === 'fr' ? 'Voir le profil et les annonces du vendeur' : 'View seller profile & listings'}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </TouchableOpacity>
          {user?.id !== vehicle.user_id && (
            <TouchableOpacity
              style={styles.inspectBtn}
              onPress={() => {
                if (!token) {
                  navigation.navigate('Login');
                  return;
                }
                setInspectionOpen(true);
              }}
            >
              <ClipboardCheck size={16} color={colors.orange} />
              <Text style={styles.inspectBtnText}>
                {lang === 'fr'
                  ? 'Demander une inspection pré-achat'
                  : 'Request pre-purchase inspection'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Similar Listings */}
        {similar.length > 0 && (
          <View style={styles.similarSection}>
            <Text style={styles.similarTitle}>{t.detail.similarTitle}</Text>
            <FlatList
              data={similar}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => String(item.id)}
              contentContainerStyle={styles.similarList}
              renderItem={({ item }) => (
                <VehicleCard
                  vehicle={item}
                  compact
                  onPress={() => navigation.push('VehicleDetail', { vehicleId: item.id })}
                  onAuthRequired={() => navigation.navigate('Login')}
                />
              )}
            />
          </View>
        )}
      </ScrollView>

      {/* Sticky mobile.de Bottom Action Bar */}
      <View style={styles.stickyBar}>
        <TouchableOpacity style={styles.whatsappBtn} onPress={handleWhatsApp}>
          <MessageCircle size={18} color={colors.white} />
          <Text style={styles.actionText}>{t.detail.contactWhatsapp}</Text>
        </TouchableOpacity>
        {!!(vehicle.user?.phone || vehicle.user?.whatsapp_number) && (
          <TouchableOpacity style={styles.callBtn} onPress={handleCall}>
            <Phone size={18} color={colors.white} />
            <Text style={styles.actionText}>{t.detail.callSeller}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.msgBtn} onPress={() => setInquiryOpen(true)}>
          <MessageSquare size={18} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Fullscreen Photo Gallery Modal */}
      <Modal
        visible={galleryOpen}
        animationType="fade"
        transparent={false}
        onRequestClose={() => setGalleryOpen(false)}
      >
        <SafeAreaView style={styles.fsSafe} edges={['top', 'bottom']}>
          <View style={styles.fsHeader}>
            <Text style={styles.fsCounter}>
              {galleryIdx + 1} / {images.length}
            </Text>
            <View style={styles.fsActions}>
              {!isVideoUrl(images[galleryIdx]) && (
                <TouchableOpacity
                  style={styles.fsIconBtn}
                  onPress={() => setZoomed((prev) => !prev)}
                >
                  {zoomed ? (
                    <ZoomOut size={20} color={colors.white} />
                  ) : (
                    <ZoomIn size={20} color={colors.white} />
                  )}
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.fsIconBtn} onPress={() => setGalleryOpen(false)}>
                <X size={20} color={colors.white} />
              </TouchableOpacity>
            </View>
          </View>

          <FlatList
            ref={fullscreenListRef}
            data={images}
            horizontal
            pagingEnabled
            scrollEnabled={!zoomed}
            initialScrollIndex={galleryIdx}
            getItemLayout={(_, index) => ({
              length: SCREEN_WIDTH,
              offset: SCREEN_WIDTH * index,
              index,
            })}
            showsHorizontalScrollIndicator={false}
            keyExtractor={(_, idx) => String(idx)}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
              setGalleryIdx(idx);
              setZoomed(false);
            }}
            renderItem={({ item }) =>
              isVideoUrl(item) ? (
                <View style={styles.fsSlide}>
                  <TouchableOpacity
                    activeOpacity={0.88}
                    style={styles.fsVideoCard}
                    onPress={() => openVideo(item)}
                  >
                    <PlayCircle size={64} color={colors.orange} />
                    <Text style={styles.videoSlideTitle}>
                      {lang === 'fr' ? 'Vidéo du véhicule' : 'Vehicle video'}
                    </Text>
                    <Text style={styles.videoSlideSub}>
                      {lang === 'fr' ? 'Appuyez pour lire la vidéo' : 'Tap to play video'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.fsSlide}>
                  <ScrollView
                    horizontal={zoomed}
                    showsHorizontalScrollIndicator={false}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.fsZoomContainer}
                  >
                    <TouchableOpacity
                      activeOpacity={1}
                      onPress={() => setZoomed((prev) => !prev)}
                    >
                      <SafeImage
                        uri={item}
                        style={zoomed ? styles.fsImageZoomed : styles.fsImage}
                        resizeMode="contain"
                      />
                    </TouchableOpacity>
                  </ScrollView>
                </View>
              )
            }
          />

          {images.length > 1 && (
            <FlatList
              data={images}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(_, idx) => String(idx)}
              style={styles.fsThumbBar}
              contentContainerStyle={styles.fsThumbContent}
              renderItem={({ item, index }) => (
                <TouchableOpacity
                  onPress={() => selectGalleryThumb(index)}
                  style={[styles.fsThumbWrap, index === galleryIdx && styles.fsThumbActive]}
                >
                  {isVideoUrl(item) ? (
                    <View style={styles.fsThumbVideo}>
                      <PlayCircle size={20} color={colors.orange} />
                    </View>
                  ) : (
                    <SafeImage uri={item} style={styles.fsThumbImg} resizeMode="cover" />
                  )}
                </TouchableOpacity>
              )}
            />
          )}
          {/* Inspection Request Modal */}
      <FormModal
        visible={inspectionOpen}
        title={lang === 'fr' ? 'Inspection pré-achat' : 'Pre-purchase inspection'}
        onClose={() => setInspectionOpen(false)}
      >
        <TextInput
          value={inspectionNotes}
          onChangeText={setInspectionNotes}
          placeholder={
            lang === 'fr'
              ? 'Points à vérifier en priorité (moteur, châssis, papiers...)'
              : 'Key points to check (engine, chassis, documents...)'
          }
          placeholderTextColor={colors.muted}
          multiline
          style={[styles.modalInput, { height: 96, textAlignVertical: 'top', paddingTop: 10 }]}
        />
        <TouchableOpacity
          style={styles.sendBtn}
          onPress={handleRequestInspection}
          disabled={requestingInspection}
        >
          {requestingInspection ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.sendBtnText}>
              {lang === 'fr' ? 'Envoyer la demande' : 'Submit request'}
            </Text>
          )}
        </TouchableOpacity>
      </FormModal>
    </SafeAreaView>
      </Modal>

      {/* In-App Video Player Modal */}
      <Modal
        visible={Boolean(activeVideoUrl)}
        animationType="fade"
        transparent={false}
        onRequestClose={() => setActiveVideoUrl(null)}
      >
        <SafeAreaView style={styles.fsSafe} edges={['top', 'bottom']}>
          <View style={styles.fsHeader}>
            <Text style={styles.fsCounter}>
              {lang === 'fr' ? 'Vidéo du véhicule' : 'Vehicle video'}
            </Text>
            <TouchableOpacity
              style={styles.fsIconBtn}
              onPress={() => setActiveVideoUrl(null)}
            >
              <X size={20} color={colors.white} />
            </TouchableOpacity>
          </View>
          <View style={styles.videoPlayerWrap}>
            {activeVideoUrl && (
              <Video
                source={{ uri: activeVideoUrl }}
                style={styles.videoPlayer}
                controls
                resizeMode="contain"
                onError={() => {
                  const url = activeVideoUrl;
                  setActiveVideoUrl(null);
                  if (url) openVideoExternal(url);
                }}
              />
            )}
          </View>
          {/* Inspection Request Modal */}
      <FormModal
        visible={inspectionOpen}
        title={lang === 'fr' ? 'Inspection pré-achat' : 'Pre-purchase inspection'}
        onClose={() => setInspectionOpen(false)}
      >
        <TextInput
          value={inspectionNotes}
          onChangeText={setInspectionNotes}
          placeholder={
            lang === 'fr'
              ? 'Points à vérifier en priorité (moteur, châssis, papiers...)'
              : 'Key points to check (engine, chassis, documents...)'
          }
          placeholderTextColor={colors.muted}
          multiline
          style={[styles.modalInput, { height: 96, textAlignVertical: 'top', paddingTop: 10 }]}
        />
        <TouchableOpacity
          style={styles.sendBtn}
          onPress={handleRequestInspection}
          disabled={requestingInspection}
        >
          {requestingInspection ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.sendBtnText}>
              {lang === 'fr' ? 'Envoyer la demande' : 'Submit request'}
            </Text>
          )}
        </TouchableOpacity>
      </FormModal>
    </SafeAreaView>
      </Modal>

      {/* Inquiry Modal */}
      <Modal
        visible={inquiryOpen}
        animationType="fade"
        transparent
        statusBarTranslucent
        onRequestClose={() => setInquiryOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setInquiryOpen(false)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.detail.inquiryTitle}</Text>
              <TouchableOpacity onPress={() => setInquiryOpen(false)} hitSlop={8}>
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>
            <TextInput
              value={senderName}
              onChangeText={setSenderName}
              placeholder={t.detail.yourName}
              placeholderTextColor={colors.muted}
              style={styles.modalInput}
            />
            <TextInput
              value={senderPhone}
              onChangeText={setSenderPhone}
              placeholder={t.detail.yourPhone}
              placeholderTextColor={colors.muted}
              keyboardType="phone-pad"
              style={styles.modalInput}
            />
            <TextInput
              value={message}
              onChangeText={setMessage}
              placeholder={t.detail.yourMessage}
              placeholderTextColor={colors.muted}
              multiline
              numberOfLines={3}
              style={[styles.modalInput, { height: 92, textAlignVertical: 'top', paddingTop: 10 }]}
            />
            <TouchableOpacity
              style={styles.sendBtn}
              onPress={handleSendInquiry}
              disabled={sending}
            >
              {sending ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.sendBtnText}>{t.detail.send}</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      {/* Inspection Request Modal */}
      <FormModal
        visible={inspectionOpen}
        title={lang === 'fr' ? 'Inspection pré-achat' : 'Pre-purchase inspection'}
        onClose={() => setInspectionOpen(false)}
      >
        <TextInput
          value={inspectionNotes}
          onChangeText={setInspectionNotes}
          placeholder={
            lang === 'fr'
              ? 'Points à vérifier en priorité (moteur, châssis, papiers...)'
              : 'Key points to check (engine, chassis, documents...)'
          }
          placeholderTextColor={colors.muted}
          multiline
          style={[styles.modalInput, { height: 96, textAlignVertical: 'top', paddingTop: 10 }]}
        />
        <TouchableOpacity
          style={styles.sendBtn}
          onPress={handleRequestInspection}
          disabled={requestingInspection}
        >
          {requestingInspection ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.sendBtnText}>
              {lang === 'fr' ? 'Envoyer la demande' : 'Submit request'}
            </Text>
          )}
        </TouchableOpacity>
      </FormModal>
    </SafeAreaView>
  );
}

function SpecTile({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  label: string;
  value: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.specTile}>
      <Icon size={16} color={colors.orange} />
      <Text style={styles.specLabel}>{label}</Text>
      <Text style={styles.specValue}>{value}</Text>
    </View>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  errorCenter: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 28,
    gap: 10,
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: '800' as const,
    color: COLORS.heading,
  },
  errorMessage: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center' as const,
    lineHeight: 19,
  },
  retryBtn: {
    marginTop: 6,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700' as const,
  },
  favHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  galleryWrap: { height: 250, backgroundColor: COLORS.surface, position: 'relative' as const },
  galleryImg: { width: SCREEN_WIDTH, height: 250 },
  videoSlide: {
    width: SCREEN_WIDTH,
    height: 250,
    backgroundColor: '#14161D',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    paddingHorizontal: 24,
  },
  videoPlayCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(250, 60, 0, 0.14)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  videoSlideTitle: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700' as const,
  },
  videoSlideSub: {
    color: '#9CA3AF',
    fontSize: 13,
  },
  expandBtn: {
    position: 'absolute' as const,
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(18,19,22,0.72)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  counterBadge: {
    position: 'absolute' as const,
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(18,19,22,0.78)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  counterText: { color: COLORS.white, fontSize: 12, fontWeight: '700' as const },
  sectionCard: {
    marginHorizontal: 14,
    marginTop: 12,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  title: { fontSize: 18, fontWeight: '800' as const, color: COLORS.heading, lineHeight: 24 },
  priceRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  price: { fontSize: 22, fontWeight: '900' as const, color: COLORS.orange },
  negoBadge: {
    backgroundColor: COLORS.orangeSoft,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  negoBadgeText: { color: COLORS.orange, fontSize: 11, fontWeight: '700' as const },
  verifiedBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    alignSelf: 'flex-start' as const,
    backgroundColor: COLORS.emeraldSoft,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  verifiedBadgeText: { color: COLORS.emerald, fontSize: 12, fontWeight: '700' as const },
  inspectBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: COLORS.orangeSoft,
    borderWidth: 1,
    borderColor: COLORS.orange,
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 4,
  },
  inspectBtnText: { color: COLORS.orange, fontSize: 13, fontWeight: '700' as const },
  youtubeBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: COLORS.orangeSoft,
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 4,
  },
  youtubeBtnText: { color: COLORS.orange, fontSize: 13, fontWeight: '700' as const },
  metaRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    flexWrap: 'wrap' as const,
    gap: 10,
  },
  locationRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6 },
  viewsRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 5 },
  locationText: { color: COLORS.muted, fontSize: 13 },
  sectionTitle: { fontSize: 15, fontWeight: '700' as const, color: COLORS.heading },
  specsGrid: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8 },
  specTile: {
    width: '48%' as const,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
    gap: 3,
  },
  specLabel: { fontSize: 11, color: COLORS.muted },
  specValue: { fontSize: 13, fontWeight: '700' as const, color: COLORS.text },
  extraRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  extraLabel: { color: COLORS.muted, fontSize: 13 },
  extraValue: { color: COLORS.text, fontSize: 13, fontWeight: '600' as const },
  description: { color: COLORS.textSecondary, fontSize: 14, lineHeight: 21 },
  tagsWrap: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8 },
  tag: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tagText: { color: COLORS.textSecondary, fontSize: 12 },
  sellerRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12 },
  sellerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  sellerAvatarText: { color: COLORS.orange, fontSize: 18, fontWeight: '800' as const },
  sellerName: { color: COLORS.heading, fontSize: 15, fontWeight: '700' as const },
  sellerMeta: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  similarSection: { marginTop: 18, gap: 10 },
  similarTitle: {
    fontSize: 16,
    fontWeight: '800' as const,
    color: COLORS.heading,
    paddingHorizontal: 14,
  },
  similarList: { paddingHorizontal: 14 },
  stickyBar: {
    flexDirection: 'row' as const,
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  whatsappBtn: {
    flex: 1,
    backgroundColor: '#16A34A',
    height: 46,
    borderRadius: 12,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  callBtn: {
    flex: 1,
    backgroundColor: COLORS.orange,
    height: 46,
    borderRadius: 12,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  msgBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  actionText: { color: COLORS.white, fontSize: 14, fontWeight: '700' as const },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 20,
  },
  modalCard: {
    width: '100%' as const,
    maxWidth: 400,
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.32,
    shadowRadius: 24,
    elevation: 16,
  },
  modalHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 4,
  },
  modalTitle: { color: COLORS.heading, fontSize: 16, fontWeight: '700' as const },
  modalInput: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    color: COLORS.text,
    fontSize: 14,
  },
  sendBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 46,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginTop: 4,
  },
  sendBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' as const },
  fsSafe: { flex: 1, backgroundColor: '#000000' },
  fsHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  fsCounter: { color: COLORS.white, fontSize: 15, fontWeight: '700' as const },
  fsActions: { flexDirection: 'row' as const, gap: 10 },
  fsIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  fsSlide: { width: SCREEN_WIDTH, flex: 1, justifyContent: 'center' as const, alignItems: 'center' as const },
  fsZoomContainer: { flexGrow: 1, justifyContent: 'center' as const, alignItems: 'center' as const },
  fsImage: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT * 0.68 },
  fsImageZoomed: { width: SCREEN_WIDTH * 1.85, height: SCREEN_HEIGHT * 0.78 },
  fsThumbBar: { maxHeight: 72, flexGrow: 0 },
  fsThumbContent: { paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  fsThumbWrap: {
    width: 60,
    height: 46,
    borderRadius: 8,
    overflow: 'hidden' as const,
    borderWidth: 2,
    borderColor: 'transparent',
    opacity: 0.6,
  },
  fsThumbActive: { borderColor: COLORS.orange, opacity: 1 },
  fsThumbImg: { width: '100%' as const, height: '100%' as const },
  fsThumbVideo: {
    width: '100%' as const,
    height: '100%' as const,
    backgroundColor: '#14161D',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  fsVideoCard: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 12,
    padding: 28,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  videoPlayerWrap: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  videoPlayer: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.72,
  },
});
