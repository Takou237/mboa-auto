import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  Share,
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
  ChevronDown,
  ChevronRight,
  FileText,
  Globe,
  LogOut,
  Mail,
  Pencil,
  Share2,
  User as UserIcon,
  Wallet,
  Wrench,
  X,
} from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal } from '../components/SelectModal';
import { CAMEROON_NEIGHBORHOODS_BY_CITY } from '../data/cameroonLocations';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useMeta } from '../providers/MetaProvider';
import { useNotifications } from '../providers/NotificationsProvider';
import { authService } from '../services/authService';
import { COLORS } from '../theme/colors';
import type { User } from '../types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export function AccountScreen() {
  const navigation = useNavigation<NavProp>();
  const { user, token, setUser, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { meta } = useMeta();
  const { unreadCount } = useNotifications();

  const [editOpen, setEditOpen] = useState(false);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('Douala');
  const [accountType, setAccountType] = useState<User['account_type']>('particulier');
  const [companyName, setCompanyName] = useState('');

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setPhone(user.phone || '');
    setWhatsapp(user.whatsapp_number || '');
    setCity(user.city || 'Douala');
    setAccountType(user.account_type || 'particulier');
    setCompanyName(user.company_name || '');
  }, [user]);

  const openEditProfile = () => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setWhatsapp(user.whatsapp_number || '');
      setCity(user.city || 'Douala');
      setAccountType(user.account_type || 'particulier');
      setCompanyName(user.company_name || '');
    }
    setEditOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!name.trim()) {
      Alert.alert(t.common.error, t.auth.missingName);
      return;
    }
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({
        name: name.trim(),
        phone: phone.trim() || null,
        whatsapp_number: whatsapp.trim() || null,
        city: city.trim() || 'Douala',
        account_type: accountType,
        company_name: accountType === 'concessionnaire' ? companyName.trim() || null : null,
      });
      setUser(res.user);
      setEditOpen(false);
      Alert.alert(t.common.success, t.account.profileUpdated);
    } catch (err) {
      Alert.alert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleShareClientCode = () => {
    if (!user?.client_code) return;
    Share.share({
      message: `${t.account.clientCode}: ${user.client_code}`,
    }).catch(() => {});
  };

  const cityOptions = (
    meta?.cities?.length
      ? meta.cities.map((c) => c.name)
      : Object.keys(CAMEROON_NEIGHBORHOODS_BY_CITY)
  ).map((c) => ({ value: c, label: c }));

  const handleLogout = () => {
    Alert.alert(t.account.logout, t.account.logoutConfirm, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.account.logout, style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.account.title} />

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* User Profile or Guest Card */}
        {token && user ? (
          <View style={styles.profileCard}>
            <View style={styles.profileTopRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{user.name.slice(0, 1).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.userName}>{user.company_name || user.name}</Text>
                <Text style={styles.userMeta}>
                  {user.email} • {user.city}
                </Text>
                {!!user.client_code && (
                  <TouchableOpacity style={styles.codeBadge} onPress={handleShareClientCode}>
                    <Text style={styles.codeText}>
                      {t.account.clientCode}: {user.client_code}
                    </Text>
                    <Share2 size={12} color="#C4B5FD" />
                  </TouchableOpacity>
                )}
              </View>
              <TouchableOpacity style={styles.editIconBtn} onPress={openEditProfile}>
                <Pencil size={16} color={COLORS.orange} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.editProfileBtn} onPress={openEditProfile}>
              <Pencil size={14} color={COLORS.text} />
              <Text style={styles.editProfileBtnText}>{t.account.editProfile}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.guestCard}>
            <UserIcon size={36} color={COLORS.orange} />
            <Text style={styles.guestTitle}>{t.account.guestTitle}</Text>
            <Text style={styles.guestSub}>{t.account.guestSub}</Text>
            <View style={styles.authBtns}>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => navigation.navigate('Login', { initialMode: 'login' })}
              >
                <Text style={styles.primaryBtnText}>{t.auth.signIn}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => navigation.navigate('Login', { initialMode: 'register' })}
              >
                <Text style={styles.secondaryBtnText}>{t.auth.signUp}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Language Selector (FR / EN) */}
        <View style={styles.section}>
          <View style={styles.langHeader}>
            <Globe size={16} color={COLORS.orange} />
            <Text style={styles.sectionTitle}>{t.account.language}</Text>
          </View>
          <View style={styles.langRow}>
            <TouchableOpacity
              style={[styles.langBtn, lang === 'fr' && styles.langBtnActive]}
              onPress={() => setLang('fr')}
            >
              <Text style={[styles.langText, lang === 'fr' && styles.langTextActive]}>
                🇫🇷 {t.account.french}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.langBtn, lang === 'en' && styles.langBtnActive]}
              onPress={() => setLang('en')}
            >
              <Text style={[styles.langText, lang === 'en' && styles.langTextActive]}>
                🇬🇧 {t.account.english}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* TODO(auth): conditionner avec {token && (...)} lorsque l'authentification sera finalisée */}
        <>
          {/* Marketplace Menu */}
            <View style={styles.menuCard}>
              <MenuRow
                icon={Car}
                label={t.account.myVehicles}
                onPress={() => navigation.navigate('MyVehicles')}
              />
              <MenuRow
                icon={Mail}
                label={t.account.myInquiries}
                onPress={() => navigation.navigate('Inquiries')}
              />
            </View>

            {/* User Space Menu */}
            <Text style={styles.groupHeading}>{t.account.userSpace}</Text>
            <View style={styles.menuCard}>
              <MenuRow
                icon={FileText}
                label={t.userSpace.quotes}
                onPress={() => navigation.navigate('Quotes')}
              />
              <MenuRow
                icon={Wrench}
                label={t.userSpace.works}
                onPress={() => navigation.navigate('Works')}
              />
              <MenuRow
                icon={Wallet}
                label={t.userSpace.expenses}
                onPress={() => navigation.navigate('Expenses')}
              />
              <MenuRow
                icon={Bell}
                label={t.userSpace.notifications}
                badge={unreadCount > 0 ? String(unreadCount) : undefined}
                onPress={() => navigation.navigate('Notifications')}
              />
              <MenuRow
                icon={BookOpen}
                label={t.userSpace.advice}
                onPress={() => navigation.navigate('Advice')}
              />
            </View>

            {token && (
              <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                <LogOut size={18} color={COLORS.red} />
                <Text style={styles.logoutText}>{t.account.logout}</Text>
              </TouchableOpacity>
            )}
          </>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={editOpen} animationType="slide" transparent onRequestClose={() => setEditOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.account.editProfile}</Text>
              <TouchableOpacity onPress={() => setEditOpen(false)}>
                <X size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>{t.auth.accountType}</Text>
            <View style={styles.typeRow}>
              <TouchableOpacity
                style={[styles.typeBtn, accountType === 'particulier' && styles.typeBtnActive]}
                onPress={() => setAccountType('particulier')}
              >
                <Text style={[styles.typeText, accountType === 'particulier' && styles.typeTextActive]}>
                  {t.auth.private}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeBtn, accountType === 'concessionnaire' && styles.typeBtnActive]}
                onPress={() => setAccountType('concessionnaire')}
              >
                <Text style={[styles.typeText, accountType === 'concessionnaire' && styles.typeTextActive]}>
                  {t.auth.pro}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>{t.auth.fullName}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t.auth.fullName}
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />

            {accountType === 'concessionnaire' && (
              <>
                <Text style={styles.fieldLabel}>{t.auth.companyName}</Text>
                <TextInput
                  value={companyName}
                  onChangeText={setCompanyName}
                  placeholder={t.auth.companyName}
                  placeholderTextColor={COLORS.muted}
                  style={styles.input}
                />
              </>
            )}

            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>{t.auth.phone}</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="+237 6XX XX XX XX"
                  placeholderTextColor={COLORS.muted}
                  keyboardType="phone-pad"
                  style={styles.input}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>{t.auth.whatsapp}</Text>
                <TextInput
                  value={whatsapp}
                  onChangeText={setWhatsapp}
                  placeholder="2376XXXXXXXX"
                  placeholderTextColor={COLORS.muted}
                  keyboardType="phone-pad"
                  style={styles.input}
                />
              </View>
            </View>

            <Text style={styles.fieldLabel}>{t.auth.city}</Text>
            <TouchableOpacity style={styles.selectBox} onPress={() => setCityPickerOpen(true)}>
              <Text style={styles.selectVal}>{city}</Text>
              <ChevronDown size={16} color={COLORS.muted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSaveProfile}
              disabled={savingProfile}
            >
              {savingProfile ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.saveBtnText}>{t.common.save}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <SelectModal
        visible={cityPickerOpen}
        title={t.auth.city}
        options={cityOptions}
        selectedValue={city}
        allowClear={false}
        onSelect={(val) => setCity(val)}
        onClose={() => setCityPickerOpen(false)}
      />
    </SafeAreaView>
  );
}

