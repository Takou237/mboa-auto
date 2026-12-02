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
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Bell,
  BookOpen,
  Car,
  FileText,
  Plus,
  Wallet,
  Wrench,
  X,
} from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { formatKm } from '../lib/format';
import { getExpiryBadge } from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { userSpaceService } from '../services/userSpaceService';
import { COLORS } from '../theme/colors';
import type { ParkVehicle } from '../types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export function ParkScreen() {
  const navigation = useNavigation<NavProp>();
  const { token, user } = useAuth();
  const { t } = useLanguage();

  const [vehicles, setVehicles] = useState<ParkVehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [brandName, setBrandName] = useState('');
  const [modelName, setModelName] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [year, setYear] = useState('2018');
  const [mileageKm, setMileageKm] = useState('0');
  const [saving, setSaving] = useState(false);

  const loadPark = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await userSpaceService.getParkVehicles();
      setVehicles(res.vehicles ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadPark();
  }, [loadPark]);

  const handleAdd = async () => {
    if (!brandName.trim() || !modelName.trim()) {
      Alert.alert(t.common.error, 'Marque et modèle requis.');
      return;
    }
    setSaving(true);
    try {
      await userSpaceService.createParkVehicle({
        brand_name: brandName.trim(),
        model_name: modelName.trim(),
        plate_number: plateNumber.trim() || null,
        year: year ? Number(year) : null,
        mileage_km: Number(mileageKm) || 0,
        fuel_type: 'essence',
        transmission: 'manuelle',
      });
      setModalOpen(false);
      setBrandName('');
      setModelName('');
      setPlateNumber('');
      loadPark();
    } catch (err) {
      Alert.alert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  // TODO(auth): réactiver lorsque l'authentification sera finalisée
  /*
  if (!token) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title={t.userSpace.parkTitle} />
        <View style={styles.guestBox}>
          <Car size={42} color={COLORS.orange} />
          <Text style={styles.guestTitle}>{t.common.loginRequired}</Text>
          <Text style={styles.guestSub}>{t.account.guestSub}</Text>
          <TouchableOpacity
            style={styles.loginBtn}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginBtnText}>{t.auth.signIn}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }
  */

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t.userSpace.parkTitle}
        subtitle={user?.client_code ? `${t.account.clientCode}: ${user.client_code}` : undefined}
        rightElement={
          <TouchableOpacity style={styles.addBtn} onPress={() => setModalOpen(true)}>
            <Plus size={18} color={COLORS.white} />
          </TouchableOpacity>
        }
      />

      {/* Quick User Space Navigation */}
      <View style={styles.shortcuts}>
        <Shortcut icon={FileText} label={t.userSpace.quotes} onPress={() => navigation.navigate('Quotes')} />
        <Shortcut icon={Wrench} label={t.userSpace.works} onPress={() => navigation.navigate('Works')} />
        <Shortcut icon={Wallet} label={t.userSpace.expenses} onPress={() => navigation.navigate('Expenses')} />
        <Shortcut icon={Bell} label="Alertes" onPress={() => navigation.navigate('Notifications')} />
        <Shortcut icon={BookOpen} label="Conseils" onPress={() => navigation.navigate('Advice')} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={vehicles}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 12 }}
          onRefresh={loadPark}
          refreshing={loading}
          renderItem={({ item }) => {
            const ins = getExpiryBadge(item.insurance_expires_at);
            const tv = getExpiryBadge(item.technical_visit_expires_at);
            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => navigation.navigate('ParkVehicleDetail', { parkVehicleId: item.id })}
              >
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>
                      {item.brand_name} {item.model_name}
                    </Text>
                    <Text style={styles.cardSub}>
                      {item.plate_number || 'Sans immat.'} • {formatKm(item.mileage_km)}
                    </Text>
                  </View>
                  <View style={styles.codePill}>
                    <Text style={styles.codeText}>{item.vehicle_code}</Text>
                  </View>
                </View>

                <View style={styles.badgesRow}>
                  {ins && (
                    <View style={[styles.expiryPill, { backgroundColor: ins.bg }]}>
                      <Text style={[styles.expiryText, { color: ins.color }]}>
                        Assurance: {ins.label}
                      </Text>
                    </View>
                  )}
                  {tv && (
                    <View style={[styles.expiryPill, { backgroundColor: tv.bg }]}>
                      <Text style={[styles.expiryText, { color: tv.color }]}>
                        Visite: {tv.label}
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>
                Aucun véhicule dans votre parc. Appuyez sur + pour en ajouter un.
              </Text>
            </View>
          }
        />
      )}

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Ajouter un véhicule au parc</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <TextInput
              value={brandName}
              onChangeText={setBrandName}
              placeholder="Marque (ex: Toyota) *"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />
            <TextInput
              value={modelName}
              onChangeText={setModelName}
              placeholder="Modèle (ex: Corolla) *"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />
            <TextInput
              value={plateNumber}
              onChangeText={setPlateNumber}
              placeholder="Immatriculation (ex: LT 123 AB)"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                value={year}
                onChangeText={setYear}
                placeholder="Année"
                keyboardType="numeric"
                placeholderTextColor={COLORS.muted}
                style={[styles.input, { flex: 1 }]}
              />
              <TextInput
                value={mileageKm}
                onChangeText={setMileageKm}
                placeholder="Kilométrage"
                keyboardType="numeric"
                placeholderTextColor={COLORS.muted}
                style={[styles.input, { flex: 1 }]}
              />
            </View>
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
    </SafeAreaView>
  );
}

function Shortcut({
  icon: Icon,
  label,
  onPress,
}: {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.shortcutItem} onPress={onPress}>
      <View style={styles.shortcutIcon}>
        <Icon size={17} color={COLORS.orange} />
      </View>
      <Text style={styles.shortcutLabel} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  guestBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 10 },
  guestTitle: { color: COLORS.white, fontSize: 18, fontWeight: '800' },
  guestSub: { color: COLORS.muted, fontSize: 14, textAlign: 'center' },
  loginBtn: {
    marginTop: 8,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  loginBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcuts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  shortcutItem: { alignItems: 'center', gap: 5, flex: 1 },
  shortcutIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutLabel: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  cardTitle: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
  cardSub: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  codePill: {
    backgroundColor: COLORS.purpleSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  codeText: { color: '#C4B5FD', fontSize: 11, fontWeight: '700' },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  expiryPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  expiryText: { fontSize: 11, fontWeight: '700' },
  empty: { padding: 32, alignItems: 'center' },
  emptyText: { color: COLORS.muted, fontSize: 14, textAlign: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    gap: 10,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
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
    marginTop: 4,
  },
  saveBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
});
