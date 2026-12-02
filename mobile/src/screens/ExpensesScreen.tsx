import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChevronDown, Plus, Trash2, X } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal } from '../components/SelectModal';
import { formatDate, formatFcfa } from '../lib/format';
import { getExpenseCategories, getExpenseCategoryLabel } from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { userSpaceService } from '../services/userSpaceService';
import { COLORS } from '../theme/colors';
import type { Expense, ParkVehicle } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Expenses'>;
type PickerKind = 'add_cat' | 'add_veh' | 'filter_cat' | 'filter_veh' | null;

export function ExpensesScreen({ navigation }: Props) {
  const { lang, t } = useLanguage();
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
      Alert.alert(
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
      Alert.alert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: number) => {
    Alert.alert(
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
            <Plus size={18} color={COLORS.white} />
          </TouchableOpacity>
        }
      />

      {/* KPI Summary matching Web ExpensesSection */}
      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>{lang === 'fr' ? 'Ce mois' : 'This month'}</Text>
          <Text style={[styles.kpiVal, { color: COLORS.orange }]} numberOfLines={1}>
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
          <ChevronDown size={14} color={COLORS.muted} />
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
            <ChevronDown size={14} color={COLORS.muted} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.orange} size="large" />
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
                  <Trash2 size={16} color={COLORS.red} />
                </TouchableOpacity>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>{t.common.noResults}</Text>
            </View>
          }
        />
      )}

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>
                {lang === 'fr' ? 'Nouvelle dépense' : 'New expense'}
              </Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={[styles.input, styles.selectRow]} onPress={() => setPicker('add_cat')}>
              <Text style={{ color: COLORS.text }}>
                {lang === 'fr' ? 'Catégorie' : 'Category'}: {getExpenseCategoryLabel(category, lang)}
              </Text>
              <ChevronDown size={16} color={COLORS.muted} />
            </TouchableOpacity>
            {parkVehicles.length > 0 && (
              <TouchableOpacity style={[styles.input, styles.selectRow]} onPress={() => setPicker('add_veh')}>
                <Text style={{ color: COLORS.text }}>
                  {lang === 'fr' ? 'Véhicule' : 'Vehicle'}:{' '}
                  {selectedAddVehicle
                    ? `${selectedAddVehicle.brand_name} ${selectedAddVehicle.model_name}`
                    : lang === 'fr'
                      ? 'Optionnel'
                      : 'Optional'}
                </Text>
                <ChevronDown size={16} color={COLORS.muted} />
              </TouchableOpacity>
            )}
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={lang === 'fr' ? 'Libellé (ex: Plein carburant) *' : 'Label (e.g. Fuel fill-up) *'}
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                placeholder={lang === 'fr' ? 'Montant FCFA *' : 'Amount FCFA *'}
                keyboardType="numeric"
                placeholderTextColor={COLORS.muted}
                style={[styles.input, { flex: 1 }]}
              />
              <TextInput
                value={expenseDate}
                onChangeText={setExpenseDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={COLORS.muted}
                style={[styles.input, { flex: 1 }]}
              />
            </View>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder={lang === 'fr' ? 'Note (optionnel)' : 'Note (optional)'}
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />
            <TouchableOpacity style={styles.saveBtn} onPress={handleAdd} disabled={saving}>
              {saving ? (
                <ActivityIndicator color={COLORS.white} />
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

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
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
  kpiLabel: { color: COLORS.muted, fontSize: 11, fontWeight: '600' },
  kpiVal: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  filterChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 38,
    gap: 6,
  },
  filterChipText: { color: COLORS.text, fontSize: 12, fontWeight: '600', flex: 1 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  cat: { color: COLORS.orange, fontSize: 11, fontWeight: '700' },
  title: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  date: { color: COLORS.muted, fontSize: 11, marginTop: 2 },
  amount: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
  empty: { padding: 32, alignItems: 'center' },
  emptyText: { color: COLORS.muted, fontSize: 14 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    gap: 10,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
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
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
