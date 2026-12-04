import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CheckCircle2, ClipboardCheck, ShieldCheck } from 'lucide-react-native';
import { EmptyStateCard } from '../components/EmptyStateCard';
import { FormModal } from '../components/FormModal';
import { ScreenHeader } from '../components/ScreenHeader';
import { formatFcfa } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { appAlert } from '../providers/AlertProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { InspectionRequest } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Services'>;

type Recommendation = 'recommended' | 'with_reserves' | 'not_recommended';

export function ServicesScreen({ navigation }: Props) {
  const { lang, t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [tab, setTab] = useState<'requests' | 'missions'>('requests');
  const [myRequests, setMyRequests] = useState<InspectionRequest[]>([]);
  const [missions, setMissions] = useState<InspectionRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const [completing, setCompleting] = useState<InspectionRequest | null>(null);
  const [reportTitle, setReportTitle] = useState('');
  const [reportDesc, setReportDesc] = useState('');
  const [recommendation, setRecommendation] = useState<Recommendation>('recommended');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userSpaceService.getInspections();
      setMyRequests(res.my_requests ?? []);
      setMissions(res.inspector_missions ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleComplete = async () => {
    if (!completing) return;
    if (!reportTitle.trim()) {
      appAlert(t.common.error, lang === 'fr' ? 'Titre du rapport requis.' : 'Report title is required.');
      return;
    }
    setSaving(true);
    try {
      await userSpaceService.completeInspection(completing.id, {
        title: reportTitle.trim(),
        description: reportDesc.trim() || undefined,
        inspector_recommendation: recommendation,
      });
      setCompleting(null);
      setReportTitle('');
      setReportDesc('');
      setRecommendation('recommended');
      appAlert(
        t.common.success,
        lang === 'fr' ? 'Rapport d’inspection envoyé.' : 'Inspection report submitted.',
      );
      load();
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const getStatusBadge = (status: InspectionRequest['status']) => {
    switch (status) {
      case 'completed':
        return { bg: colors.emeraldSoft, text: colors.emerald, label: lang === 'fr' ? 'Terminée' : 'Completed' };
      case 'in_progress':
        return { bg: colors.orangeSoft, text: colors.orange, label: lang === 'fr' ? 'En cours' : 'In progress' };
      case 'cancelled':
        return { bg: colors.redSoft, text: colors.red, label: lang === 'fr' ? 'Annulée' : 'Cancelled' };
      default:
        return { bg: colors.amberSoft, text: colors.amber, label: lang === 'fr' ? 'En attente' : 'Pending' };
    }
  };

  const getRecLabel = (rec: Recommendation | null) => {
    if (rec === 'recommended') return lang === 'fr' ? 'Recommandé' : 'Recommended';
    if (rec === 'with_reserves') return lang === 'fr' ? 'Avec réserves' : 'With reserves';
    if (rec === 'not_recommended') return lang === 'fr' ? 'Déconseillé' : 'Not recommended';
    return null;
  };

  const listData = tab === 'requests' ? myRequests : missions;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={lang === 'fr' ? 'Inspections & Services' : 'Inspections & Services'}
        onBack={() => navigation.goBack()}
      />

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, tab === 'requests' && styles.tabActive]}
          onPress={() => setTab('requests')}
        >
          <Text style={[styles.tabText, tab === 'requests' && styles.tabTextActive]}>
            {lang === 'fr' ? `Mes demandes (${myRequests.length})` : `My requests (${myRequests.length})`}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'missions' && styles.tabActive]}
          onPress={() => setTab('missions')}
        >
          <Text style={[styles.tabText, tab === 'missions' && styles.tabTextActive]}>
            {lang === 'fr' ? `Missions (${missions.length})` : `Missions (${missions.length})`}
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.orange} />
        </View>
      ) : (
        <FlatList
          data={listData}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10, flexGrow: 1 }}
          refreshing={loading}
          onRefresh={load}
          renderItem={({ item }) => {
            const badge = getStatusBadge(item.status);
            const recLabel = getRecLabel(item.inspector_recommendation);
            return (
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <TouchableOpacity
                    style={{ flex: 1 }}
                    disabled={!item.vehicle}
                    onPress={() =>
                      item.vehicle && navigation.navigate('VehicleDetail', { vehicleId: item.vehicle.id })
                    }
                  >
                    <Text style={styles.title} numberOfLines={1}>
                      {item.vehicle?.title || `Véhicule #${item.vehicle_id}`}
                    </Text>
                    {item.vehicle && (
                      <Text style={styles.sub}>
                        {formatFcfa(item.vehicle.price_fcfa)} • {item.vehicle.city}
                      </Text>
                    )}
                  </TouchableOpacity>
                  <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.badgeText, { color: badge.text }]}>{badge.label}</Text>
                  </View>
                </View>

                {!!item.buyer_notes && (
                  <Text style={styles.notes}>{item.buyer_notes}</Text>
                )}

                {item.inspector && tab === 'requests' && (
                  <Text style={styles.meta}>
                    {lang === 'fr' ? 'Inspecteur' : 'Inspector'}: {item.inspector.company_name || item.inspector.name}
                  </Text>
                )}

                {item.buyer && tab === 'missions' && (
                  <Text style={styles.meta}>
                    {lang === 'fr' ? 'Acheteur' : 'Buyer'}: {item.buyer.name} ({item.buyer.phone})
                  </Text>
                )}

                {recLabel && (
                  <View style={styles.recBox}>
                    <ShieldCheck size={15} color={colors.emerald} />
                    <Text style={styles.recText}>{recLabel}</Text>
                  </View>
                )}

                {item.constat && (
                  <View style={styles.constatBox}>
                    <Text style={styles.constatTitle}>{item.constat.title}</Text>
                    {!!item.constat.description && (
                      <Text style={styles.constatDesc}>{item.constat.description}</Text>
                    )}
                  </View>
                )}

                {tab === 'missions' && item.status !== 'completed' && item.status !== 'cancelled' && (
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => {
                      setCompleting(item);
                      setReportTitle(
                        item.vehicle ? `Inspection ${item.vehicle.title}` : 'Rapport d’inspection',
                      );
                    }}
                  >
                    <CheckCircle2 size={16} color={colors.white} />
                    <Text style={styles.actionBtnText}>
                      {lang === 'fr' ? 'Rédiger le rapport' : 'Write report'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyStateCard
              icon={<ClipboardCheck size={32} color={colors.orange} />}
              title={
                tab === 'requests'
                  ? lang === 'fr'
                    ? 'Aucune demande d’inspection'
                    : 'No inspection requests'
                  : lang === 'fr'
                    ? 'Aucune mission disponible'
                    : 'No missions available'
              }
              description={
                tab === 'requests'
                  ? lang === 'fr'
                    ? 'Vous pouvez demander une inspection pré-achat depuis la fiche de n’importe quel véhicule.'
                    : 'You can request a pre-purchase inspection from any vehicle listing.'
                  : lang === 'fr'
                    ? 'Les demandes d’inspection de votre zone apparaîtront ici.'
                    : 'Inspection requests in your area will appear here.'
              }
            />
          }
        />
      )}

      <FormModal
        visible={completing !== null}
        title={lang === 'fr' ? 'Rapport d’inspection' : 'Inspection report'}
        onClose={() => setCompleting(null)}
      >
        <Text style={styles.fieldLabel}>
          {lang === 'fr' ? 'Avis global' : 'Overall recommendation'}
        </Text>
        <View style={styles.recPills}>
          {(
            [
              ['recommended', lang === 'fr' ? 'Recommandé' : 'Recommended'],
              ['with_reserves', lang === 'fr' ? 'Avec réserves' : 'With reserves'],
              ['not_recommended', lang === 'fr' ? 'Déconseillé' : 'Avoid'],
            ] as const
          ).map(([val, label]) => {
            const active = recommendation === val;
            return (
              <TouchableOpacity
                key={val}
                style={[styles.recPill, active && styles.recPillActive]}
                onPress={() => setRecommendation(val)}
              >
                <Text style={[styles.recPillText, active && styles.recPillTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TextInput
          value={reportTitle}
          onChangeText={setReportTitle}
          placeholder={lang === 'fr' ? 'Titre du constat *' : 'Report title *'}
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
        <TextInput
          value={reportDesc}
          onChangeText={setReportDesc}
          placeholder={lang === 'fr' ? 'Observations mécaniques, carrosserie...' : 'Mechanical and body observations...'}
          placeholderTextColor={colors.muted}
          multiline
          style={[styles.input, { height: 96, textAlignVertical: 'top', paddingTop: 10 }]}
        />
        <TouchableOpacity style={styles.saveBtn} onPress={handleComplete} disabled={saving}>
          {saving ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.saveBtnText}>
              {lang === 'fr' ? 'Valider le rapport' : 'Submit report'}
            </Text>
          )}
        </TouchableOpacity>
      </FormModal>
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  tabBar: {
    flexDirection: 'row' as const,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center' as const,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: COLORS.orange },
  tabText: { color: COLORS.muted, fontSize: 13, fontWeight: '600' as const },
  tabTextActive: { color: COLORS.orange, fontWeight: '700' as const },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    justifyContent: 'space-between' as const,
    gap: 10,
  },
  title: { color: COLORS.heading, fontSize: 15, fontWeight: '700' as const },
  sub: { color: COLORS.orange, fontSize: 12, fontWeight: '600' as const, marginTop: 2 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { fontSize: 11, fontWeight: '700' as const },
  notes: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 18 },
  meta: { color: COLORS.muted, fontSize: 12 },
  recBox: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    backgroundColor: COLORS.emeraldSoft,
    alignSelf: 'flex-start' as const,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  recText: { color: COLORS.emerald, fontSize: 12, fontWeight: '700' as const },
  constatBox: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    gap: 4,
  },
  constatTitle: { color: COLORS.heading, fontSize: 13, fontWeight: '700' as const },
  constatDesc: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 17 },
  actionBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.orange,
    marginTop: 4,
  },
  actionBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '700' as const },
  fieldLabel: { color: COLORS.muted, fontSize: 12, fontWeight: '700' as const },
  recPills: { flexDirection: 'row' as const, gap: 6 },
  recPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
  },
  recPillActive: { borderColor: COLORS.orange, backgroundColor: COLORS.orangeSoft },
  recPillText: { color: COLORS.muted, fontSize: 11, fontWeight: '600' as const },
  recPillTextActive: { color: COLORS.orange, fontWeight: '700' as const },
  input: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 44,
    color: COLORS.text,
    fontSize: 14,
  },
  saveBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 46,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginTop: 4,
  },
  saveBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' as const },
});
