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
import { Plus, Trash2, X } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal } from '../components/SelectModal';
import { formatDateFr, formatFcfa } from '../lib/format';
import { EXPENSE_CATEGORIES, getExpenseCategoryLabel } from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { userSpaceService } from '../services/userSpaceService';
import { COLORS } from '../theme/colors';
import type { Expense, ParkVehicle } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Expenses'>;

export function ExpensesScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [parkVehicles, setParkVehicles] = useState<ParkVehicle[]>([]);
  const [totalFcfa, setTotalFcfa] = useState(0);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState('carburant');
  const [parkVehicleId, setParkVehicleId] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [picker, setPicker] = useState<'cat' | 'veh' | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, pRes] = await Promise.all([
        userSpaceService.getExpenses(),
        userSpaceService.getParkVehicles().catch(() => ({ vehicles: [] })),
      ]);
      setExpenses(res.expenses ?? []);
      setParkVehicles(pRes.vehicles ?? []);
      setTotalFcfa(
        res.summary?.total_fcfa ??
          (res.expenses ?? []).reduce((sum, e) => sum + e.amount_fcfa, 0),
      );
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async () => {
    if (!title.trim() || !amount) {
      Alert.alert(t.common.error, 'Titre et montant requis.');
      return;
    }
    setSaving(true);
    try {
      await userSpaceService.createExpense({
        category,
        park_vehicle_id: parkVehicleId ? Number(parkVehicleId) : null,
        title: title.trim(),
        amount_fcfa: Number(amount),
        expense_date: new Date().toISOString().slice(0, 10),
      });
      setModalOpen(false);
      setTitle('');
      setAmount('');
      load();
    } catch (err) {
      Alert.alert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t.userSpace.expenses}
        subtitle={`Total: ${formatFcfa(totalFcfa)}`}
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity style={styles.addBtn} onPress={() => setModalOpen(true)}>
            <Plus size={18} color={COLORS.white} />
          </TouchableOpacity>
        }
      />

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
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cat}>{getExpenseCategoryLabel(item.category)}</Text>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.date}>{formatDateFr(item.expense_date)}</Text>
              </View>
              <Text style={styles.amount}>{formatFcfa(item.amount_fcfa)}</Text>
              <TouchableOpacity
                onPress={async () => {
                  await userSpaceService.deleteExpense(item.id);
                  load();
                }}
              >
                <Trash2 size={16} color={COLORS.red} />
              </TouchableOpacity>
            </View>
          )}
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
              <Text style={styles.modalTitle}>Nouvelle dépense</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.input} onPress={() => setPicker('cat')}>
              <Text style={{ color: COLORS.text, lineHeight: 42 }}>
                Catégorie : {getExpenseCategoryLabel(category)}
              </Text>
            </TouchableOpacity>
            {parkVehicles.length > 0 && (
              <TouchableOpacity style={styles.input} onPress={() => setPicker('veh')}>
                <Text style={{ color: COLORS.text, lineHeight: 42 }}>
                  Véhicule :{' '}
                  {parkVehicles.find((v) => String(v.id) === parkVehicleId)?.brand_name ||
                    'Optionnel'}
                </Text>
              </TouchableOpacity>
            )}
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Libellé (ex: Plein carburant) *"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="Montant en FCFA *"
              keyboardType="numeric"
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
        visible={picker === 'cat'}
        title="Catégorie de dépense"
        options={EXPENSE_CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
        selectedValue={category}
        searchable={false}
        allowClear={false}
        onSelect={setCategory}
        onClose={() => setPicker(null)}
      />

      <SelectModal
        visible={picker === 'veh'}
        title="Véhicule du parc"
        options={parkVehicles.map((v) => ({
          value: String(v.id),
          label: `${v.brand_name} ${v.model_name}`,
          subtitle: v.vehicle_code,
        }))}
        selectedValue={parkVehicleId}
        clearLabel="Aucun"
        onSelect={setParkVehicleId}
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
  saveBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
});
