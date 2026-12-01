import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Calendar,
  Fuel,
  Gauge,
  Heart,
  MapPin,
  Settings2,
  ShieldCheck,
} from 'lucide-react-native';
import { useFavorites } from '../providers/FavoritesProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { resolveMediaUrl } from '../lib/config';
import {
  formatFcfa,
  formatKm,
  getFuelLabel,
  getPriceRatingInfo,
  getTransmissionLabel,
} from '../lib/format';
import { COLORS } from '../theme/colors';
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
  const { lang } = useLanguage();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const isFav = favoriteIds.includes(vehicle.id);
  const rating = getPriceRatingInfo(vehicle.price_rating, lang);
  const coverUrl = resolveMediaUrl(vehicle.images?.[0]?.path);

  const sellerName =
    vehicle.user?.account_type === 'concessionnaire'
      ? vehicle.user.company_name || vehicle.user.name
      : vehicle.user?.name || 'Particulier';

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
            color={isFav ? COLORS.orange : COLORS.white}
            fill={isFav ? COLORS.orange : 'transparent'}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {vehicle.title}
        </Text>

        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatFcfa(vehicle.price_fcfa)}</Text>
          <View style={[styles.ratingPill, { backgroundColor: rating.bg }]}>
            <View style={styles.bars}>
              {[1, 2, 3, 4, 5].map((idx) => (
                <View
                  key={idx}
                  style={[
                    styles.bar,
                    {
                      backgroundColor: idx <= rating.bars ? rating.color : COLORS.border,
                    },
                  ]}
                />
              ))}
            </View>
            <Text style={[styles.ratingText, { color: rating.color }]}>{rating.label}</Text>
          </View>
        </View>

        <View style={styles.specsGrid}>
          <View style={styles.specItem}>
            <Calendar size={13} color={COLORS.muted} />
            <Text style={styles.specText}>{vehicle.year}</Text>
          </View>
          <View style={styles.specItem}>
            <Gauge size={13} color={COLORS.muted} />
            <Text style={styles.specText}>{formatKm(vehicle.mileage_km)}</Text>
          </View>
          <View style={styles.specItem}>
            <Fuel size={13} color={COLORS.muted} />
            <Text style={styles.specText}>{getFuelLabel(vehicle.fuel_type, lang)}</Text>
          </View>
          <View style={styles.specItem}>
            <Settings2 size={13} color={COLORS.muted} />
            <Text style={styles.specText}>{getTransmissionLabel(vehicle.transmission, lang)}</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.locationRow}>
            <MapPin size={13} color={COLORS.orange} />
            <Text style={styles.cityText} numberOfLines={1}>
              {vehicle.city}
              {vehicle.neighborhood ? `, ${vehicle.neighborhood}` : ''}
            </Text>
          </View>

          <View style={styles.sellerRow}>
            {vehicle.user?.is_verified && <ShieldCheck size={13} color={COLORS.emerald} />}
            <Text style={styles.sellerText} numberOfLines={1}>
              {sellerName}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: 12,
  },
  cardCompact: {
    width: 270,
    marginRight: 12,
    marginBottom: 0,
  },
  imageWrap: {
    height: 190,
    backgroundColor: COLORS.surface,
    position: 'relative',
  },
  imageWrapCompact: {
    height: 150,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  topBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  topBadgeText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  photoCountBadge: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(18,19,22,0.78)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  photoCountText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '600',
  },
  favBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(18,19,22,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 12,
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    lineHeight: 20,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  price: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.white,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  bars: {
    flexDirection: 'row',
    gap: 2,
  },
  bar: {
    width: 5,
    height: 10,
    borderRadius: 2,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '700',
  },
  specsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 2,
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  specText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    marginTop: 2,
    gap: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  cityText: {
    fontSize: 12,
    color: COLORS.muted,
    flex: 1,
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '45%',
  },
  sellerText: {
    fontSize: 12,
    color: COLORS.muted,
  },
});
