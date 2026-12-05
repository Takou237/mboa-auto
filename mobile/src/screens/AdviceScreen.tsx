import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
import {
  ArrowRight,
  PlayCircle,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react-native';
import { SafeImage } from '../components/SafeImage';
import { ScreenHeader } from '../components/ScreenHeader';
import { resolveMediaUrl } from '../lib/config';
import { formatFcfa, isVideoUrl } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { AdviceArticle, Vehicle, VehicleSearchFilters } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Advice'>;

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: 'ai' | 'local';
  recommendedCategory?: string | null;
  recommendedOptions?: string[];
  searchFilters?: VehicleSearchFilters;
  vehicles?: Vehicle[];
  followUpPrompts?: string[];
}

function getCategoryBadgeLabel(cat: string | null | undefined, lang: 'fr' | 'en'): string | null {
  switch (cat) {
    case 'car':
      return lang === 'fr' ? 'Voiture' : 'Car';
    case 'pickup':
      return 'Pick-up';
    case 'moto':
      return lang === 'fr' ? 'Moto / Scooter' : 'Moto / Scooter';
    case 'utility':
      return lang === 'fr' ? 'Utilitaire' : 'Utility';
    case 'camper':
      return lang === 'fr' ? 'Camping-car' : 'Camper';
    case 'heavy_machinery':
      return lang === 'fr' ? 'Engin lourd' : 'Heavy machinery';
    default:
      return null;
  }
}

function renderFormattedText(text: string, baseStyle: object, boldStyle: object) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <Text style={baseStyle}>
      {parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <Text key={idx} style={boldStyle}>
              {part.slice(2, -2)}
            </Text>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </Text>
  );
}

