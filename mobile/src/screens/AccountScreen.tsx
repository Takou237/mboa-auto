import React from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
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
  ChevronRight,
  FileText,
  Globe,
  LogOut,
  Mail,
  User as UserIcon,
  Wallet,
  Wrench,
} from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useNotifications } from '../providers/NotificationsProvider';
import { COLORS } from '../theme/colors';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export function AccountScreen() {
  const navigation = useNavigation<NavProp>();
  const { user, token, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { unreadCount } = useNotifications();

  const handleLogout = () => {
    Alert.alert(t.account.logout, 'Voulez-vous vraiment vous déconnecter ?', [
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
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user.name.slice(0, 1).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{user.company_name || user.name}</Text>
              <Text style={styles.userMeta}>{user.email}</Text>
              {!!user.client_code && (
                <View style={styles.codeBadge}>
                  <Text style={styles.codeText}>
                    {t.account.clientCode}: {user.client_code}
                  </Text>
                </View>
              )}
            </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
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
});
