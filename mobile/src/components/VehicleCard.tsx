import React from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import {
  Calendar,
  Fuel,
  Gauge,
  Heart,
  MapPin,
  Settings2,
  ShieldCheck,
} from 'lucide-react-native';
import { PriceRatingBadge } from './PriceRatingBadge';
import { resolveMediaUrl } from '../lib/config';
import {
  formatFcfa,
  formatKm,
  getFuelLabel,
  getTransmissionLabel,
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
  const coverUrl = resolveMediaUrl(vehicle.images?.[0]?.path);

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
        <Image source={{ uri: coverUrl }} style={styles.image} resizeMode="cover" />

        {vehicle.is_featured && (
          <View style={styles.topBadge}>
            <Text style={styles.topBadgeText}>TOP</Text>
          </View>
        )}

        {(vehicle.images?.length ?? 0) > 1 && (
          <View style={styles.photoCountBadge}>
            <Text style={styles.photoCountText}>{vehicle.images?.length} photos</Text>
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
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {vehicle.title}
        </Text>

        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatFcfa(vehicle.price_fcfa)}</Text>
          <PriceRatingBadge rating={vehicle.price_rating} lang={lang} />
        </View>

        <View style={styles.specsGrid}>
          <View style={styles.specItem}>
            <Calendar size={13} color={colors.muted} />
            <Text style={styles.specText}>{vehicle.year}</Text>
          </View>
          <View style={styles.specItem}>
            <Gauge size={13} color={colors.muted} />
            <Text style={styles.specText}>{formatKm(vehicle.mileage_km)}</Text>
          </View>
          <View style={styles.specItem}>
            <Fuel size={13} color={colors.muted} />
            <Text style={styles.specText}>{getFuelLabel(vehicle.fuel_type, lang)}</Text>
          </View>
          <View style={styles.specItem}>
            <Settings2 size={13} color={colors.muted} />
            <Text style={styles.specText}>{getTransmissionLabel(vehicle.transmission, lang)}</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.locationRow}>
            <MapPin size={13} color={colors.orange} />
            <Text style={styles.cityText} numberOfLines={1}>
              {vehicle.city}
              {vehicle.neighborhood ? `, ${vehicle.neighborhood}` : ''}
            </Text>
          </View>

          <View style={styles.sellerRow}>
            {vehicle.user?.is_verified && <ShieldCheck size={13} color={colors.emerald} />}
            <Text style={styles.sellerText} numberOfLines={1}>
              {sellerName}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const createStyles = (colors: ThemePalette) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden' as const,
    marginBottom: 12,
  },
  cardCompact: {
    width: 270,
    marginRight: 12,
    marginBottom: 0,
  },
  imageWrap: {
    height: 190,
    backgroundColor: colors.surface,
    position: 'relative' as const,
  },
  imageWrapCompact: {
    height: 150,
  },
  image: {
    width: '100%' as const,
    height: '100%' as const,
  },
  topBadge: {
    position: 'absolute' as const,
    top: 10,
    left: 10,
    backgroundColor: colors.orange,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  topBadgeText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '800' as const,
    letterSpacing: 0.5,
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
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(18,19,22,0.72)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  body: {
    padding: 12,
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: colors.heading,
    lineHeight: 20,
  },
  priceRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    flexWrap: 'wrap' as const,
    gap: 6,
  },
  price: {
    fontSize: 18,
    fontWeight: '800' as const,
    color: colors.heading,
  },
  specsGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 10,
    paddingTop: 2,
  },
  specItem: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
  },
  specText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  footer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    marginTop: 2,
    gap: 8,
  },
  locationRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    flex: 1,
  },
  cityText: {
    fontSize: 12,
    color: colors.muted,
    flex: 1,
  },
  sellerRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    maxWidth: '45%' as const,
  },
  sellerText: {
    fontSize: 12,
    color: colors.muted,
  },
});
