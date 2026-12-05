import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Share,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  BadgeCheck,
  Car,
  ClipboardList,
  Mic,
  QrCode,
  Share2,
  ShieldCheck,
  Wrench,
} from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { PUBLIC_WEB_ORIGIN, resolveMediaUrl } from '../lib/config';
import {
  formatDate,
  formatFcfa,
  formatKm,
  getFuelLabel,
  getTransmissionLabel,
} from '../lib/format';
import { getExpiryBadge, getWorkCategoryLabel } from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { PublicParkHistoryPayload } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ParkVehiclePublic'>;
type PublicTab = 'interventions' | 'parts' | 'constats';

export function ParkVehiclePublicScreen({ navigation, route }: Props) {
  const { vehicleCode } = route.params;
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [data, setData] = useState<PublicParkHistoryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<PublicTab>('interventions');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userSpaceService.fetchPublicParkHistory(vehicleCode);
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'fr'
            ? 'Fiche véhicule introuvable.'
            : 'Vehicle record not found.',
      );
    } finally {
      setLoading(false);
    }
  }, [vehicleCode, lang]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSharePublic = () => {
    if (!data) return;
    const v = data.vehicle;
    const url = `${PUBLIC_WEB_ORIGIN}/parc-auto/${encodeURIComponent(v.vehicle_code)}`;
    const title = `${v.brand_name} ${v.model_name}${v.year ? ` (${v.year})` : ''}`;
    const msg =
      lang === 'fr'
        ? `Carnet d'entretien numérique MboaAuto — ${title} (${v.vehicle_code}) : ${url}`
        : `MboaAuto digital maintenance log — ${title} (${v.vehicle_code}): ${url}`;
    Share.share({ message: msg, url }).catch(() => {});
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader
          title={lang === 'fr' ? 'Carnet d’entretien' : 'Service Log'}
          subtitle={vehicleCode}
          onBack={() => navigation.goBack()}
        />
        <View style={styles.center}>
          <ActivityIndicator color={colors.orange} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !data) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader
          title={lang === 'fr' ? 'Carnet d’entretien' : 'Service Log'}
          subtitle={vehicleCode}
          onBack={() => navigation.goBack()}
        />
        <View style={styles.center}>
          <View style={[styles.card, { alignItems: 'center', width: '100%' }]}>
            <QrCode size={40} color={colors.muted} />
            <Text style={styles.sectionTitle}>
              {lang === 'fr' ? 'Véhicule introuvable' : 'Vehicle not found'}
            </Text>
            <Text style={[styles.muted, { textAlign: 'center' }]}>
              {error ||
                (lang === 'fr'
                  ? 'Ce QR Code ne correspond à aucun véhicule enregistré sur MboaAuto.'
                  : 'This QR Code does not match any vehicle registered on MboaAuto.')}
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const { vehicle: v, validated_quotes, work_orders, replaced_parts, constats, summary } = data;
  const ins = getExpiryBadge(v.insurance_expires_at, lang, colors);
  const tv = getExpiryBadge(v.technical_visit_expires_at, lang, colors);
  const vig = getExpiryBadge(v.vignette_expires_at, lang, colors);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={`${v.brand_name} ${v.model_name}`}
        subtitle={v.vehicle_code}
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity style={styles.iconBtn} onPress={handleSharePublic}>
            <Share2 size={15} color={colors.purple} />
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.verifiedBanner}>
          <ShieldCheck size={16} color={colors.emerald} />
          <Text style={styles.verifiedText}>
            {lang === 'fr'
              ? `Carnet numérique vérifié • ${v.vehicle_code}`
              : `Verified digital log • ${v.vehicle_code}`}
          </Text>
        </View>

        {/* Vehicle Summary Card */}
        <View style={styles.card}>
          <View style={styles.headerRow}>
            {v.photo_path ? (
              <Image
                source={{ uri: resolveMediaUrl(v.photo_path) }}
                style={styles.vehiclePhoto}
              />
            ) : (
              <View style={[styles.vehiclePhoto, styles.photoPlaceholder]}>
                <Car size={28} color={colors.muted} />
              </View>
            )}
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.sectionTitle}>
                {v.brand_name} {v.model_name} {v.year ? `(${v.year})` : ''}
              </Text>
              <Text style={styles.meta}>
                {v.plate_number || (lang === 'fr' ? 'Sans immat.' : 'No plate')} •{' '}
                {formatKm(v.mileage_km)}
              </Text>
              <Text style={styles.meta}>
                {getFuelLabel(v.fuel_type, lang)} • {getTransmissionLabel(v.transmission, lang)}
                {v.color ? ` • ${v.color}` : ''}
              </Text>
            </View>
          </View>

          {v.owner && (
            <View style={styles.ownerRow}>
              <Text style={styles.ownerLabel}>
                {lang === 'fr' ? 'Propriétaire :' : 'Owner:'}{' '}
                <Text style={styles.ownerName}>{v.owner.name}</Text>
                {v.owner.city ? ` (${v.owner.city})` : ''}
              </Text>
              {v.owner.is_verified && <BadgeCheck size={15} color={colors.emerald} />}
            </View>
          )}

          {(ins || tv || vig) && (
            <View style={styles.badgesRow}>
              {ins && (
                <View style={[styles.badge, { backgroundColor: ins.bg }]}>
                  <Text style={[styles.badgeText, { color: ins.color }]}>
                    {lang === 'fr' ? 'Assurance' : 'Insurance'}: {ins.label}
                  </Text>
                </View>
              )}
              {tv && (
                <View style={[styles.badge, { backgroundColor: tv.bg }]}>
                  <Text style={[styles.badgeText, { color: tv.color }]}>
                    {lang === 'fr' ? 'Visite' : 'Inspection'}: {tv.label}
                  </Text>
                </View>
              )}
              {vig && (
                <View style={[styles.badge, { backgroundColor: vig.bg }]}>
                  <Text style={[styles.badgeText, { color: vig.color }]}>
                    {lang === 'fr' ? 'Vignette' : 'Road tax'}: {vig.label}
                  </Text>
                </View>
              )}
            </View>
          )}

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{summary?.interventions_count ?? 0}</Text>
              <Text style={styles.statLbl}>
                {lang === 'fr' ? 'Interventions' : 'Services'}
              </Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{summary?.replaced_parts_count ?? 0}</Text>
              <Text style={styles.statLbl}>
                {lang === 'fr' ? 'Pièces' : 'Parts'}
              </Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{summary?.constats_count ?? 0}</Text>
              <Text style={styles.statLbl}>
                {lang === 'fr' ? 'Constats' : 'Reports'}
              </Text>
            </View>
          </View>
        </View>

        {/* Sub-tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {(
            [
              {
                id: 'interventions' as const,
                icon: ClipboardList,
                label:
                  lang === 'fr'
                    ? `Interventions (${work_orders.length + validated_quotes.length})`
                    : `Services (${work_orders.length + validated_quotes.length})`,
              },
              {
                id: 'parts' as const,
                icon: Wrench,
                label:
                  lang === 'fr'
                    ? `Pièces (${replaced_parts.length})`
                    : `Parts (${replaced_parts.length})`,
              },
              {
                id: 'constats' as const,
                icon: Mic,
                label:
                  lang === 'fr'
                    ? `Constats (${constats.length})`
                    : `Reports (${constats.length})`,
              },
            ]
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.tabPill, active && styles.tabPillActive]}
                onPress={() => setTab(item.id)}
              >
                <Icon size={14} color={active ? colors.white : colors.muted} />
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Interventions Tab */}
        {tab === 'interventions' && (
          <View style={styles.tabBody}>
            {work_orders.length === 0 && validated_quotes.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.muted}>
                  {lang === 'fr'
                    ? 'Aucune intervention enregistrée pour ce véhicule.'
                    : 'No recorded interventions for this vehicle.'}
                </Text>
              </View>
            ) : (
              <>
                {work_orders.map((w) => (
                  <View key={`wo-${w.id}`} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.subTitle}>{w.title}</Text>
                      <Text style={styles.statusPill}>
                        {w.progress_status === 'done'
                          ? lang === 'fr'
                            ? 'Terminé'
                            : 'Done'
                          : w.progress_status === 'in_progress'
                            ? lang === 'fr'
                              ? 'En cours'
                              : 'In progress'
                            : lang === 'fr'
                              ? 'Planifié'
                              : 'Planned'}
                      </Text>
                    </View>
                    <Text style={styles.muted}>
                      {getWorkCategoryLabel(w.category, lang)} •{' '}
                      {formatDate(w.completed_at || w.started_at || w.created_at)}
                    </Text>
                    {!!w.description && <Text style={styles.meta}>{w.description}</Text>}
                  </View>
                ))}
                {validated_quotes.map((q) => (
                  <View key={`q-${q.id}`} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.quoteNum}>{q.quote_number}</Text>
                      <Text style={styles.orangeText}>{formatFcfa(q.total_fcfa)}</Text>
                    </View>
                    <Text style={styles.subTitle}>{q.title}</Text>
                    <Text style={styles.muted}>
                      {getWorkCategoryLabel(q.work_category, lang)} •{' '}
                      {formatDate(q.validated_at || q.created_at)}
                    </Text>
                    {!!q.author && (
                      <Text style={styles.muted}>
                        {lang === 'fr' ? 'Garage / Auteur' : 'Garage / Author'}:{' '}
                        {q.author.company_name || q.author.name}
                      </Text>
                    )}
                  </View>
                ))}
              </>
            )}
          </View>
        )}

        {/* Replaced Parts Tab */}
        {tab === 'parts' && (
          <View style={styles.tabBody}>
            {replaced_parts.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.muted}>
                  {lang === 'fr'
                    ? 'Aucune pièce remplacée enregistrée.'
                    : 'No replaced parts recorded.'}
                </Text>
              </View>
            ) : (
              replaced_parts.map((p, idx) => (
                <View key={p.id || idx} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.subTitle}>{p.designation}</Text>
                    <Text style={styles.orangeText}>x{p.quantity}</Text>
                  </View>
                  {!!p.quote && (
                    <Text style={styles.muted}>
                      {p.quote.quote_number} •{' '}
                      {formatDate(p.quote.validated_at)}
                    </Text>
                  )}
                </View>
              ))
            )}
          </View>
        )}

        {/* Constats Tab */}
        {tab === 'constats' && (
          <View style={styles.tabBody}>
            {constats.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.muted}>
                  {lang === 'fr'
                    ? 'Aucun constat enregistré.'
                    : 'No reports recorded.'}
                </Text>
              </View>
            ) : (
              constats.map((c) => (
                <View key={c.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.subTitle}>{c.title}</Text>
                    <Text style={styles.date}>
                      {formatDate(c.constat_date || c.created_at)}
                    </Text>
                  </View>
                  {!!c.description && <Text style={styles.meta}>{c.description}</Text>}
                  {!!c.author && (
                    <Text style={styles.muted}>
                      {c.author.company_name || c.author.name}
                    </Text>
                  )}
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const, padding: 20 },
  scroll: { padding: 14, gap: 12, paddingBottom: 32 },
  verifiedBanner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: COLORS.emeraldSoft,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  verifiedText: { color: COLORS.emerald, fontSize: 12, fontWeight: '700' as const },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  headerRow: { flexDirection: 'row' as const, gap: 12, alignItems: 'center' as const },
  vehiclePhoto: { width: 82, height: 66, borderRadius: 10 },
  photoPlaceholder: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  sectionTitle: { color: COLORS.heading, fontSize: 15, fontWeight: '800' as const },
  meta: { color: COLORS.textSecondary, fontSize: 12 },
  ownerRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  ownerLabel: { color: COLORS.muted, fontSize: 12 },
  ownerName: { color: COLORS.heading, fontWeight: '700' as const },
  badgesRow: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '700' as const },
  statsRow: { flexDirection: 'row' as const, gap: 8 },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.inputBg,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center' as const,
  },
  statVal: { color: COLORS.orange, fontSize: 16, fontWeight: '800' as const },
  statLbl: { color: COLORS.muted, fontSize: 11, fontWeight: '600' as const },
  tabsRow: { gap: 8, paddingVertical: 2 },
  tabPill: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tabPillActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  tabText: { color: COLORS.muted, fontSize: 12, fontWeight: '700' as const },
  tabTextActive: { color: COLORS.white },
  tabBody: { gap: 10 },
  rowBetween: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: COLORS.purpleSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  statusPill: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: COLORS.emerald,
    backgroundColor: COLORS.emeraldSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden' as const,
  },
  quoteNum: { color: COLORS.orange, fontSize: 12, fontWeight: '800' as const },
  orangeText: { color: COLORS.orange, fontSize: 13, fontWeight: '800' as const },
  subTitle: { color: COLORS.text, fontSize: 13, fontWeight: '700' as const, flex: 1 },
  muted: { color: COLORS.muted, fontSize: 12 },
  date: { color: COLORS.muted, fontSize: 11 },
});
