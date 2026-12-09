import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Car, Cog, Search, SlidersHorizontal, Wrench, X } from 'lucide-react-native';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';

export type SearchScope = 'auto' | 'parts' | 'garages';

interface ScopedSearchBarProps {
  scope: SearchScope;
  value: string;
  onChangeText: (text: string) => void;
  onSubmit?: () => void;
  onFilterPress?: () => void;
  placeholder?: string;
  showSubmitButton?: boolean;
}

const SCOPE_META: Record<
  SearchScope,
  {
    labelFr: string;
    labelEn: string;
    placeholderFr: string;
    placeholderEn: string;
  }
> = {
  auto: {
    labelFr: 'Auto',
    labelEn: 'Auto',
    placeholderFr: 'Rechercher un véhicule (marque, modèle...)',
    placeholderEn: 'Search a vehicle (make, model...)',
  },
  parts: {
    labelFr: 'Pièces',
    labelEn: 'Parts',
    placeholderFr: 'Rechercher une pièce (nom, réf. OEM...)',
    placeholderEn: 'Search a part (name, OEM ref...)',
  },
  garages: {
    labelFr: 'Garages',
    labelEn: 'Garages',
    placeholderFr: 'Rechercher un garage ou quartier...',
    placeholderEn: 'Search a garage or area...',
  },
};

export function ScopedSearchBar({
  scope,
  value,
  onChangeText,
  onSubmit,
  onFilterPress,
  placeholder,
  showSubmitButton = false,
}: ScopedSearchBarProps) {
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const meta = SCOPE_META[scope];
  const scopeLabel = lang === 'fr' ? meta.labelFr : meta.labelEn;
  const resolvedPlaceholder =
    placeholder ?? (lang === 'fr' ? meta.placeholderFr : meta.placeholderEn);

  const ScopeIcon = scope === 'auto' ? Car : scope === 'parts' ? Cog : Wrench;

  return (
    <View style={styles.row}>
      <View style={styles.inputBox}>
        <View style={styles.scopeBadge}>
          <ScopeIcon size={12} color={colors.orange} />
          <Text style={styles.scopeBadgeText}>{scopeLabel}</Text>
        </View>

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={resolvedPlaceholder}
          placeholderTextColor={colors.muted}
          style={styles.input}
          returnKeyType="search"
          onSubmitEditing={onSubmit}
        />

        {value.length > 0 && (
          <TouchableOpacity
            onPress={() => onChangeText('')}
            style={styles.clearBtn}
            hitSlop={8}
          >
            <X size={15} color={colors.muted} />
          </TouchableOpacity>
        )}

        {onSubmit && !showSubmitButton && (
          <TouchableOpacity onPress={onSubmit} style={styles.inlineSearchBtn} hitSlop={6}>
            <Search size={16} color={colors.orange} />
          </TouchableOpacity>
        )}
      </View>

      {showSubmitButton && onSubmit && (
        <TouchableOpacity style={styles.submitBtn} onPress={onSubmit} activeOpacity={0.85}>
          <Search size={16} color={colors.white} />
        </TouchableOpacity>
      )}

      {onFilterPress && (
        <TouchableOpacity
          style={styles.filterBtn}
          onPress={onFilterPress}
          activeOpacity={0.85}
        >
          <SlidersHorizontal size={17} color={colors.orange} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  inputBox: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 7,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 10,
    height: 46,
  },
  scopeBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    backgroundColor: COLORS.orangeSoft,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  scopeBadgeText: {
    color: COLORS.orange,
    fontSize: 11,
    fontWeight: '800' as const,
  },
  input: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 3,
  },
  inlineSearchBtn: {
    padding: 4,
  },
  submitBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.orange,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  filterBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
});
