import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenHeader } from '../components/ScreenHeader';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { userSpaceService } from '../services/userSpaceService';
import { COLORS } from '../theme/colors';
import type { AdviceArticle } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Advice'>;

export function AdviceScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const [articles, setArticles] = useState<AdviceArticle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    userSpaceService
      .getAdvice()
      .then((res) => setArticles(res.articles ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.userSpace.advice} onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={articles}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 12 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.cat}>{item.category.toUpperCase()}</Text>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.summary}>{item.summary}</Text>
              <Text style={styles.content}>{item.content}</Text>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
  },
  cat: { color: COLORS.orange, fontSize: 11, fontWeight: '800' },
  title: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  summary: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  content: { color: COLORS.muted, fontSize: 13, lineHeight: 19 },
});
