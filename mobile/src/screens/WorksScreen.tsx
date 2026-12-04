import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChevronDown, Plus, Trash2, Wrench, X } from 'lucide-react-native';
import { EmptyStateCard } from '../components/EmptyStateCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal } from '../components/SelectModal';
import { formatFcfa } from '../lib/format';
import { getWorkCategories, getWorkCategoryLabel } from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { ParkVehicle, WorkOrder } from '../types';
import { appAlert } from '../providers/AlertProvider';

type Props = NativeStackScreenProps<RootStackParamList, 'Works'>;
type PickerKind = 'cat' | 'veh' | 'filter_cat' | 'filter_veh' | null;

export function WorksScreen({ navigation }: Props) {
  const { lang, t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [works, setWorks] = useState<WorkOrder[]>([]);
  const [parkVehicles, setParkVehicles] = useState<ParkVehicle[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'planned' | 'in_progress' | 'done'>('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('mecanique');
  const [parkVehicleId, setParkVehicleId] = useState('');
  const [picker, setPicker] = useState<PickerKind>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [wRes, pRes] = await Promise.all([
        userSpaceService.getWorks({
          category: categoryFilter || undefined,
          park_vehicle_id: vehicleFilter || undefined,
        }),
        userSpaceService.getParkVehicles().catch(() => ({ vehicles: [] })),
      ]);
      setWorks(wRes.works ?? []);
      setParkVehicles(pRes.vehicles ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, vehicleFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return works;
    return works.filter((w) => w.progress_status === statusFilter);
  }, [works, statusFilter]);

  const cycleStatus = async (item: WorkOrder) => {
    const next =
      item.progress_status === 'planned'
        ? 'in_progress'
        : item.progress_status === 'in_progress'
          ? 'done'
          : 'planned';
    await userSpaceService.updateWorkStatus(item.id, next);
    setWorks((prev) =>
      prev.map((w) => (w.id === item.id ? { ...w, progress_status: next } : w)),
    );
  };

  const handleCreate = async () => {
    if (!title.trim()) {
      appAlert(t.common.error, lang === 'fr' ? 'Titre requis.' : 'Title is required.');
      return;
    }
    setSaving(true);
    try {
      await userSpaceService.createWork({
        category,
        title: title.trim(),
        description: description.trim() || null,
        park_vehicle_id: parkVehicleId ? Number(parkVehicleId) : null,
        progress_status: 'planned',
      });
      setModalOpen(false);
      setTitle('');
      setDescription('');
      load();
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: number) => {
    appAlert(
      t.common.delete,
      lang === 'fr' ? 'Supprimer ce travail ?' : 'Delete this work order?',
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.common.delete,
          style: 'destructive',
          onPress: async () => {
            await userSpaceService.deleteWork(id);
            setWorks((prev) => prev.filter((w) => w.id !== id));
          },
        },
      ],
    );
  };

  const selectedFilterVehicle = parkVehicles.find((v) => String(v.id) === vehicleFilter);
  const selectedAddVehicle = parkVehicles.find((v) => String(v.id) === parkVehicleId);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t.userSpace.works}
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity style={styles.addBtn} onPress={() => setModalOpen(true)}>
            <Plus size={18} color={colors.white} />
          </TouchableOpacity>
        }
      />

      <View style={styles.filterRow}>
        {(
          [
            { k: 'all', l: lang === 'fr' ? 'Tous' : 'All' },
            { k: 'planned', l: lang === 'fr' ? 'Planifiés' : 'Planned' },
            { k: 'in_progress', l: lang === 'fr' ? 'En cours' : 'In progress' },
            { k: 'done', l: lang === 'fr' ? 'Terminés' : 'Done' },
          ] as const
        ).map((f) => (
          <TouchableOpacity
            key={f.k}
            style={[styles.filterPill, statusFilter === f.k && styles.filterPillActive]}
            onPress={() => setStatusFilter(f.k)}
          >
            <Text style={[styles.filterText, statusFilter === f.k && styles.filterTextActive]}>
              {f.l}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.subFilterRow}>
        <TouchableOpacity
          style={styles.filterChip}
          onPress={() => setPicker('filter_cat')}
        >
          <Text style={styles.filterChipText} numberOfLines={1}>
            {categoryFilter
              ? getWorkCategoryLabel(categoryFilter, lang)
              : lang === 'fr'
                ? 'Toutes catégories'
                : 'All categories'}
          </Text>
          <ChevronDown size={14} color={colors.muted} />
        </TouchableOpacity>
        {parkVehicles.length > 0 && (
          <TouchableOpacity
            style={styles.filterChip}
            onPress={() => setPicker('filter_veh')}
          >
            <Text style={styles.filterChipText} numberOfLines={1}>
              {selectedFilterVehicle
                ? `${selectedFilterVehicle.brand_name} ${selectedFilterVehicle.model_name}`
                : lang === 'fr'
                  ? 'Tous véhicules'
                  : 'All vehicles'}
            </Text>
            <ChevronDown size={14} color={colors.muted} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          onRefresh={load}
          refreshing={loading}
          renderItem={({ item }) => {
            const v = item.park_vehicle || item.parkVehicle;
            return (
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                    <Text style={styles.cat}>{getWorkCategoryLabel(item.category, lang)}</Text>
                    {!!item.quote && (
                      <Text style={styles.quoteBadge}>
                        {item.quote.quote_number} ({formatFcfa(item.quote.total_fcfa)})
                      </Text>
                    )}
                  </View>
                  <TouchableOpacity onPress={() => handleDelete(item.id)}>
                    <Trash2 size={15} color={colors.red} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.title}>{item.title}</Text>
                {!!v && (
                  <Text style={styles.vehicleMeta}>
                    {v.brand_name} {v.model_name} ({v.vehicle_code})
                  </Text>
                )}
                {!!item.description && <Text style={styles.desc}>{item.description}</Text>}
                <TouchableOpacity style={styles.statusBtn} onPress={() => cycleStatus(item)}>
                  <Text style={styles.statusText}>
                    {item.progress_status === 'done'
                      ? lang === 'fr'
                        ? 'Terminé'
                        : 'Done'
                      : item.progress_status === 'in_progress'
                        ? lang === 'fr'
                          ? 'En cours'
                          : 'In progress'
                        : lang === 'fr'
                          ? 'Planifié'
                          : 'Planned'}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyStateCard
              icon={<Wrench size={32} color={colors.orange} />}
              title={lang === 'fr' ? 'Aucun travail enregistré' : 'No work orders yet'}
              description={
                lang === 'fr'
                  ? 'Planifiez vos réparations ou validez un devis pour suivre l’avancement des travaux.'
                  : 'Schedule repairs or validate a quote to track work progress.'
              }
              ctaLabel={lang === 'fr' ? 'Nouveau travail' : 'New work order'}
              ctaIcon={<Plus size={16} color={colors.white} />}
              onCtaPress={() => setModalOpen(true)}
            />
          }
        />
      )}

      <Modal
        visible={modalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModalOpen(false)} />
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>
                {lang === 'fr' ? 'Nouveau travail' : 'New work order'}
              </Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={[styles.input, styles.selectRow]} onPress={() => setPicker('cat')}>
              <Text style={{ color: colors.text }}>
                {lang === 'fr' ? 'Catégorie' : 'Category'}: {getWorkCategoryLabel(category, lang)}
              </Text>
              <ChevronDown size={16} color={colors.muted} />
            </TouchableOpacity>
            {parkVehicles.length > 0 && (
              <TouchableOpacity style={[styles.input, styles.selectRow]} onPress={() => setPicker('veh')}>
                <Text style={{ color: colors.text }}>
                  {lang === 'fr' ? 'Véhicule' : 'Vehicle'}:{' '}
                  {selectedAddVehicle
                    ? `${selectedAddVehicle.brand_name} ${selectedAddVehicle.model_name}`
                    : lang === 'fr'
                      ? 'Optionnel'
                      : 'Optional'}
                </Text>
                <ChevronDown size={16} color={colors.muted} />
              </TouchableOpacity>
            )}
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={lang === 'fr' ? 'Titre (ex: Changement plaquettes) *' : 'Title (e.g. Brake pads) *'}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder={lang === 'fr' ? 'Détails (optionnel)' : 'Details (optional)'}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <TouchableOpacity style={styles.saveBtn} onPress={handleCreate} disabled={saving}>
              {saving ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.saveBtnText}>{t.common.save}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <SelectModal
        visible={picker === 'cat' || picker === 'filter_cat'}
        title={lang === 'fr' ? 'Catégorie' : 'Category'}
        options={getWorkCategories(lang)}
        selectedValue={picker === 'filter_cat' ? categoryFilter : category}
        searchable={false}
        allowClear={picker === 'filter_cat'}
        clearLabel={lang === 'fr' ? 'Toutes catégories' : 'All categories'}
        onSelect={(val) => {
          if (picker === 'filter_cat') setCategoryFilter(val);
          else setCategory(val);
        }}
        onClose={() => setPicker(null)}
      />

      <SelectModal
        visible={picker === 'veh' || picker === 'filter_veh'}
        title={lang === 'fr' ? 'Véhicule du parc' : 'Garage vehicle'}
        options={parkVehicles.map((v) => ({
          value: String(v.id),
          label: `${v.brand_name} ${v.model_name}`,
          subtitle: v.vehicle_code,
        }))}
        selectedValue={picker === 'filter_veh' ? vehicleFilter : parkVehicleId}
        clearLabel={picker === 'filter_veh' ? (lang === 'fr' ? 'Tous véhicules' : 'All vehicles') : (lang === 'fr' ? 'Aucun' : 'None')}
        onSelect={(val) => {
          if (picker === 'filter_veh') setVehicleFilter(val);
          else setParkVehicleId(val);
        }}
        onClose={() => setPicker(null)}
      />
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.orange,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  filterRow: {
    flexDirection: 'row' as const,
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
  },
  filterPillActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  filterText: { color: COLORS.muted, fontSize: 12, fontWeight: '600' as const },
  filterTextActive: { color: COLORS.white, fontWeight: '700' as const },
  subFilterRow: {
    flexDirection: 'row' as const,
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  filterChip: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 38,
    gap: 6,
  },
  filterChipText: { color: COLORS.text, fontSize: 12, fontWeight: '600' as const, flex: 1 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
  },
  rowBetween: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const },
  cat: { color: COLORS.orange, fontSize: 11, fontWeight: '800' as const, textTransform: 'uppercase' as const },
  quoteBadge: { color: COLORS.purple, fontSize: 11, fontWeight: '700' as const },
  title: { color: COLORS.heading, fontSize: 15, fontWeight: '700' as const },
  vehicleMeta: { color: COLORS.textSecondary, fontSize: 12 },
  desc: { color: COLORS.muted, fontSize: 13 },
  statusBtn: {
    alignSelf: 'flex-start' as const,
    marginTop: 4,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: { color: COLORS.text, fontSize: 12, fontWeight: '700' as const },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' as const },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    gap: 10,
  },
  modalTitle: { color: COLORS.heading, fontSize: 16, fontWeight: '700' as const },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    color: COLORS.text,
    fontSize: 14,
  },
  selectRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  saveBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 46,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  saveBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' as const },
});
