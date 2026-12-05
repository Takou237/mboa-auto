import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  Share,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ChevronRight,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
  Tag,
} from 'lucide-react-native';
import { SafeImage } from '../components/SafeImage';
import { ScreenHeader } from '../components/ScreenHeader';
import { PUBLIC_WEB_ORIGIN, resolveMediaUrl } from '../lib/config';
import { formatFcfa, formatWhatsAppDigits } from '../lib/format';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { sparePartService } from '../services/sparePartService';
import type { RootStackParamList } from '../navigation/types';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { SparePart } from '../types';

type DetailRoute = RouteProp<RootStackParamList, 'SparePartDetail'>;
type NavProp = NativeStackNavigationProp<RootStackParamList>;

export function SparePartDetailScreen() {
  const route = useRoute<DetailRoute>();
  const navigation = useNavigation<NavProp>();
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [part, setPart] = useState<SparePart | null>(null);
  const [similar, setSimilar] = useState<SparePart[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    sparePartService
      .getById(route.params.sparePartId)
      .then((res) => {
        if (!active) return;
        setPart(res.spare_part);
        setSimilar(res.similar ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [route.params.sparePartId]);

  const handleShare = async () => {
    if (!part) return;
    const url = `${PUBLIC_WEB_ORIGIN}/pieces-detachees/${part.id}`;
    const msg = `${part.title} — ${formatFcfa(part.price_fcfa)} (${part.city})\n${url}`;
    await Share.share({
      title: part.title,
      message: msg,
      url,
    }).catch(() => {});
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader
          title={lang === 'fr' ? 'Pièce détachée' : 'Spare part'}
          onBack={() => navigation.goBack()}
        />
        <View style={styles.center}>
          <ActivityIndicator color={colors.orange} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (!part) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader
          title={lang === 'fr' ? 'Pièce détachée' : 'Spare part'}
          onBack={() => navigation.goBack()}
        />
        <View style={styles.center}>
          <Text style={styles.emptyText}>
            {lang === 'fr' ? 'Pièce introuvable.' : 'Spare part not found.'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const phone = part.contact_phone || part.user?.phone || '';
  const whatsapp = (part.user?.whatsapp_number || phone).replace(/\D/g, '');
  const sellerName =
    part.user?.account_type === 'concessionnaire'
      ? part.user.company_name || part.user.name
      : part.user?.name || (lang === 'fr' ? 'Vendeur' : 'Seller');

  const conditionLabel =
    part.condition === 'neuf'
      ? lang === 'fr'
        ? 'Neuf'
        : 'New'
      : part.condition === 'reconditionne'
        ? lang === 'fr'
          ? 'Reconditionné'
          : 'Refurbished'
        : lang === 'fr'
          ? 'Occasion'
          : 'Used';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={part.title}
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity onPress={handleShare} hitSlop={8} style={styles.shareBtn}>
            <Share2 size={19} color={colors.heading} />
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.imageBox}>
          <SafeImage
            uri={resolveMediaUrl(part.image_url)}
            style={styles.image}
            resizeMode="cover"
          />
          <View style={styles.condBadge}>
            <Text style={styles.condBadgeText}>{conditionLabel}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>{part.title}</Text>
          <Text style={styles.price}>{formatFcfa(part.price_fcfa)}</Text>
          <View style={styles.metaRow}>
            <MapPin size={14} color={colors.orange} />
            <Text style={styles.metaText}>
              {part.city}
              {part.neighborhood ? `, ${part.neighborhood}` : ''}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {lang === 'fr' ? 'Caractéristiques' : 'Specifications'}
          </Text>
          <View style={styles.specRow}>
            <Text style={styles.specLabel}>{lang === 'fr' ? 'Fabricant' : 'Manufacturer'}</Text>
            <Text style={styles.specVal}>{part.manufacturer}</Text>
          </View>
          <View style={styles.specRow}>
            <Text style={styles.specLabel}>{lang === 'fr' ? 'Type' : 'Part type'}</Text>
            <Text style={styles.specVal}>{part.part_type}</Text>
          </View>
          {part.oem_reference ? (
            <View style={styles.specRow}>
              <Text style={styles.specLabel}>{lang === 'fr' ? 'Réf. OEM' : 'OEM Ref'}</Text>
              <Text style={styles.specVal}>{part.oem_reference}</Text>
            </View>
          ) : null}
          {part.compatible_brands?.length ? (
            <View style={styles.specRow}>
              <Text style={styles.specLabel}>
                {lang === 'fr' ? 'Marques compatibles' : 'Compatible brands'}
              </Text>
              <Text style={styles.specVal}>{part.compatible_brands.join(', ')}</Text>
            </View>
          ) : null}
          {part.compatible_models ? (
            <View style={styles.specRow}>
              <Text style={styles.specLabel}>
                {lang === 'fr' ? 'Modèles compatibles' : 'Compatible models'}
              </Text>
              <Text style={styles.specVal}>{part.compatible_models}</Text>
            </View>
          ) : null}
          <View style={styles.specRow}>
            <Text style={styles.specLabel}>{lang === 'fr' ? 'Quantité' : 'Quantity'}</Text>
            <Text style={styles.specVal}>{part.quantity}</Text>
          </View>
        </View>

        {part.description ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.description}>{part.description}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <TouchableOpacity
            style={styles.sellerRow}
            activeOpacity={0.75}
            onPress={() =>
              navigation.navigate('SellerProfile', {
                userId: part.user_id,
                initialName: sellerName,
                initialSeller: part.user
                  ? {
                      id: part.user.id,
                      name: part.user.name,
                      company_name: part.user.company_name,
                      account_type: part.user.account_type,
                      city: part.user.city || part.city,
                      phone: part.user.phone,
                      whatsapp_number: part.user.whatsapp_number,
                      is_verified: part.user.is_verified,
                    }
                  : undefined,
              })
            }
          >
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.sellerName}>{sellerName}</Text>
                {part.user?.is_verified && <ShieldCheck size={16} color={colors.emerald} />}
              </View>
              <Text style={styles.metaText}>{part.user?.city || part.city}</Text>
              <Text style={[styles.metaText, { color: colors.orange, fontWeight: '600', marginTop: 2 }]}>
                {lang === 'fr' ? 'Voir le profil et les annonces du vendeur' : 'View seller profile & listings'}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </TouchableOpacity>
          <View style={styles.actionsRow}>
            {phone ? (
              <TouchableOpacity
                style={styles.callBtn}
                onPress={() => Linking.openURL(`tel:${phone}`)}
              >
                <Phone size={16} color={colors.white} />
                <Text style={styles.actionText}>{lang === 'fr' ? 'Appeler' : 'Call'}</Text>
              </TouchableOpacity>
            ) : null}
            {whatsapp ? (
              <TouchableOpacity
                style={styles.waBtn}
                onPress={() => {
                  const digits = formatWhatsAppDigits(whatsapp);
                  if (!digits) return;
                  Linking.openURL(
                    `https://wa.me/${digits}?text=${encodeURIComponent(
                      `Bonjour, je suis intéressé par votre pièce "${part.title}" sur MboaAuto.`,
                    )}`,
                  ).catch(() => {});
                }}
              >
                <MessageCircle size={16} color={colors.white} />
                <Text style={styles.actionText}>WhatsApp</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {similar.length > 0 && (
          <View style={{ gap: 10 }}>
            <Text style={styles.sectionTitle}>
              {lang === 'fr' ? 'Pièces similaires' : 'Similar parts'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
              {similar.map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={styles.simCard}
                  onPress={() => navigation.push('SparePartDetail', { sparePartId: s.id })}
                >
                  <SafeImage
                    uri={resolveMediaUrl(s.image_url)}
                    style={styles.simImage}
                    resizeMode="cover"
                  />
                  <View style={{ padding: 10, gap: 4 }}>
                    <Text style={styles.simTitle} numberOfLines={2}>
                      {s.title}
                    </Text>
                    <Text style={styles.simPrice}>{formatFcfa(s.price_fcfa)}</Text>
                    <View style={styles.metaRow}>
                      <Tag size={11} color={colors.muted} />
                      <Text style={styles.metaText} numberOfLines={1}>
                        {s.manufacturer}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  emptyText: { color: colors.muted, fontSize: 15 },
  shareBtn: { padding: 6 },
  scroll: { padding: 16, gap: 14, paddingBottom: 36 },
  imageBox: {
    height: 240,
    borderRadius: 16,
    overflow: 'hidden' as const,
    backgroundColor: colors.surface,
    position: 'relative' as const,
  },
  image: { width: '100%' as const, height: '100%' as const },
  condBadge: {
    position: 'absolute' as const,
    top: 12,
    left: 12,
    backgroundColor: 'rgba(18,19,22,0.8)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  condBadgeText: { color: colors.white, fontSize: 12, fontWeight: '700' as const },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
  },
  title: { fontSize: 18, fontWeight: '800' as const, color: colors.heading },
  price: { fontSize: 22, fontWeight: '800' as const, color: colors.orange },
  metaRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6 },
  metaText: { fontSize: 13, color: colors.muted },
  sectionTitle: { fontSize: 15, fontWeight: '800' as const, color: colors.heading },
  specRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  specLabel: { fontSize: 13, color: colors.muted },
  specVal: { fontSize: 13, fontWeight: '700' as const, color: colors.heading },
  description: { fontSize: 14, lineHeight: 20, color: colors.text },
  sellerRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  sellerName: { fontSize: 15, fontWeight: '800' as const, color: colors.heading },
  actionsRow: { flexDirection: 'row' as const, gap: 10 },
  callBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    backgroundColor: colors.orange,
    paddingVertical: 11,
    borderRadius: 12,
  },
  waBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    backgroundColor: '#16A34A',
    paddingVertical: 11,
    borderRadius: 12,
  },
  actionText: { color: colors.white, fontSize: 14, fontWeight: '700' as const },
  simCard: {
    width: 190,
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden' as const,
  },
  simImage: { width: '100%' as const, height: 110, backgroundColor: colors.surface },
  simTitle: { fontSize: 13, fontWeight: '700' as const, color: colors.heading },
  simPrice: { fontSize: 14, fontWeight: '800' as const, color: colors.orange },
});
