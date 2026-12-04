import React, { useCallback, useEffect, useState } from 'react';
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
import { ChevronDown, Plus, Trash2, Wallet, X } from 'lucide-react-native';
import { EmptyStateCard } from '../components/EmptyStateCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal } from '../components/SelectModal';
import { formatDate, formatFcfa } from '../lib/format';
import { getExpenseCategories, getExpenseCategoryLabel } from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { Expense, ParkVehicle } from '../types';
import { appAlert } from '../providers/AlertProvider';

type Props = NativeStackScreenProps<RootStackParamList, 'Expenses'>;
type PickerKind = 'add_cat' | 'add_veh' | 'filter_cat' | 'filter_veh' | null;

export function ExpensesScreen({ navigation }: Props) {
  const { lang, t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [parkVehicles, setParkVehicles] = useState<ParkVehicle[]>([]);
  const [summary, setSummary] = useState({ total_all_fcfa: 0, total_month_fcfa: 0, count: 0 });
  const [categoryFilter, setCategoryFilter] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState('carburant');
  const [parkVehicleId, setParkVehicleId] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [picker, setPicker] = useState<PickerKind>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, pRes] = await Promise.all([
        userSpaceService.getExpenses({
          category: categoryFilter || undefined,
          park_vehicle_id: vehicleFilter || undefined,
        }),
        userSpaceService.getParkVehicles().catch(() => ({ vehicles: [] })),
      ]);
      const list = res.expenses ?? [];
      setExpenses(list);
      setParkVehicles(pRes.vehicles ?? []);
      setSummary({
        total_all_fcfa:
          res.summary?.total_all_fcfa ?? list.reduce((sum, e) => sum + e.amount_fcfa, 0),
        total_month_fcfa: res.summary?.total_month_fcfa ?? 0,
        count: res.summary?.count ?? list.length,
      });
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, vehicleFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async () => {
    if (!title.trim() || !amount) {
      appAlert(
        t.common.error,
        lang === 'fr' ? 'Titre et montant requis.' : 'Title and amount are required.',
      );
      return;
    }
    setSaving(true);
    try {
      await userSpaceService.createExpense({
        category,
        park_vehicle_id: parkVehicleId ? Number(parkVehicleId) : null,
        title: title.trim(),
        amount_fcfa: Number(amount),
        expense_date: expenseDate.trim() || new Date().toISOString().slice(0, 10),
        notes: notes.trim() || null,
      });
      setModalOpen(false);
      setTitle('');
      setAmount('');
      setNotes('');
      setExpenseDate(new Date().toISOString().slice(0, 10));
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
      lang === 'fr' ? 'Supprimer cette dépense ?' : 'Delete this expense?',
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.common.delete,
          style: 'destructive',
          onPress: async () => {
            await userSpaceService.deleteExpense(id);
            load();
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
        title={t.userSpace.expenses}
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity style={styles.addBtn} onPress={() => setModalOpen(true)}>
            <Plus size={18} color={colors.white} />
          </TouchableOpacity>
        }
      />

      {/* KPI Summary matching Web ExpensesSection */}
      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>{lang === 'fr' ? 'Ce mois' : 'This month'}</Text>
          <Text style={[styles.kpiVal, { color: colors.orange }]} numberOfLines={1}>
            {formatFcfa(summary.total_month_fcfa)}
          </Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>{lang === 'fr' ? 'Total cumulé' : 'Total'}</Text>
          <Text style={styles.kpiVal} numberOfLines={1}>
            {formatFcfa(summary.total_all_fcfa)}
          </Text>
        </View>
        <View style={[styles.kpiCard, { flex: 0.55 }]}>
          <Text style={styles.kpiLabel}>{lang === 'fr' ? 'Opérations' : 'Entries'}</Text>
          <Text style={styles.kpiVal}>{summary.count}</Text>
        </View>
      </View>

      {/* Filters */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={styles.filterChip}
          onPress={() => setPicker('filter_cat')}
        >
          <Text style={styles.filterChipText} numberOfLines={1}>
            {categoryFilter
              ? getExpenseCategoryLabel(categoryFilter, lang)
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
          data={expenses}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          onRefresh={load}
          refreshing={loading}
          renderItem={({ item }) => {
            const v = item.park_vehicle || item.parkVehicle;
            return (
              <View style={styles.card}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cat}>{getExpenseCategoryLabel(item.category, lang)}</Text>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.date}>
                    {formatDate(item.expense_date, lang)}
                    {v ? ` • ${v.brand_name} ${v.model_name}` : ''}
                  </Text>
                </View>
                <Text style={styles.amount}>{formatFcfa(item.amount_fcfa)}</Text>
                <TouchableOpacity onPress={() => handleDelete(item.id)}>
                  <Trash2 size={16} color={colors.red} />
                </TouchableOpacity>
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyStateCard
              icon={<Wallet size={32} color={colors.orange} />}
              title={lang === 'fr' ? 'Aucune dépense enregistrée' : 'No expenses recorded yet'}
              description={
                lang === 'fr'
                  ? 'Ajoutez vos frais de carburant, assurance ou entretien pour suivre votre budget auto.'
                  : 'Log fuel, insurance, or maintenance costs to track your auto budget.'
              }
              ctaLabel={lang === 'fr' ? 'Ajouter une dépense' : 'Add an expense'}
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
                {lang === 'fr' ? 'Nouvelle dépense' : 'New expense'}
              </Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={[styles.input, styles.selectRow]} onPress={() => setPicker('add_cat')}>
              <Text style={{ color: colors.text }}>
                {lang === 'fr' ? 'Catégorie' : 'Category'}: {getExpenseCategoryLabel(category, lang)}
              </Text>
              <ChevronDown size={16} color={colors.muted} />
            </TouchableOpacity>
            {parkVehicles.length > 0 && (
              <TouchableOpacity style={[styles.input, styles.selectRow]} onPress={() => setPicker('add_veh')}>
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
              placeholder={lang === 'fr' ? 'Libellé (ex: Plein carburant) *' : 'Label (e.g. Fuel fill-up) *'}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                placeholder={lang === 'fr' ? 'Montant FCFA *' : 'Amount FCFA *'}
                keyboardType="numeric"
                placeholderTextColor={colors.muted}
                style={[styles.input, { flex: 1 }]}
              />
              <TextInput
                value={expenseDate}
                onChangeText={setExpenseDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.muted}
                style={[styles.input, { flex: 1 }]}
              />
            </View>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder={lang === 'fr' ? 'Note (optionnel)' : 'Note (optional)'}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <TouchableOpacity style={styles.saveBtn} onPress={handleAdd} disabled={saving}>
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
        visible={picker === 'add_cat' || picker === 'filter_cat'}
        title={lang === 'fr' ? 'Catégorie de dépense' : 'Expense category'}
        options={getExpenseCategories(lang)}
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
        visible={picker === 'add_veh' || picker === 'filter_veh'}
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
  kpiRow: {
    flexDirection: 'row' as const,
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    gap: 3,
  },
  kpiLabel: { color: COLORS.muted, fontSize: 11, fontWeight: '600' as const },
  kpiVal: { color: COLORS.heading, fontSize: 13, fontWeight: '800' as const },
  filterRow: {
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
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  cat: { color: COLORS.orange, fontSize: 11, fontWeight: '700' as const },
  title: { color: COLORS.heading, fontSize: 14, fontWeight: '700' as const },
  date: { color: COLORS.muted, fontSize: 11, marginTop: 2 },
  amount: { color: COLORS.heading, fontSize: 14, fontWeight: '800' as const },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' as const },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    gap: 10,
  },
  rowBetween: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const },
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
