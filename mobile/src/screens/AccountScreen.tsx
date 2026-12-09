import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Share,
  Switch,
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
  ClipboardCheck,
  FileText,
  Globe,
  Heart,
  LogOut,
  Mail,
  Moon,
  Pencil,
  Share2,
  Smartphone,
  Sun,
  User as UserIcon,
  Wallet,
  Wrench,
} from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { FormModal } from '../components/FormModal';
import { SelectModal } from '../components/SelectModal';
import { CAMEROON_NEIGHBORHOODS_BY_CITY } from '../data/cameroonLocations';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useMeta } from '../providers/MetaProvider';
import { useNotifications } from '../providers/NotificationsProvider';
import { useTheme } from '../providers/ThemeProvider';
import { authService } from '../services/authService';
import {
  displayLocalNotification,
  getEngagementPushEnabled,
  registerFcmToken,
  requestPushPermission,
  setEngagementPushEnabled,
} from '../services/pushService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { ThemeMode, User } from '../types';
import { appAlert } from '../providers/AlertProvider';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export function AccountScreen() {
  const navigation = useNavigation<NavProp>();
  const { user, token, setUser, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { meta } = useMeta();
  const { unreadCount, unreadInquiriesCount } = useNotifications();
  const { themeMode, setThemeMode, colors } = useTheme();
  const styles = useThemedStyles(createStyles);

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

  const [engagementPush, setEngagementPush] = useState(true);
  useEffect(() => {
    getEngagementPushEnabled().then(setEngagementPush);
  }, []);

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
      appAlert(t.common.error, t.auth.missingName);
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
      appAlert(t.common.success, t.account.profileUpdated);
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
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
    appAlert(t.account.logout, t.account.logoutConfirm, [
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
                    <Share2 size={12} color={colors.purple} />
                  </TouchableOpacity>
                )}
              </View>
              <TouchableOpacity style={styles.editIconBtn} onPress={openEditProfile}>
                <Pencil size={16} color={colors.orange} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.editProfileBtn} onPress={openEditProfile}>
              <Pencil size={14} color={colors.text} />
              <Text style={styles.editProfileBtnText}>{t.account.editProfile}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.guestCard}>
            <UserIcon size={36} color={colors.orange} />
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
            <Globe size={16} color={colors.orange} />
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

        {/* Theme Selector (System / Dark / Light) */}
        <View style={styles.section}>
          <View style={styles.langHeader}>
            <Sun size={16} color={colors.orange} />
            <Text style={styles.sectionTitle}>{t.account.theme}</Text>
          </View>
          <View style={styles.langRow}>
            {(
              [
                { mode: 'system', label: t.account.themeSystem, Icon: Smartphone },
                { mode: 'dark', label: t.account.themeDark, Icon: Moon },
                { mode: 'light', label: t.account.themeLight, Icon: Sun },
              ] as {
                mode: ThemeMode;
                label: string;
                Icon: React.ComponentType<{ size?: number; color?: string }>;
              }[]
            ).map(({ mode, label, Icon }) => {
              const active = themeMode === mode;
              return (
                <TouchableOpacity
                  key={mode}
                  style={[styles.langBtn, styles.themeBtn, active && styles.langBtnActive]}
                  onPress={() => setThemeMode(mode)}
                >
                  <Icon size={14} color={active ? colors.orange : colors.muted} />
                  <Text style={[styles.langText, active && styles.langTextActive]}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {token && (
          <>
            {/* Marketplace Menu */}
            <View style={styles.menuCard}>
              <MenuRow
                icon={Heart}
                label={t.tabs.favorites}
                onPress={() => navigation.navigate('Favorites')}
              />
              <MenuRow
                icon={Car}
                label={t.account.myVehicles}
                onPress={() => navigation.navigate('MyVehicles')}
              />
              <MenuRow
                icon={Mail}
                label={t.account.myInquiries}
                badge={unreadInquiriesCount > 0 ? String(unreadInquiriesCount) : undefined}
                onPress={() => navigation.navigate('Inquiries')}
              />
              <MenuRow
                icon={Car}
                label="Ventes directes (24h)"
                onPress={() => navigation.navigate('DirectSale')}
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
                icon={FileText}
                label={lang === 'fr' ? 'Factures' : 'Invoices'}
                onPress={() => navigation.navigate('Invoices')}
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
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <Bell size={17} color={colors.orange} />
                  <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600', flex: 1 }}>
                    {lang === 'fr' ? 'Offres & nouveautés (48h)' : 'Offers & news (48h)'}
                  </Text>
                </View>
                <Switch
                  value={engagementPush}
                  onValueChange={(val) => {
                    setEngagementPush(val);
                    setEngagementPushEnabled(val);
                  }}
                  trackColor={{ false: colors.border, true: colors.orangeSoft }}
                  thumbColor={engagementPush ? colors.orange : colors.muted}
                />
              </View>
              <MenuRow
                icon={Bell}
                label={lang === 'fr' ? 'Tester les notifications push' : 'Test push notifications'}
                onPress={async () => {
                  const granted = await requestPushPermission();
                  const fcmRes = await registerFcmToken();
                  await displayLocalNotification(
                    'Test MboaAuto',
                    granted
                      ? 'Les notifications système fonctionnent !'
                      : 'Permission notifications refusée sur cet appareil.',
                  );
                  appAlert(
                    lang === 'fr' ? 'Diagnostic Push' : 'Push Diagnostics',
                    [
                      `Permission OS : ${granted ? 'Accordée' : 'Refusée'}`,
                      `Enregistrement FCM : ${fcmRes.ok ? 'OK (token enregistré)' : `Échec (${fcmRes.reason || 'inconnu'})`}`,
                    ].join('\n'),
                  );
                }}
              />
              <MenuRow
                icon={Wrench}
                label="Garages & Rendez-vous"
                onPress={() => navigation.navigate('Garages')}
              />
              <MenuRow
                icon={Wrench}
                label={lang === 'fr' ? 'Mes garages' : 'My garages'}
                onPress={() => navigation.navigate('MyGarages')}
              />
              <MenuRow
                icon={ClipboardCheck}
                label={lang === 'fr' ? 'Inspections & Services' : 'Inspections & Services'}
                onPress={() => navigation.navigate('Services')}
              />
            </View>

            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <LogOut size={18} color={colors.red} />
              <Text style={styles.logoutText}>{t.account.logout}</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      {/* Edit Profile Modal */}
      <FormModal
        visible={editOpen}
        title={t.account.editProfile}
        onClose={() => setEditOpen(false)}
      >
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
              placeholderTextColor={colors.muted}
              style={styles.input}
            />

            {accountType === 'concessionnaire' && (
              <>
                <Text style={styles.fieldLabel}>{t.auth.companyName}</Text>
                <TextInput
                  value={companyName}
                  onChangeText={setCompanyName}
                  placeholder={t.auth.companyName}
                  placeholderTextColor={colors.muted}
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
                  placeholderTextColor={colors.muted}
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
                  placeholderTextColor={colors.muted}
                  keyboardType="phone-pad"
                  style={styles.input}
                />
              </View>
            </View>

            <Text style={styles.fieldLabel}>{t.auth.city}</Text>
            <TouchableOpacity style={styles.selectBox} onPress={() => setCityPickerOpen(true)}>
              <Text style={styles.selectVal}>{city}</Text>
              <ChevronDown size={16} color={colors.muted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSaveProfile}
              disabled={savingProfile}
            >
              {savingProfile ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.saveBtnText}>{t.common.save}</Text>
              )}
            </TouchableOpacity>
      </FormModal>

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
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <TouchableOpacity style={styles.menuRow} onPress={onPress}>
      <View style={styles.menuLeft}>
        <Icon size={18} color={colors.orange} />
        <Text style={styles.menuLabel}>{label}</Text>
      </View>
      <View style={styles.menuRight}>
        {!!badge && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
        <ChevronRight size={18} color={colors.muted} />
      </View>
    </TouchableOpacity>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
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
  profileTopRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12 },
  editIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  editProfileBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    height: 38,
    borderRadius: 9,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  editProfileBtnText: { color: COLORS.text, fontSize: 13, fontWeight: '700' as const },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  avatarText: { color: COLORS.orange, fontSize: 22, fontWeight: '900' as const },
  userName: { color: COLORS.heading, fontSize: 17, fontWeight: '800' as const },
  userMeta: { color: COLORS.muted, fontSize: 13, marginTop: 2 },
  codeBadge: {
    alignSelf: 'flex-start' as const,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    marginTop: 6,
    backgroundColor: COLORS.purpleSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  codeText: { color: COLORS.purple, fontSize: 12, fontWeight: '700' as const },
  guestCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    alignItems: 'center' as const,
    gap: 8,
  },
  guestTitle: { color: COLORS.heading, fontSize: 17, fontWeight: '800' as const, marginTop: 4 },
  guestSub: { color: COLORS.muted, fontSize: 13, textAlign: 'center' as const, lineHeight: 19 },
  authBtns: { flexDirection: 'row' as const, gap: 10, marginTop: 8, width: '100%' as const },
  primaryBtn: {
    flex: 1,
    backgroundColor: COLORS.orange,
    height: 44,
    borderRadius: 10,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  primaryBtnText: { color: COLORS.white, fontWeight: '700' as const, fontSize: 14 },
  secondaryBtn: {
    flex: 1,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 44,
    borderRadius: 10,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  secondaryBtnText: { color: COLORS.text, fontWeight: '700' as const, fontSize: 14 },
  section: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  langHeader: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  sectionTitle: { color: COLORS.heading, fontSize: 14, fontWeight: '700' as const },
  langRow: { flexDirection: 'row' as const, gap: 8 },
  langBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  themeBtn: { flexDirection: 'row' as const, gap: 6 },
  langBtnActive: { borderColor: COLORS.orange, backgroundColor: COLORS.orangeSoft },
  langText: { color: COLORS.muted, fontSize: 13, fontWeight: '600' as const },
  langTextActive: { color: COLORS.orange, fontWeight: '700' as const },
  groupHeading: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700' as const,
    textTransform: 'uppercase' as const,
    marginLeft: 4,
  },
  menuCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden' as const,
  },
  menuRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  menuLeft: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12 },
  menuLabel: { color: COLORS.text, fontSize: 14, fontWeight: '600' as const },
  menuRight: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  badge: {
    backgroundColor: COLORS.orange,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  badgeText: { color: COLORS.white, fontSize: 11, fontWeight: '800' as const },
  logoutBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: COLORS.redSoft,
    borderRadius: 12,
    height: 46,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
  },
  logoutText: { color: COLORS.red, fontSize: 14, fontWeight: '700' as const },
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
    gap: 10,
  },
  modalHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 4,
  },
  modalTitle: { color: COLORS.heading, fontSize: 16, fontWeight: '800' as const },
  fieldLabel: { color: COLORS.muted, fontSize: 11, fontWeight: '700' as const, marginTop: 2 },
  typeRow: { flexDirection: 'row' as const, gap: 8 },
  typeBtn: {
    flex: 1,
    height: 38,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  typeBtnActive: { borderColor: COLORS.orange, backgroundColor: COLORS.orangeSoft },
  typeText: { color: COLORS.muted, fontSize: 13, fontWeight: '600' as const },
  typeTextActive: { color: COLORS.orange, fontWeight: '700' as const },
  row2: { flexDirection: 'row' as const, gap: 8 },
  input: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 44,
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
    height: 44,
    paddingHorizontal: 12,
  },
  selectVal: { color: COLORS.text, fontSize: 14, fontWeight: '600' as const },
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
