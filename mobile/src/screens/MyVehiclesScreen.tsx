import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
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
import { CheckCircle2, ChevronDown, Pencil, Trash2, X } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal } from '../components/SelectModal';
import { CAMEROON_NEIGHBORHOODS_BY_CITY } from '../data/cameroonLocations';
import { resolveMediaUrl } from '../lib/config';
import { formatFcfa } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useMeta } from '../providers/MetaProvider';
import { useTheme } from '../providers/ThemeProvider';
import { vehicleService } from '../services/vehicleService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { Vehicle } from '../types';
import { appAlert } from '../providers/AlertProvider';

type Props = NativeStackScreenProps<RootStackParamList, 'MyVehicles'>;

export function MyVehiclesScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const { meta } = useMeta();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [title, setTitle] = useState('');
  const [priceFcfa, setPriceFcfa] = useState('');
  const [city, setCity] = useState('Douala');
  const [neighborhood, setNeighborhood] = useState('');
  const [status, setStatus] = useState<Vehicle['status']>('active');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await vehicleService.getMyVehicles();
      setVehicles(res.vehicles ?? res.data ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cityOptions = useMemo(
    () =>
      (
        meta?.cities?.length
          ? meta.cities.map((c) => c.name)
          : Object.keys(CAMEROON_NEIGHBORHOODS_BY_CITY)
      ).map((c) => ({ value: c, label: c })),
    [meta?.cities],
  );

  const openEdit = (v: Vehicle) => {
    setEditing(v);
    setTitle(v.title);
    setPriceFcfa(String(v.price_fcfa));
    setCity(v.city || 'Douala');
    setNeighborhood(v.neighborhood || '');
    setStatus(v.status);
    setDescription(v.description || '');
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    const price = Number(priceFcfa);
    if (!title.trim() || !city.trim() || Number.isNaN(price) || price < 100000) {
      appAlert(t.common.error, t.listings.invalidFields);
      return;
    }
    setSaving(true);
    try {
      const res = await vehicleService.updateVehicle(editing.id, {
        title: title.trim(),
        price_fcfa: price,
        city: city.trim(),
        neighborhood: neighborhood.trim() || null,
        status,
        description: description.trim() || null,
      });
      setVehicles((prev) => prev.map((v) => (v.id === editing.id ? res.vehicle : v)));
      setEditing(null);
      appAlert(t.common.success, t.listings.updated);
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSold = async (v: Vehicle) => {
    const nextStatus: Vehicle['status'] = v.status === 'sold' ? 'active' : 'sold';
    try {
      const res = await vehicleService.updateVehicle(v.id, { status: nextStatus });
      setVehicles((prev) => prev.map((item) => (item.id === v.id ? res.vehicle : item)));
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleDelete = (id: number) => {
    appAlert(t.common.delete, t.listings.deleteConfirm, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: async () => {
          try {
            await vehicleService.deleteVehicle(id);
            setVehicles((prev) => prev.filter((v) => v.id !== id));
          } catch (err) {
            appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
          }
        },
      },
    ]);
  };

  const getStatusBadge = (s: Vehicle['status']) => {
    if (s === 'sold') {
      return { label: t.listings.statusSold, bg: colors.redSoft, color: colors.red };
    }
    if (s === 'draft') {
      return { label: t.listings.statusDraft, bg: colors.inputBg, color: colors.muted };
    }
    return { label: t.listings.statusActive, bg: colors.emeraldSoft, color: colors.emerald };
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.account.myVehicles} onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={vehicles}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          onRefresh={load}
          refreshing={loading}
          renderItem={({ item }) => {
            const badge = getStatusBadge(item.status);
            const thumb = resolveMediaUrl(item.images?.[0]?.path);
            return (
              <View style={styles.card}>
                <TouchableOpacity
                  style={styles.cardTop}
                  onPress={() => navigation.navigate('VehicleDetail', { vehicleId: item.id })}
                >
                  <Image source={{ uri: thumb }} style={styles.thumb} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={styles.titleRow}>
                      <Text style={styles.title} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.badgeText, { color: badge.color }]}>
                          {badge.label}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.price}>{formatFcfa(item.price_fcfa)}</Text>
                    <Text style={styles.meta}>
                      {item.city} • {item.views_count} {t.listings.views}
                    </Text>
                  </View>
                </TouchableOpacity>

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.soldBtn}
                    onPress={() => handleToggleSold(item)}
                  >
                    <CheckCircle2 size={14} color={colors.emerald} />
                    <Text style={styles.soldBtnText}>
                      {item.status === 'sold' ? t.listings.reactivate : t.listings.markSold}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.iconBtn}
                    onPress={() =>
                      navigation.navigate('MainTabs', {
                        screen: 'SellTab',
                        params: { editVehicleId: item.id, nonce: Date.now() },
                      })
                    }
                  >
                    <Pencil size={16} color={colors.text} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.delBtn} onPress={() => handleDelete(item.id)}>
                    <Trash2 size={16} color={colors.red} />
                  </TouchableOpacity>
                </View>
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

      {/* Edit Listing Modal */}
      <Modal
        visible={!!editing}
        animationType="slide"
        transparent
        onRequestClose={() => setEditing(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setEditing(null)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.listings.editTitle}</Text>
              <TouchableOpacity onPress={() => setEditing(null)}>
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>{t.sell.vehicleTitle}</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />

            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>{t.sell.price}</Text>
                <TextInput
                  value={priceFcfa}
                  onChangeText={setPriceFcfa}
                  keyboardType="numeric"
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>{t.home.city}</Text>
                <TouchableOpacity
                  style={styles.selectBox}
                  onPress={() => setCityPickerOpen(true)}
                >
                  <Text style={styles.selectVal}>{city}</Text>
                  <ChevronDown size={15} color={colors.muted} />
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.fieldLabel}>{t.sell.neighborhood}</Text>
            <TextInput
              value={neighborhood}
              onChangeText={setNeighborhood}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />

            <Text style={styles.fieldLabel}>{t.listings.statusLabel}</Text>
            <View style={styles.statusRow}>
              {(['active', 'sold', 'draft'] as const).map((s) => {
                const label =
                  s === 'active'
                    ? t.listings.statusActive
                    : s === 'sold'
                      ? t.listings.statusSold
                      : t.listings.statusDraft;
                const active = status === s;
                return (
                  <TouchableOpacity
                    key={s}
                    style={[styles.statusPill, active && styles.statusPillActive]}
                    onPress={() => setStatus(s)}
                  >
                    <Text style={[styles.statusPillText, active && styles.statusPillTextActive]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>{t.sell.description}</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              placeholderTextColor={colors.muted}
              style={[styles.input, { height: 78, textAlignVertical: 'top', paddingTop: 10 }]}
            />

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSaveEdit}
              disabled={saving}
            >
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
        visible={cityPickerOpen}
        title={t.home.city}
        options={cityOptions}
        selectedValue={city}
        allowClear={false}
        onSelect={(val) => setCity(val)}
        onClose={() => setCityPickerOpen(false)}
      />
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 10,
  },
  cardTop: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12 },
  thumb: { width: 76, height: 60, borderRadius: 8, backgroundColor: COLORS.inputBg },
  titleRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6 },
  title: { flex: 1, color: COLORS.heading, fontSize: 14, fontWeight: '700' as const },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '800' as const },
  price: { color: COLORS.orange, fontSize: 14, fontWeight: '800' as const },
  meta: { color: COLORS.muted, fontSize: 12 },
  actionsRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
  },
  soldBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  soldBtnText: { color: COLORS.text, fontSize: 12, fontWeight: '700' as const },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  delBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.redSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  empty: { padding: 32, alignItems: 'center' as const },
  emptyText: { color: COLORS.muted, fontSize: 14 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end' as const,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 8,
  },
  modalHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 4,
  },
  modalTitle: { color: COLORS.heading, fontSize: 16, fontWeight: '800' as const },
  fieldLabel: { color: COLORS.muted, fontSize: 11, fontWeight: '700' as const, marginTop: 2 },
  row2: { flexDirection: 'row' as const, gap: 8 },
  input: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 42,
    paddingHorizontal: 12,
    color: COLORS.text,
    fontSize: 14,
  },
  selectBox: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: COLORS.inputBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 42,
    paddingHorizontal: 12,
  },
  selectVal: { color: COLORS.text, fontSize: 14, fontWeight: '600' as const },
  statusRow: { flexDirection: 'row' as const, gap: 8 },
  statusPill: {
    flex: 1,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  statusPillActive: { borderColor: COLORS.orange, backgroundColor: COLORS.orangeSoft },
  statusPillText: { color: COLORS.muted, fontSize: 12, fontWeight: '600' as const },
  statusPillTextActive: { color: COLORS.orange, fontWeight: '700' as const },
  saveBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 10,
    height: 46,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginTop: 6,
  },
  saveBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '800' as const },
});
