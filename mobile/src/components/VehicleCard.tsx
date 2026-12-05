import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import {
  Calendar,
  Fuel,
  Gauge,
  Heart,
  MapPin,
  PlayCircle,
  Settings2,
  ShieldCheck,
  Zap,
} from 'lucide-react-native';
import { PriceRatingBadge } from './PriceRatingBadge';
import { SafeImage } from './SafeImage';
import { resolveMediaUrl } from '../lib/config';
import {
  formatKm,
  formatVehiclePrice,
  getConditionLabel,
  getFuelLabel,
  getTransmissionLabel,
  isVideoUrl,
} from '../lib/format';
import { useFavorites } from '../providers/FavoritesProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { Vehicle } from '../types';

interface VehicleCardProps {
  vehicle: Vehicle;
  onPress: () => void;
  onAuthRequired?: () => void;
  compact?: boolean;
}

export function VehicleCard({
  vehicle,
  onPress,
  onAuthRequired,
  compact = false,
}: VehicleCardProps) {
  const { lang, t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { favoriteIds, toggleFavorite } = useFavorites();
  const isFav = favoriteIds.includes(vehicle.id);
  const coverImg =
    vehicle.images?.find((img) => !isVideoUrl(img.path)) ??
    vehicle.images?.[0];
  const isCoverVideo = isVideoUrl(coverImg?.path);
  const coverUrl = resolveMediaUrl(coverImg?.path);
  const hasVideo = vehicle.images?.some((img) => isVideoUrl(img.path)) ?? false;

  const sellerName =
    vehicle.user?.account_type === 'concessionnaire'
      ? vehicle.user.company_name || vehicle.user.name
      : vehicle.user?.name || t.detail.privateSeller;

  const handleToggleFav = async () => {
    try {
      await toggleFavorite(vehicle.id);
    } catch (err) {
      if (err instanceof Error && err.message === 'AUTH_REQUIRED') {
        onAuthRequired?.();
      }
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      style={[styles.card, compact && styles.cardCompact]}
    >
      <View style={[styles.imageWrap, compact && styles.imageWrapCompact]}>
        {isCoverVideo ? (
          <View style={styles.videoCover}>
            <PlayCircle size={40} color={colors.orange} />
            <Text style={styles.videoCoverText}>
              {lang === 'fr' ? 'Vidéo disponible' : 'Video available'}
            </Text>
          </View>
        ) : (
          <SafeImage uri={coverUrl} style={styles.image} resizeMode="cover" />
        )}

        {(vehicle.images?.length ?? 0) > 1 && (
          <View style={styles.photoCountBadge}>
            <Text style={styles.photoCountText}>
              {vehicle.images?.length} {hasVideo ? (lang === 'fr' ? 'médias' : 'media') : 'photos'}
            </Text>
          </View>
        )}

        <TouchableOpacity
          onPress={handleToggleFav}
          activeOpacity={0.8}
          style={styles.favBtn}
          hitSlop={8}
        >
          <Heart
            size={18}
            color={isFav ? colors.orange : colors.white}
            fill={isFav ? colors.orange : 'transparent'}
          />
        </TouchableOpacity>

        <View
          style={[
            styles.listingTypeBadge,
            vehicle.listing_type === 'rent' ? styles.listingRentBadge : styles.listingSaleBadge,
          ]}
        >
          <Text style={styles.listingTypeBadgeText}>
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

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={compact ? 1 : 2}>
          {vehicle.title}
        </Text>

        {!compact && !!vehicle.description && (
          <Text style={styles.descriptionSnippet} numberOfLines={1}>
            {vehicle.description}
          </Text>
        )}

        <Text style={styles.price}>
          {formatVehiclePrice(vehicle.price_fcfa, vehicle.listing_type, vehicle.rent_period, lang)}
        </Text>

        <View style={styles.badgesRow}>
          {vehicle.is_featured && (
            <View style={styles.dealPill}>
              <View style={styles.dealDot} />
              <Text style={styles.dealPillText}>{t.home.topDealsBadge}</Text>
            </View>
          )}
          <PriceRatingBadge rating={vehicle.price_rating} lang={lang} />
        </View>

        <View style={styles.metaLine}>
          <Text style={styles.metaText} numberOfLines={1}>
            {getConditionLabel(vehicle.condition, lang)} • {sellerName}
          </Text>
          {vehicle.user?.is_verified && <ShieldCheck size={13} color={colors.emerald} />}
        </View>

        <View style={styles.specsWrap}>
          <View style={styles.specChip}>
            <Fuel size={12} color={colors.muted} />
            <Text style={styles.specText}>{getFuelLabel(vehicle.fuel_type, lang)}</Text>
          </View>
          {vehicle.power_hp ? (
            <View style={styles.specChip}>
              <Zap size={12} color={colors.muted} />
              <Text style={styles.specText}>
                {vehicle.power_hp} {lang === 'fr' ? 'ch' : 'HP'}
              </Text>
            </View>
          ) : null}
          <View style={styles.specChip}>
            <Calendar size={12} color={colors.muted} />
            <Text style={styles.specText}>{vehicle.year}</Text>
          </View>
          <View style={styles.specChip}>
            <Gauge size={12} color={colors.muted} />
            <Text style={styles.specText}>{formatKm(vehicle.mileage_km)}</Text>
          </View>
          <View style={styles.specChip}>
            <Settings2 size={12} color={colors.muted} />
            <Text style={styles.specText}>{getTransmissionLabel(vehicle.transmission, lang)}</Text>
          </View>
        </View>

        <View style={styles.locationRow}>
          <MapPin size={13} color={colors.muted} />
          <Text style={styles.cityText} numberOfLines={1}>
            {vehicle.city}
            {vehicle.neighborhood ? `, ${vehicle.neighborhood}` : ''}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const createStyles = (colors: ThemePalette) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden' as const,
    marginBottom: 14,
  },
  cardCompact: {
    width: 262,
    marginRight: 12,
    marginBottom: 0,
  },
  imageWrap: {
    height: 196,
    backgroundColor: colors.surface,
    position: 'relative' as const,
  },
  imageWrapCompact: {
    height: 156,
  },
  image: {
    width: '100%' as const,
    height: '100%' as const,
  },
  videoCover: {
    width: '100%' as const,
    height: '100%' as const,
    backgroundColor: '#14161D',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  videoCoverText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  photoCountBadge: {
    position: 'absolute' as const,
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(18,19,22,0.78)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  photoCountText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '600' as const,
  },
  favBtn: {
    position: 'absolute' as const,
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(18,19,22,0.72)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  listingTypeBadge: {
    position: 'absolute' as const,
    top: 10,
    left: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  listingRentBadge: {
    backgroundColor: '#7C5DFA',
  },
  listingSaleBadge: {
    backgroundColor: '#059669',
  },
  listingTypeBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800' as const,
    letterSpacing: 0.3,
  },
  body: {
    padding: 12,
    gap: 7,
  },
  title: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: colors.heading,
    lineHeight: 20,
  },
  descriptionSnippet: {
    fontSize: 12,
    color: colors.muted,
  },
  price: {
    fontSize: 18,
    fontWeight: '800' as const,
    color: colors.heading,
  },
  badgesRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    flexWrap: 'wrap' as const,
    gap: 6,
  },
  dealPill: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    backgroundColor: '#FB8C6F',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  dealDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#121316',
  },
  dealPillText: {
    color: '#121316',
    fontSize: 11,
    fontWeight: '800' as const,
    letterSpacing: 0.4,
  },
  metaLine: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
  },
  metaText: {
    fontSize: 12,
    color: colors.muted,
    flexShrink: 1,
  },
  specsWrap: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 6,
    paddingTop: 2,
  },
  specChip: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  specText: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  locationRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    paddingTop: 2,
  },
  cityText: {
    fontSize: 12,
    color: colors.muted,
    flex: 1,
  },
});