export function AdviceScreen({ navigation }: Props) {
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [mode, setMode] = useState<'ai' | 'articles'>('ai');
  const [articles, setArticles] = useState<AdviceArticle[]>([]);
  const [articlesLoading, setArticlesLoading] = useState(false);
  const [articleCat, setArticleCat] = useState<string>('');

  const loadArticles = useCallback(async (cat = '') => {
    setArticlesLoading(true);
    try {
      const res = await userSpaceService.getAdvice(cat || undefined);
      setArticles(res.articles ?? []);
    } catch {
      setArticles([]);
    } finally {
      setArticlesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mode === 'articles') {
      loadArticles(articleCat);
    }
  }, [mode, articleCat, loadArticles]);

  const listRef = useRef<FlatList<ChatMessage> | null>(null);

  const initialGreeting: ChatMessage = {
    id: 'welcome',
    role: 'assistant',
    content:
      lang === 'fr'
        ? 'Bonjour ! Je suis **Mboa Guide**, votre conseiller d’achat auto/moto au Cameroun.\n\nDécrivez-moi votre besoin (budget en FCFA, ville, état des routes, famille ou activité) et je vous recommanderai le type de véhicule idéal (**Voiture, Moto, Utilitaire ou Camping-car**), les options à privilégier et des annonces disponibles.'
        : 'Hello! I am **Mboa Guide**, your vehicle buying advisor in Cameroon.\n\nTell me your budget in FCFA, city, road conditions, or family/work needs and I will recommend the best category (**Car, Motorcycle, Utility, or Camper**), key options, and matching listings.',
    followUpPrompts:
      lang === 'fr'
        ? [
            'Budget 4M FCFA pour rouler à Douala',
            'Je cherche un véhicule pour la piste',
            'Une moto économique pour la ville',
            'Un camping-car pour voyager',
          ]
        : [
            '4M FCFA budget for Douala city driving',
            'Need a vehicle for rough roads',
            'Economical motorcycle for commuting',
            'Camper van for road trips',
          ],
  };

  const [messages, setMessages] = useState<ChatMessage[]>([initialGreeting]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const handleReset = () => {
    setMessages([initialGreeting]);
    setInput('');
  };

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textOverride) setInput('');
    setSending(true);

    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);

    try {
      const history = nextMessages
        .filter((m) => m.id !== 'welcome')
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await userSpaceService.askAdvisor({
        message: trimmed,
        lang,
        history,
      });

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        mode: res.mode,
        recommendedCategory: res.recommended_category,
        recommendedOptions: res.recommended_options,
        searchFilters: res.search_filters,
        vehicles: res.vehicles,
        followUpPrompts: res.follow_up_prompts,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (err) {
      const errMsg: ChatMessage = {
        id: `e_${Date.now()}`,
        role: 'assistant',
        content:
          err instanceof Error
            ? err.message
            : lang === 'fr'
              ? 'Impossible de joindre Mboa Guide pour le moment.'
              : 'Unable to reach Mboa Guide right now.',
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScreenHeader
        title="Mboa Guide & Conseils"
        subtitle={
          lang === 'fr'
            ? 'Voiture • Moto • Utilitaire • Engins lourds'
            : 'Car • Moto • Utility • Heavy machinery'
        }
        onBack={() => navigation.goBack()}
        rightElement={
          mode === 'ai' ? (
            <TouchableOpacity onPress={handleReset} style={styles.resetBtn} hitSlop={8}>
              <RotateCcw size={18} color={colors.text} />
            </TouchableOpacity>
          ) : undefined
        }
      />

      <View style={styles.modeTabs}>
        <TouchableOpacity
          style={[styles.modeTab, mode === 'ai' && styles.modeTabActive]}
          onPress={() => setMode('ai')}
        >
          <Text style={[styles.modeTabText, mode === 'ai' && styles.modeTabTextActive]}>
            {lang === 'fr' ? 'Conseiller IA' : 'AI Advisor'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeTab, mode === 'articles' && styles.modeTabActive]}
          onPress={() => setMode('articles')}
        >
          <Text style={[styles.modeTabText, mode === 'articles' && styles.modeTabTextActive]}>
            {lang === 'fr' ? 'Articles & Code' : 'Articles & Rules'}
          </Text>
        </TouchableOpacity>
      </View>

      {mode === 'articles' ? (
        <View style={styles.flex}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.articleCatsRow}
          >
            {(
              [
                { key: '', label: lang === 'fr' ? 'Tous' : 'All' },
                { key: 'code_route', label: lang === 'fr' ? 'Code de la route' : 'Traffic rules' },
                { key: 'entretien', label: lang === 'fr' ? 'Entretien' : 'Maintenance' },
                { key: 'securite', label: lang === 'fr' ? 'Sécurité' : 'Safety' },
              ]
            ).map((cat) => {
              const active = articleCat === cat.key;
              return (
                <TouchableOpacity
                  key={cat.key || 'all'}
                  style={[styles.articleCatPill, active && styles.articleCatPillActive]}
                  onPress={() => setArticleCat(cat.key)}
                >
                  <Text style={[styles.articleCatText, active && styles.articleCatTextActive]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          {articlesLoading ? (
            <ActivityIndicator color={colors.orange} size="large" style={{ marginTop: 32 }} />
          ) : (
            <FlatList
              data={articles}
              keyExtractor={(it) => String(it.id)}
              contentContainerStyle={styles.articlesList}
              renderItem={({ item: art }) => (
                <View style={styles.articleCard}>
                  <Text style={styles.articleCatBadge}>{art.category.replace('_', ' ')}</Text>
                  <Text style={styles.articleTitle}>{art.title}</Text>
                  {!!art.summary && <Text style={styles.articleSummary}>{art.summary}</Text>}
                  <Text style={styles.articleBody}>{art.content}</Text>
                </View>
              )}
            />
          )}
        </View>
      ) : (
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.chatContent}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            if (item.role === 'user') {
              return (
                <View style={styles.userBubbleWrap}>
                  <View style={styles.userBubble}>
                    <Text style={styles.userText}>{item.content}</Text>
                  </View>
                </View>
              );
            }

            const catLabel = getCategoryBadgeLabel(item.recommendedCategory, lang);

            return (
              <View style={styles.assistantWrap}>
                <View style={styles.assistantCard}>
                  <View style={styles.assistantHeader}>
                    <View style={styles.aiBadge}>
                      <Sparkles size={13} color={colors.purple} />
                      <Text style={styles.aiBadgeText}>Mboa Guide</Text>
                    </View>
                    {catLabel && (
                      <View style={styles.catBadge}>
                        <Text style={styles.catBadgeText}>{catLabel}</Text>
                      </View>
                    )}
                  </View>

                  {renderFormattedText(item.content, styles.assistantText, styles.assistantBold)}

                  {!!item.recommendedOptions?.length && (
                    <View style={styles.optionsWrap}>
                      {item.recommendedOptions.map((opt, idx) => (
                        <View key={idx} style={styles.optionChip}>
                          <Text style={styles.optionChipText}>{opt}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {!!item.vehicles?.length && (
                    <View style={styles.vehiclesSection}>
                      <Text style={styles.vehiclesHeading}>
                        {lang === 'fr' ? 'Annonces adaptées sur MboaAuto' : 'Matching MboaAuto listings'}
                      </Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.vehiclesRow}
                      >
                        {item.vehicles.map((v) => {
                          const cover =
                            v.images?.find((img) => !isVideoUrl(img.path)) ?? v.images?.[0];
                          const isVid = isVideoUrl(cover?.path);
                          return (
                            <TouchableOpacity
                              key={v.id}
                              activeOpacity={0.86}
                              style={styles.vehicleMiniCard}
                              onPress={() => navigation.navigate('VehicleDetail', { vehicleId: v.id })}
                            >
                              {isVid ? (
                                <View style={styles.vehicleMiniVideo}>
                                  <PlayCircle size={24} color={colors.orange} />
                                </View>
                              ) : (
                                <SafeImage
                                  uri={resolveMediaUrl(cover?.path)}
                                  style={styles.vehicleMiniImg}
                                  resizeMode="cover"
                                />
                              )}
                              <View style={styles.vehicleMiniBody}>
                                <Text style={styles.vehicleMiniTitle} numberOfLines={1}>
                                  {v.title}
                                </Text>
                                <Text style={styles.vehicleMiniPrice}>
                                  {formatFcfa(v.price_fcfa)}
                                </Text>
                                <Text style={styles.vehicleMiniMeta} numberOfLines={1}>
                                  {v.city} • {v.year}
                                </Text>
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>

                      {item.searchFilters && Object.keys(item.searchFilters).length > 0 && (
                        <TouchableOpacity
                          style={styles.seeAllBtn}
                          onPress={() =>
                            navigation.navigate('SearchResults', {
                              filters: item.searchFilters!,
                              title: catLabel || 'Mboa Guide',
                            })
                          }
                        >
                          <Text style={styles.seeAllText}>
                            {lang === 'fr'
                              ? 'Voir toutes les annonces correspondantes'
                              : 'See all matching listings'}
                          </Text>
                          <ArrowRight size={15} color={colors.orange} />
                        </TouchableOpacity>
                      )}
                    </View>
                  )}

                  {!!item.followUpPrompts?.length && (
                    <View style={styles.promptsWrap}>
                      {item.followUpPrompts.map((prompt, idx) => (
                        <TouchableOpacity
                          key={idx}
                          style={styles.promptChip}
                          onPress={() => sendMessage(prompt)}
                          disabled={sending}
                        >
                          <Text style={styles.promptText}>{prompt}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              </View>
            );
          }}
          ListFooterComponent={
            sending ? (
              <View style={styles.typingRow}>
                <ActivityIndicator size="small" color={colors.purple} />
                <Text style={styles.typingText}>
                  {lang === 'fr' ? 'Mboa Guide analyse votre besoin...' : 'Mboa Guide is thinking...'}
                </Text>
              </View>
            ) : undefined
          }
        />

        <View style={styles.inputBar}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={
              lang === 'fr'
                ? 'Décrivez votre besoin (budget, ville, usage...)'
                : 'Describe what you need (budget, city, usage...)'
            }
            placeholderTextColor={colors.muted}
            style={styles.input}
            multiline
            maxLength={1000}
            returnKeyType="send"
            onSubmitEditing={() => sendMessage()}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || sending) && styles.sendBtnDisabled]}
            onPress={() => sendMessage()}
            disabled={!input.trim() || sending}
          >
            <Send size={18} color={colors.white} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  flex: { flex: 1 },
  modeTabs: {
    flexDirection: 'row' as const,
    marginHorizontal: 14,
    marginTop: 8,
    marginBottom: 4,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modeTab: { flex: 1, paddingVertical: 8, alignItems: 'center' as const, borderRadius: 9 },
  modeTabActive: { backgroundColor: COLORS.orange },
  modeTabText: { color: COLORS.muted, fontSize: 13, fontWeight: '600' as const },
  modeTabTextActive: { color: COLORS.white, fontWeight: '700' as const },
  articleCatsRow: { paddingHorizontal: 14, paddingVertical: 8, gap: 8 },
  articleCatPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  articleCatPillActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  articleCatText: { color: COLORS.muted, fontSize: 12, fontWeight: '600' as const },
  articleCatTextActive: { color: COLORS.white, fontWeight: '700' as const },
  articlesList: { padding: 14, gap: 12, paddingBottom: 32 },
  articleCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
  },
  articleCatBadge: {
    alignSelf: 'flex-start' as const,
    fontSize: 10,
    fontWeight: '700' as const,
    textTransform: 'uppercase' as const,
    color: COLORS.orange,
    backgroundColor: COLORS.orangeSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden' as const,
  },
  articleTitle: { color: COLORS.heading, fontSize: 15, fontWeight: '800' as const },
  articleSummary: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' as const },
  articleBody: { color: COLORS.text, fontSize: 13, lineHeight: 20 },
  resetBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  chatContent: {
    padding: 14,
    gap: 14,
    paddingBottom: 20,
  },
  userBubbleWrap: {
    alignItems: 'flex-end' as const,
  },
  userBubble: {
    maxWidth: '84%' as const,
    backgroundColor: COLORS.orange,
    borderRadius: 16,
    borderBottomRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userText: {
    color: COLORS.white,
    fontSize: 14,
    lineHeight: 20,
  },
  assistantWrap: {
    alignItems: 'flex-start' as const,
  },
  assistantCard: {
    width: '100%' as const,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  assistantHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 8,
  },
  aiBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    backgroundColor: COLORS.purpleSoft,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  aiBadgeText: {
    color: COLORS.purple,
    fontSize: 11,
    fontWeight: '700' as const,
  },
  catBadge: {
    backgroundColor: COLORS.orangeSoft,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  catBadgeText: {
    color: COLORS.orange,
    fontSize: 11,
    fontWeight: '700' as const,
  },
  assistantText: {
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 21,
  },
  assistantBold: {
    color: COLORS.heading,
    fontWeight: '700' as const,
  },
  optionsWrap: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 6,
  },
  optionChip: {
    backgroundColor: COLORS.emeraldSoft,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  optionChipText: {
    color: COLORS.emerald,
    fontSize: 11,
    fontWeight: '700' as const,
  },
  vehiclesSection: {
    gap: 8,
    marginTop: 2,
  },
  vehiclesHeading: {
    color: COLORS.heading,
    fontSize: 13,
    fontWeight: '700' as const,
  },
  vehiclesRow: {
    gap: 10,
  },
  vehicleMiniCard: {
    width: 168,
    backgroundColor: COLORS.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden' as const,
  },
  vehicleMiniImg: {
    width: '100%' as const,
    height: 94,
  },
  vehicleMiniVideo: {
    width: '100%' as const,
    height: 94,
    backgroundColor: '#14161D',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  vehicleMiniBody: {
    padding: 8,
    gap: 2,
  },
  vehicleMiniTitle: {
    color: COLORS.heading,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  vehicleMiniPrice: {
    color: COLORS.orange,
    fontSize: 12,
    fontWeight: '800' as const,
  },
  vehicleMiniMeta: {
    color: COLORS.muted,
    fontSize: 11,
  },
  seeAllBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    backgroundColor: COLORS.orangeSoft,
    borderRadius: 10,
    paddingVertical: 9,
  },
  seeAllText: {
    color: COLORS.orange,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  promptsWrap: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 6,
    marginTop: 2,
  },
  promptChip: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  promptText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600' as const,
  },
  typingRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  typingText: {
    color: COLORS.muted,
    fontSize: 12,
  },
  inputBar: {
    flexDirection: 'row' as const,
    alignItems: 'flex-end' as const,
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    backgroundColor: COLORS.inputBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: COLORS.text,
    fontSize: 14,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.orange,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
});
