import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { BookOpen, Search } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { AdviceArticle } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Advice'>;

const ADVICE_CATEGORIES = [
  { value: '', label_fr: 'Tous', label_en: 'All' },
  { value: 'code_route', label_fr: 'Code de la route', label_en: 'Highway Code' },
  { value: 'entretien', label_fr: 'Entretien', label_en: 'Maintenance' },
  { value: 'securite', label_fr: 'Sécurité & Visite', label_en: 'Safety & Inspection' },
] as const;

export function AdviceScreen({ navigation }: Props) {
  const { lang, t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [articles, setArticles] = useState<AdviceArticle[]>([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userSpaceService.getAdvice(
        category || undefined,
        search.trim() || undefined,
      );
      setArticles(res.articles ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [category, search]);

  useEffect(() => {
    load();
  }, [load]);

  const getCategoryLabel = (val: string) => {
    const found = ADVICE_CATEGORIES.find((c) => c.value === val);
    if (!found) return val.toUpperCase();
    return lang === 'fr' ? found.label_fr : found.label_en;
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.userSpace.advice} onBack={() => navigation.goBack()} />

      <View style={styles.controls}>
        <View style={styles.searchBox}>
          <Search size={16} color={colors.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={lang === 'fr' ? 'Rechercher un conseil...' : 'Search a tip...'}
            placeholderTextColor={colors.muted}
            style={styles.searchInput}
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRow}
        >
          {ADVICE_CATEGORIES.map((c) => {
            const active = category === c.value;
            return (
              <TouchableOpacity
                key={c.value || 'all'}
                style={[styles.pill, active && styles.pillActive]}
                onPress={() => setCategory(c.value)}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {lang === 'fr' ? c.label_fr : c.label_en}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={articles}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 12 }}
          onRefresh={load}
          refreshing={loading}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.catRow}>
                <BookOpen size={14} color={colors.orange} />
                <Text style={styles.cat}>{getCategoryLabel(item.category)}</Text>
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.summary}>{item.summary}</Text>
              <View style={styles.divider} />
              <Text style={styles.content}>{item.content}</Text>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>{t.common.noResults}</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  controls: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchBox: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14 },
  pillsRow: { gap: 8, paddingBottom: 4 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  pillText: { color: COLORS.muted, fontSize: 12, fontWeight: '700' as const },
  pillTextActive: { color: COLORS.white },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
  },
  catRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6 },
  cat: { color: COLORS.orange, fontSize: 11, fontWeight: '800' as const },
  title: { color: COLORS.heading, fontSize: 15, fontWeight: '800' as const },
  summary: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' as const },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 4 },
  content: { color: COLORS.muted, fontSize: 13, lineHeight: 19 },
  empty: { padding: 32, alignItems: 'center' as const },
  emptyText: { color: COLORS.muted, fontSize: 14 },
});
