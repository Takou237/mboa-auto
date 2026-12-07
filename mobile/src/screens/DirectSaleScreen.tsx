import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Calendar, ChevronDown, MapPin, ShieldCheck, Zap } from 'lucide-react-native';
import { DatePickerField } from '../components/DatePickerField';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal, type SelectOption } from '../components/SelectModal';
import { formatDate, formatFcfa } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useMeta } from '../providers/MetaProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { GarageAppointment, GaragePartner } from '../types';
import { createInitialSellDraft, estimateVehiclePriceFcfa, type SellDraftData } from '../types/sellFlow';
import { appAlert } from '../providers/AlertProvider';

type Props = NativeStackScreenProps<RootStackParamList, 'DirectSale'>;
type TabMode = 'book' | 'list';

const TIME_SLOTS = ['09:30', '11:00', '14:30', '16:00'];

export function DirectSaleScreen({ navigation }: Props) {
  const { user, token } = useAuth();
  const { t } = useLanguage();
  const { meta } = useMeta();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [tab, setTab] = useState<TabMode>('book');
  const [draft, setDraft] = useState<SellDraftData>(() =>
    createInitialSellDraft(user?.name || '', user?.city || 'Douala', user?.phone || ''),
  );
  const [garages, setGarages] = useState<GaragePartner[]>([]);
  const [selectedGarageId, setSelectedGarageId] = useState<number | null>(null);
  const [preferredDate, setPreferredDate] = useState(() =>
    new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
  );
  const [preferredTime, setPreferredTime] = useState('09:30');
  const [phone, setPhone] = useState(user?.phone || '');
  const [vin, setVin] = useState('');
  const [notes, setNotes] = useState('');
  const [picker, setPicker] = useState<'brand' | 'model' | 'garage' | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [appointments, setAppointments] = useState<GarageAppointment[]>([]);
  const [loadingList, setLoadingList] = useState(false);

  const loadData = useCallback(async () => {
    setLoadingList(true);
    try {
      const [gRes, aRes] = await Promise.all([
        userSpaceService.getGarages(),
        token
          ? userSpaceService.getAppointments().catch(() => ({ appointments: [] }))
          : Promise.resolve({ appointments: [] }),
      ]);
      const gList = gRes.garages || [];
      setGarages(gList);
      setSelectedGarageId((prev) => prev ?? (gList[0]?.id ?? null));
      setAppointments(
        (aRes.appointments || []).filter((a) =>
          a.specialty.toLowerCase().startsWith('vente directe'),
        ),
      );
    } catch {
      // ignore
    } finally {
      setLoadingList(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredBrands = useMemo(
    () =>
      (meta?.brands ?? []).filter((b) =>
        (b.car_models ?? []).some((m) => !m.vehicle_type || m.vehicle_type === draft.vehicleType),
      ),
    [meta?.brands, draft.vehicleType],
  );
  const selectedBrand = useMemo(
    () => (meta?.brands ?? []).find((b) => String(b.id) === draft.brandId),
    [meta?.brands, draft.brandId],
  );
  const models = useMemo(
    () =>
      (selectedBrand?.car_models ?? []).filter(
        (m) => !m.vehicle_type || m.vehicle_type === draft.vehicleType,
      ),
    [selectedBrand, draft.vehicleType],
  );

  const selectedGarage = useMemo(
    () => garages.find((g) => g.id === selectedGarageId) || garages[0],
    [garages, selectedGarageId],
  );

  const estimatedPrice = useMemo(() => estimateVehiclePriceFcfa(draft), [draft]);

  const pickerConfig = useMemo((): {
    title: string;
    options: SelectOption[];
    selectedValue: string;
  } => {
    if (picker === 'brand') {
      return {
        title: 'Marque',
        options: filteredBrands.map((b) => ({ value: String(b.id), label: b.name })),
        selectedValue: draft.brandId,
      };
    }
    if (picker === 'model') {
      return {
        title: 'Modèle',
        options: models.map((m) => ({ value: String(m.id), label: m.name })),
        selectedValue: draft.carModelId,
      };
    }
    return {
      title: 'Point de vente partenaire',
      options: garages.map((g) => ({
        value: String(g.id),
        label: `${g.company_name || g.name} (${g.city})`,
      })),
      selectedValue: selectedGarageId ? String(selectedGarageId) : '',
    };
  }, [picker, filteredBrands, models, garages, draft.brandId, draft.carModelId, selectedGarageId]);

  const handleBookDirectSale = async () => {
    if (!token) {
      appAlert(t.common.loginRequired, t.sell.loginPrompt, [
        { text: t.common.cancel, style: 'cancel' },
        { text: t.auth.signIn, onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    if (!draft.brandId || !draft.carModelId) {
      appAlert(t.common.error, 'Veuillez sélectionner la marque et le modèle.');
      return;
    }
    if (!selectedGarage) {
      appAlert(t.common.error, 'Aucun point de vente partenaire disponible.');
      return;
    }

    const vehicleLabel = `${draft.brandName || 'Véhicule'} ${draft.modelName || ''}`.trim();
    setSubmitting(true);
    try {
      const res = await userSpaceService.createAppointment({
        garage_id: selectedGarage.id,
        specialty: `Vente directe — ${vehicleLabel} (${draft.year})`,
        preferred_date: preferredDate.trim(),
        message: [
          `Client: ${user?.name || ''}`,
          `Tél: ${phone || user?.phone || ''}`,
          `Créneau souhaité: ${preferredTime}`,
          `Prix estimé: ${estimatedPrice}`,
          vin ? `VIN: ${vin}` : '',
          notes ? `Notes: ${notes}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      });
      setAppointments((prev) => [res.appointment, ...prev]);
      setTab('list');
      appAlert(
        t.common.success,
        'Votre rendez-vous de vente directe en 24h a été enregistré !',
      );
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = (id: number) => {
    appAlert('Annuler la vente directe', 'Confirmer l’annulation du rendez-vous ?', [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: 'Annuler',
        style: 'destructive',
        onPress: async () => {
          try {
            await userSpaceService.updateAppointmentStatus(id, 'cancelled');
            setAppointments((prev) =>
              prev.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a)),
            );
          } catch (err) {
            appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Vente directe en 24h"
        subtitle="Rachat express auprès d’un partenaire certifié"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'book' && styles.tabBtnActive]}
          onPress={() => setTab('book')}
        >
          <Text style={[styles.tabText, tab === 'book' && styles.tabTextActive]}>
            Estimer & Vendre
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'list' && styles.tabBtnActive]}
          onPress={() => setTab('list')}
        >
          <Text style={[styles.tabText, tab === 'list' && styles.tabTextActive]}>
            Mes ventes directes ({appointments.length})
          </Text>
        </TouchableOpacity>
      </View>

      {tab === 'book' ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.estimateCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Zap size={18} color={colors.orange} />
              <Text style={styles.estimateLabel}>Estimation indicative de rachat</Text>
            </View>
            <Text style={styles.estimatePrice}>{formatFcfa(estimatedPrice)}</Text>
            <Text style={styles.estimateHint}>
              Offre ferme confirmée après inspection physique au point de vente.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>1. Votre véhicule</Text>

            <TouchableOpacity style={styles.selectBox} onPress={() => setPicker('brand')}>
              <Text style={styles.label}>Marque *</Text>
              <View style={styles.selectRow}>
                <Text style={styles.selectVal}>{draft.brandName || 'Choisir'}</Text>
                <ChevronDown size={16} color={colors.muted} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.selectBox, !draft.brandId && { opacity: 0.5 }]}
              disabled={!draft.brandId}
              onPress={() => setPicker('model')}
            >
              <Text style={styles.label}>Modèle *</Text>
              <View style={styles.selectRow}>
                <Text style={styles.selectVal}>{draft.modelName || 'Choisir'}</Text>
                <ChevronDown size={16} color={colors.muted} />
              </View>
            </TouchableOpacity>

            <View style={styles.row2}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.label}>Année</Text>
                <TextInput
                  value={draft.year}
                  onChangeText={(v) => setDraft((p) => ({ ...p, year: v.replace(/[^0-9]/g, '') }))}
                  keyboardType="numeric"
                  style={styles.input}
                  maxLength={4}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.label}>Kilométrage (km)</Text>
                <TextInput
                  value={draft.mileageKm}
                  onChangeText={(v) =>
                    setDraft((p) => ({ ...p, mileageKm: v.replace(/[^0-9]/g, '') }))
                  }
                  keyboardType="numeric"
                  placeholder="85000"
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                />
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>2. Rendez-vous au point de vente</Text>

            <TouchableOpacity style={styles.selectBox} onPress={() => setPicker('garage')}>
              <Text style={styles.label}>Point de vente partenaire *</Text>
              <View style={styles.selectRow}>
                <Text style={styles.selectVal}>
                  {selectedGarage
                    ? `${selectedGarage.company_name || selectedGarage.name} (${selectedGarage.city})`
                    : 'Sélectionner'}
                </Text>
                <ChevronDown size={16} color={colors.muted} />
              </View>
            </TouchableOpacity>

            <Text style={styles.label}>Date souhaitée</Text>
            <DatePickerField
              value={preferredDate}
              onChange={setPreferredDate}
              placeholder="2026-12-10"
              modalTitle="Date souhaitée"
            />

            <Text style={styles.label}>Créneau horaire</Text>
            <View style={styles.slotsRow}>
              {TIME_SLOTS.map((slot) => {
                const active = preferredTime === slot;
                return (
                  <TouchableOpacity
                    key={slot}
                    style={[styles.slotPill, active && styles.slotPillActive]}
                    onPress={() => setPreferredTime(slot)}
                  >
                    <Text style={[styles.slotText, active && styles.slotTextActive]}>{slot}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Téléphone</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="+237 6XX XX XX XX"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />

            <Text style={styles.label}>Numéro de châssis / VIN (optionnel)</Text>
            <TextInput
              value={vin}
              onChangeText={setVin}
              placeholder="Optionnel"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />

            <Text style={styles.label}>Notes complémentaires</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              multiline
              placeholder="État général, historique d’entretien..."
              placeholderTextColor={colors.muted}
              style={[styles.input, { height: 74, textAlignVertical: 'top', paddingTop: 10 }]}
            />
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
            disabled={submitting}
            onPress={handleBookDirectSale}
          >
            {submitting ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.submitText}>Prendre rendez-vous (Vente directe)</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      ) : loadingList ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={appointments}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.scroll}
          onRefresh={loadData}
          refreshing={loadingList}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <ShieldCheck size={34} color={colors.muted} />
              <Text style={styles.emptyText}>Aucune vente directe programmée.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.selectRow}>
                <Text style={styles.sectionTitle} numberOfLines={1}>
                  {item.specialty.replace(/^Vente directe\s*—\s*/i, '')}
                </Text>
                <Text style={styles.statusLabel}>{item.status.toUpperCase()}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Calendar size={14} color={colors.orange} />
                <Text style={styles.metaText}>{formatDate(item.preferred_date)}</Text>
              </View>
              {item.garage && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <MapPin size={14} color={colors.muted} />
                  <Text style={styles.metaText}>
                    {item.garage.company_name || item.garage.name} · {item.garage.city}
                  </Text>
                </View>
              )}
              {item.status !== 'cancelled' && item.status !== 'completed' && (
                <TouchableOpacity style={styles.cancelBtn} onPress={() => handleCancel(item.id)}>
                  <Text style={styles.cancelText}>Annuler ce rendez-vous</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        />
      )}

      <SelectModal
        visible={picker !== null}
        title={pickerConfig.title}
        options={pickerConfig.options}
        searchable
        selectedValue={pickerConfig.selectedValue}
        onSelect={(val) => {
          const label = pickerConfig.options.find((o) => o.value === val)?.label ?? '';
          if (picker === 'brand') {
            setDraft((p) => ({
              ...p,
              brandId: val,
              brandName: label,
              carModelId: '',
              modelName: '',
            }));
          } else if (picker === 'model') {
            setDraft((p) => ({ ...p, carModelId: val, modelName: label }));
          } else if (picker === 'garage') {
            setSelectedGarageId(Number(val));
          }
        }}
        onClose={() => setPicker(null)}
      />
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  tabBar: {
    flexDirection: 'row' as const,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center' as const,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: { borderBottomColor: COLORS.orange },
  tabText: { color: COLORS.muted, fontSize: 13, fontWeight: '700' as const },
  tabTextActive: { color: COLORS.orange },
  scroll: { padding: 14, gap: 12, paddingBottom: 36 },
  estimateCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.orange,
    padding: 16,
    gap: 6,
  },
  estimateLabel: { color: COLORS.heading, fontSize: 13, fontWeight: '700' as const },
  estimatePrice: { color: COLORS.orange, fontSize: 24, fontWeight: '900' as const },
  estimateHint: { color: COLORS.muted, fontSize: 12 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  sectionTitle: { color: COLORS.heading, fontSize: 15, fontWeight: '800' as const },
  label: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' as const },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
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
  selectRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  selectVal: { color: COLORS.text, fontSize: 14, fontWeight: '600' as const },
  row2: { flexDirection: 'row' as const, gap: 10 },
  slotsRow: { flexDirection: 'row' as const, gap: 8 },
  slotPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
  },
  slotPillActive: { backgroundColor: COLORS.orangeSoft, borderColor: COLORS.orange },
  slotText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' as const },
  slotTextActive: { color: COLORS.orange },
  submitBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 48,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  submitText: { color: COLORS.white, fontSize: 15, fontWeight: '800' as const },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  emptyBox: { alignItems: 'center' as const, padding: 40, gap: 10 },
  emptyText: { color: COLORS.muted, fontSize: 14 },
  statusLabel: { color: COLORS.orange, fontSize: 11, fontWeight: '800' as const },
  metaText: { color: COLORS.muted, fontSize: 12 },
  cancelBtn: {
    borderWidth: 1,
    borderColor: COLORS.red,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center' as const,
  },
  cancelText: { color: COLORS.red, fontSize: 12, fontWeight: '700' as const },
});
