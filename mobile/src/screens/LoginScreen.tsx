import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Building2, ChevronDown, Eye, EyeOff, Lock, Mail, MapPin, Phone, User as UserIcon } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal } from '../components/SelectModal';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { CAMEROON_NEIGHBORHOODS_BY_CITY } from '../data/cameroonLocations';
import { authService } from '../services/authService';
import type { RootStackParamList } from '../navigation/types';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

const CITIES = Object.keys(CAMEROON_NEIGHBORHOODS_BY_CITY);

export function LoginScreen({ navigation, route }: Props) {
  const { setAuth } = useAuth();
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [mode, setMode] = useState<'login' | 'register'>(
    route.params?.initialMode ?? 'login',
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('Douala');
  const [accountType, setAccountType] = useState<'particulier' | 'concessionnaire'>('particulier');
  const [companyName, setCompanyName] = useState('');
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError(t.auth.missingCredentials);
      return;
    }
    if (mode === 'register' && !name.trim()) {
      setError(t.auth.missingName);
      return;
    }
    if (mode === 'register' && password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (mode === 'register' && password !== passwordConfirmation) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await authService.login({ email: email.trim(), password });
        await setAuth(res.user, res.token);
      } else {
        const res = await authService.register({
          name: name.trim(),
          email: email.trim(),
          password,
          password_confirmation: passwordConfirmation,
          phone: phone.trim() || null,
          whatsapp_number: whatsapp.trim() || phone.trim() || null,
          city,
          account_type: accountType,
          company_name: accountType === 'concessionnaire' ? companyName.trim() || null : null,
        });
        await setAuth(res.user, res.token);
      }
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScreenHeader
        title={mode === 'login' ? t.auth.loginTitle : t.auth.registerTitle}
        subtitle="MboaAuto.cm"
        onBack={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: 140 }]}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, mode === 'login' && styles.tabActive]}
              onPress={() => {
                setMode('login');
                setError(null);
              }}
            >
              <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>
                {t.auth.signIn}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, mode === 'register' && styles.tabActive]}
              onPress={() => {
                setMode('register');
                setError(null);
              }}
            >
              <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>
                {t.auth.signUp}
              </Text>
            </TouchableOpacity>
          </View>

          {!!error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.card}>
            {mode === 'register' && (
              <>
                <Text style={styles.label}>{t.auth.accountType}</Text>
                <View style={styles.accountTypeRow}>
                  <TouchableOpacity
                    style={[
                      styles.typeBtn,
                      accountType === 'particulier' && styles.typeBtnActive,
                    ]}
                    onPress={() => setAccountType('particulier')}
                  >
                    <Text
                      style={[
                        styles.typeBtnText,
                        accountType === 'particulier' && styles.typeBtnTextActive,
                      ]}
                    >
                      {t.auth.private}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.typeBtn,
                      accountType === 'concessionnaire' && styles.typeBtnActive,
                    ]}
                    onPress={() => setAccountType('concessionnaire')}
                  >
                    <Text
                      style={[
                        styles.typeBtnText,
                        accountType === 'concessionnaire' && styles.typeBtnTextActive,
                      ]}
                    >
                      {t.auth.pro}
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.label}>{t.auth.fullName}</Text>
                <View style={styles.inputRow}>
                  <UserIcon size={16} color={colors.muted} />
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Ex: Jean Kamga"
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                  />
                </View>

                {accountType === 'concessionnaire' && (
                  <>
                    <Text style={styles.label}>{t.auth.companyName}</Text>
                    <View style={styles.inputRow}>
                      <Building2 size={16} color={colors.muted} />
                      <TextInput
                        value={companyName}
                        onChangeText={setCompanyName}
                        placeholder="Ex: Mboa Motors Sarl"
                        placeholderTextColor={colors.muted}
                        style={styles.input}
                      />
                    </View>
                  </>
                )}
              </>
            )}

            <Text style={styles.label}>{t.auth.email}</Text>
            <View style={styles.inputRow}>
              <Mail size={16} color={colors.muted} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="email@exemple.com"
                placeholderTextColor={colors.muted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
              />
            </View>

            <Text style={styles.label}>{t.auth.password}</Text>
            <View style={styles.inputRow}>
              <Lock size={16} color={colors.muted} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={colors.muted}
                secureTextEntry={!showPassword}
                style={styles.input}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={10}
              >
                {showPassword ? (
                  <EyeOff size={18} color={colors.muted} />
                ) : (
                  <Eye size={18} color={colors.muted} />
                )}
              </TouchableOpacity>
            </View>

            {mode === 'register' && (
              <>
                <Text style={styles.label}>Confirmer le mot de passe</Text>
                <View style={styles.inputRow}>
                  <Lock size={16} color={colors.muted} />
                  <TextInput
                    value={passwordConfirmation}
                    onChangeText={setPasswordConfirmation}
                    placeholder="••••••••"
                    placeholderTextColor={colors.muted}
                    secureTextEntry={!showPasswordConfirm}
                    style={styles.input}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPasswordConfirm((prev) => !prev)}
                    hitSlop={10}
                  >
                    {showPasswordConfirm ? (
                      <EyeOff size={18} color={colors.muted} />
                    ) : (
                      <Eye size={18} color={colors.muted} />
                    )}
                  </TouchableOpacity>
                </View>

                <Text style={styles.label}>{t.auth.phone}</Text>
                <View style={styles.inputRow}>
                  <Phone size={16} color={colors.muted} />
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="6XX XX XX XX"
                    placeholderTextColor={colors.muted}
                    keyboardType="phone-pad"
                    style={styles.input}
                  />
                </View>

                <Text style={styles.label}>{t.auth.whatsapp}</Text>
                <View style={styles.inputRow}>
                  <Phone size={16} color={colors.emerald} />
                  <TextInput
                    value={whatsapp}
                    onChangeText={setWhatsapp}
                    placeholder="2376XXXXXXXX"
                    placeholderTextColor={colors.muted}
                    keyboardType="phone-pad"
                    style={styles.input}
                  />
                </View>

                <Text style={styles.label}>{t.auth.city}</Text>
                <TouchableOpacity
                  style={styles.selectRow}
                  onPress={() => setCityModalOpen(true)}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <MapPin size={16} color={colors.orange} />
                    <Text style={styles.selectValue}>{city}</Text>
                  </View>
                  <ChevronDown size={18} color={colors.muted} />
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity
              style={[styles.submitBtn, loading && { opacity: 0.7 }]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.submitText}>
                  {mode === 'login' ? t.auth.signIn : t.auth.createAccount}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <SelectModal
        visible={cityModalOpen}
        title={t.auth.city}
        options={CITIES.map((c) => ({ value: c, label: c }))}
        selectedValue={city}
        allowClear={false}
        onSelect={(val) => val && setCity(val)}
        onClose={() => setCityModalOpen(false)}
      />
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scroll: {
    padding: 16,
    gap: 14,
  },
  tabs: {
    flexDirection: 'row' as const,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center' as const,
    borderRadius: 9,
  },
  tabActive: {
    backgroundColor: COLORS.orange,
  },
  tabText: {
    color: COLORS.muted,
    fontWeight: '600' as const,
    fontSize: 14,
  },
  tabTextActive: {
    color: COLORS.white,
    fontWeight: '700' as const,
  },
  errorBox: {
    backgroundColor: COLORS.redSoft,
    borderWidth: 1,
    borderColor: COLORS.red,
    borderRadius: 10,
    padding: 12,
  },
  errorText: {
    color: COLORS.red,
    fontSize: 13,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  accountTypeRow: {
    flexDirection: 'row' as const,
    gap: 8,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
    alignItems: 'center' as const,
  },
  typeBtnActive: {
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orangeSoft,
  },
  typeBtnText: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '600' as const,
  },
  typeBtnTextActive: {
    color: COLORS.orange,
    fontWeight: '700' as const,
  },
  inputRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
  },
  input: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
  },
  selectRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
  },
  selectValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '500' as const,
  },
  submitBtn: {
    marginTop: 10,
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 48,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  submitText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700' as const,
  },
});
