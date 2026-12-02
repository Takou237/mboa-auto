import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Edit3, Plus, X } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { formatDateFr, formatFcfa, formatKm } from '../lib/format';
import { getExpiryBadge } from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { userSpaceService } from '../services/userSpaceService';
import { COLORS } from '../theme/colors';
import type { Expense, ParkVehicle, Quote, VehicleConstat } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ParkVehicleDetail'>;

export function ParkVehicleDetailScreen({ navigation, route }: Props) {
  const { parkVehicleId } = route.params;
  const { t } = useLanguage();
  const [vehicle, setVehicle] = useState<ParkVehicle | null>(null);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [constats, setConstats] = useState<VehicleConstat[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  const [constatModal, setConstatModal] = useState(false);
  const [constatTitle, setConstatTitle] = useState('');
  const [constatDesc, setConstatDesc] = useState('');
  const [editModal, setEditModal] = useState(false);
  const [mileageInput, setMileageInput] = useState('');
  const [insInput, setInsInput] = useState('');
  const [tvInput, setTvInput] = useState('');
  const [vigInput, setVigInput] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userSpaceService.getParkVehicleDetail(parkVehicleId);
      setVehicle(res.vehicle);
      setMileageInput(String(res.vehicle.mileage_km ?? 0));
      setInsInput(res.vehicle.insurance_expires_at ?? '');
      setTvInput(res.vehicle.technical_visit_expires_at ?? '');
      setVigInput(res.vehicle.vignette_expires_at ?? '');
      setQuotes(res.quotes ?? []);
      setConstats(res.constats ?? []);
      setExpenses(res.expenses ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [parkVehicleId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddConstat = async () => {
    if (!constatTitle.trim()) {
      Alert.alert(t.common.error, 'Titre requis.');
      return;
    }
    setSaving(true);
    try {
      await userSpaceService.createConstat({
        park_vehicle_id: parkVehicleId,
        type: 'written',
        title: constatTitle.trim(),
        description: constatDesc.trim() || null,
      });
      setConstatModal(false);
      setConstatTitle('');
      setConstatDesc('');
      load();
    } catch (err) {
      Alert.alert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateVehicle = async () => {
    setSaving(true);
    try {
      await userSpaceService.updateParkVehicle(parkVehicleId, {
        mileage_km: Number(mileageInput) || 0,
        insurance_expires_at: insInput.trim() || null,
        technical_visit_expires_at: tvInput.trim() || null,
        vignette_expires_at: vigInput.trim() || null,
      });
      setEditModal(false);
      load();
    } catch (err) {
      Alert.alert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !vehicle) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="" onBack={() => navigation.goBack()} />
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.orange} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  const ins = getExpiryBadge(vehicle.insurance_expires_at);
  const tv = getExpiryBadge(vehicle.technical_visit_expires_at);
  const vig = getExpiryBadge(vehicle.vignette_expires_at);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={`${vehicle.brand_name} ${vehicle.model_name}`}
        subtitle={vehicle.vehicle_code}
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity style={styles.smallBtn} onPress={() => setEditModal(true)}>
            <Edit3 size={14} color={COLORS.white} />
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Informations</Text>
          <Text style={styles.meta}>
            Immatriculation : {vehicle.plate_number || '—'} • {formatKm(vehicle.mileage_km)}
          </Text>
          <View style={styles.badgesRow}>
            {ins && (
              <View style={[styles.badge, { backgroundColor: ins.bg }]}>
                <Text style={[styles.badgeText, { color: ins.color }]}>
                  Assurance: {ins.label}
                </Text>
              </View>
            )}
            {tv && (
              <View style={[styles.badge, { backgroundColor: tv.bg }]}>
                <Text style={[styles.badgeText, { color: tv.color }]}>
                  Visite: {tv.label}
                </Text>
              </View>
            )}
            {vig && (
              <View style={[styles.badge, { backgroundColor: vig.bg }]}>
                <Text style={[styles.badgeText, { color: vig.color }]}>
                  Vignette: {vig.label}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Constats ({constats.length})</Text>
            <TouchableOpacity style={styles.smallBtn} onPress={() => setConstatModal(true)}>
              <Plus size={14} color={COLORS.white} />
              <Text style={styles.smallBtnText}>Ajouter</Text>
            </TouchableOpacity>
          </View>
          {constats.length === 0 ? (
            <Text style={styles.muted}>Aucun constat enregistré.</Text>
          ) : (
            constats.map((c) => (
              <View key={c.id} style={styles.subItem}>
                <Text style={styles.subTitle}>{c.title}</Text>
                {!!c.description && <Text style={styles.muted}>{c.description}</Text>}
                <Text style={styles.date}>{formatDateFr(c.created_at)}</Text>
              </View>
            ))
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Devis liés ({quotes.length})</Text>
          {quotes.length === 0 ? (
            <Text style={styles.muted}>Aucun devis.</Text>
          ) : (
            quotes.map((q) => (
              <View key={q.id} style={styles.subItem}>
                <Text style={styles.subTitle}>
                  {q.quote_number} — {q.title}
                </Text>
                <Text style={styles.orangeText}>{formatFcfa(q.total_fcfa)}</Text>
              </View>
            ))
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Dépenses liées ({expenses.length})</Text>
          {expenses.length === 0 ? (
            <Text style={styles.muted}>Aucune dépense.</Text>
          ) : (
            expenses.map((e) => (
              <View key={e.id} style={styles.subItem}>
                <Text style={styles.subTitle}>{e.title}</Text>
                <Text style={styles.orangeText}>{formatFcfa(e.amount_fcfa)}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <Modal visible={constatModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Nouveau constat écrit</Text>
              <TouchableOpacity onPress={() => setConstatModal(false)}>
                <X size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <TextInput
              value={constatTitle}
              onChangeText={setConstatTitle}
              placeholder="Titre du constat *"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />
            <TextInput
              value={constatDesc}
              onChangeText={setConstatDesc}
              placeholder="Observations détaillées"
              placeholderTextColor={COLORS.muted}
              multiline
              style={[styles.input, { height: 84, textAlignVertical: 'top', paddingTop: 10 }]}
            />
            <TouchableOpacity style={styles.saveBtn} onPress={handleAddConstat} disabled={saving}>
              {saving ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.saveBtnText}>{t.common.save}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={editModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Échéances & Kilométrage</Text>
              <TouchableOpacity onPress={() => setEditModal(false)}>
                <X size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <TextInput
              value={mileageInput}
              onChangeText={setMileageInput}
              placeholder="Kilométrage (km)"
              keyboardType="numeric"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />
            <TextInput
              value={insInput}
              onChangeText={setInsInput}
              placeholder="Expiration assurance (YYYY-MM-DD)"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />
            <TextInput
              value={tvInput}
              onChangeText={setTvInput}
              placeholder="Expiration visite technique (YYYY-MM-DD)"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />
            <TextInput
              value={vigInput}
              onChangeText={setVigInput}
              placeholder="Expiration vignette (YYYY-MM-DD)"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleUpdateVehicle}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.saveBtnText}>{t.common.save}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 14, gap: 12, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
  },
  sectionTitle: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  meta: { color: COLORS.textSecondary, fontSize: 13 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  smallBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  subItem: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 3,
  },
  subTitle: { color: COLORS.text, fontSize: 13, fontWeight: '700' },
  muted: { color: COLORS.muted, fontSize: 12 },
  date: { color: COLORS.muted, fontSize: 11 },
  orangeText: { color: COLORS.orange, fontSize: 13, fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    gap: 10,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    color: COLORS.text,
    fontSize: 14,
  },
  saveBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
});
