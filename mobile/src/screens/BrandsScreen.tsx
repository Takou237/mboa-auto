import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChevronRight, Search } from 'lucide-react-native';
import { BrandLogo } from '../components/BrandLogo';
import { ScreenHeader } from '../components/ScreenHeader';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useMeta } from '../providers/MetaProvider';
import { useTheme } from '../providers/ThemeProvider';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { Brand } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Brands'>;

export function BrandsScreen({ navigation }: Props) {
  const { meta } = useMeta();
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [query, setQuery] = useState('');

  const sortedBrands = useMemo<Brand[]>(() => {
    const list = [...(meta?.brands ?? [])];
    list.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((b) => b.name.toLowerCase().includes(q));
  }, [meta?.brands, query]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={lang === 'fr' ? 'Toutes les marques (A-Z)' : 'All brands (A-Z)'}
        subtitle={`${sortedBrands.length} ${lang === 'fr' ? 'marques disponibles' : 'brands available'}`}
        onBack={() => navigation.goBack()}
      />

      <View style={styles.searchBox}>
        <View style={styles.searchWrap}>
          <Search size={16} color={colors.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={lang === 'fr' ? 'Rechercher une marque...' : 'Search a brand...'}
            placeholderTextColor={colors.muted}
            style={styles.searchInput}
          />
        </View>
      </View>

      <FlatList
        data={sortedBrands}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.78}
            onPress={() =>
              navigation.navigate('BrandOffers', {
                brandId: item.id,
                brandName: item.name,
                brandSlug: item.slug,
                logoUrl: item.logo_url,
              })
            }
          >
            <BrandLogo name={item.name} size={36} />
            <View style={{ flex: 1 }}>
              <Text style={styles.brandName}>{item.name}</Text>
              {typeof item.vehicles_count === 'number' && (
                <Text style={styles.brandCount}>
                  {item.vehicles_count} {lang === 'fr' ? 'véhicules' : 'vehicles'}
                </Text>
              )}
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  searchBox: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  searchWrap: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14 },
  listContent: { padding: 14, gap: 8, paddingBottom: 32 },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  brandName: { color: COLORS.heading, fontSize: 15, fontWeight: '700' as const },
  brandCount: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
});