function MenuRow({
  icon: Icon,
  label,
  badge,
  onPress,
}: {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  label: string;
  badge?: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.menuRow} onPress={onPress}>
      <View style={styles.menuLeft}>
        <Icon size={18} color={COLORS.orange} />
        <Text style={styles.menuLabel}>{label}</Text>
      </View>
      <View style={styles.menuRight}>
        {!!badge && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
        <ChevronRight size={18} color={COLORS.muted} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 14, gap: 14, paddingBottom: 32 },
  profileCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
  },
  profileTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  editIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 38,
    borderRadius: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  editProfileBtnText: { color: COLORS.text, fontSize: 13, fontWeight: '700' },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: COLORS.orange, fontSize: 22, fontWeight: '900' },
  userName: { color: COLORS.white, fontSize: 17, fontWeight: '800' },
  userMeta: { color: COLORS.muted, fontSize: 13, marginTop: 2 },
  codeBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    backgroundColor: COLORS.purpleSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  codeText: { color: '#C4B5FD', fontSize: 12, fontWeight: '700' },
  guestCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  guestTitle: { color: COLORS.white, fontSize: 17, fontWeight: '800', marginTop: 4 },
  guestSub: { color: COLORS.muted, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  authBtns: { flexDirection: 'row', gap: 10, marginTop: 8, width: '100%' },
  primaryBtn: {
    flex: 1,
    backgroundColor: COLORS.orange,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 14 },
  secondaryBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { color: COLORS.text, fontWeight: '700', fontSize: 14 },
  section: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  langHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  langRow: { flexDirection: 'row', gap: 10 },
  langBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBtnActive: { borderColor: COLORS.orange, backgroundColor: COLORS.orangeSoft },
  langText: { color: COLORS.muted, fontSize: 13, fontWeight: '600' },
  langTextActive: { color: COLORS.orange, fontWeight: '700' },
  groupHeading: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginLeft: 4,
  },
  menuCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuLabel: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  menuRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: {
    backgroundColor: COLORS.orange,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  badgeText: { color: COLORS.white, fontSize: 11, fontWeight: '800' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.redSoft,
    borderRadius: 12,
    height: 46,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
  },
  logoutText: { color: COLORS.red, fontSize: 14, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  modalTitle: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
  fieldLabel: { color: COLORS.muted, fontSize: 11, fontWeight: '700', marginTop: 2 },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeBtn: {
    flex: 1,
    height: 38,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBtnActive: { borderColor: COLORS.orange, backgroundColor: COLORS.orangeSoft },
  typeText: { color: COLORS.muted, fontSize: 13, fontWeight: '600' },
  typeTextActive: { color: COLORS.orange, fontWeight: '700' },
  row2: { flexDirection: 'row', gap: 8 },
  input: {
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 44,
    paddingHorizontal: 12,
    color: COLORS.text,
    fontSize: 14,
  },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 44,
    paddingHorizontal: 12,
  },
  selectVal: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  saveBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 10,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  saveBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
});
