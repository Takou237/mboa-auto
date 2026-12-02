import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChevronDown, RotateCcw, Search } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal, type SelectOption } from '../components/SelectModal';
import { useLanguage } from '../providers/LanguageProvider';
import { useMeta } from '../providers/MetaProvider';
import { useTheme } from '../providers/ThemeProvider';
import type { RootStackParamList } from '../navigation/types';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { VehicleSearchFilters } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'DetailedSearch'>;

type PickerKind =
  | 'vehicle_type'
  | 'brand_id'
  | 'car_model_id'
  | 'fuel_type'
  | 'transmission'
  | 'body_type'
  | 'condition'
  | 'city'
  | 'account_type'
  | null;

export function DetailedSearchScreen({ navigation, route }: Props) {
  const { lang, t } = useLanguage();
  const { meta } = useMeta();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [filters, setFilters] = useState<VehicleSearchFilters>(
    route.params?.initialFilters ?? {},
  );
  const [picker, setPicker] = useState<PickerKind>(null);

  const selectedBrand = useMemo(
    () => meta?.brands?.find((b) => String(b.id) === filters.brand_id),
    [meta, filters.brand_id],
  );

  const availableModels = useMemo(() => selectedBrand?.car_models ?? [], [selectedBrand]);

  const pickerConfig = useMemo((): {
    title: string;
    options: SelectOption[];
    searchable: boolean;
  } => {
    switch (picker) {
      case 'vehicle_type':
        return {
          title: t.home.cars,
          searchable: false,
          options: [
            { value: 'car', label: t.home.cars },
            { value: 'pickup', label: t.home.pickups },
            { value: 'moto', label: t.home.motos },
            { value: 'utility', label: t.home.utilities },
          ],
        };
      case 'brand_id':
        return {
          title: t.home.brand,
          searchable: true,
          options: (meta?.brands ?? []).map((b) => ({
            value: String(b.id),
            label: b.name,
          })),
        };
      case 'car_model_id':
        return {
          title: t.home.model,
          searchable: true,
          options: availableModels.map((m) => ({
            value: String(m.id),
            label: m.name,
          })),
        };
      case 'fuel_type':
        return {
          title: t.search.fuel,
          searchable: false,
          options: (meta?.fuel_types ?? []).map((f) => ({
            value: f.value,
            label: lang === 'fr' ? f.label_fr : f.label_en,
          })),
        };
      case 'transmission':
        return {
          title: t.search.transmission,
          searchable: false,
          options: (meta?.transmissions ?? []).map((tr) => ({
            value: tr.value,
            label: lang === 'fr' ? tr.label_fr : tr.label_en,
          })),
        };
      case 'body_type':
        return {
          title: t.search.bodyType,
          searchable: false,
          options: (meta?.body_types ?? []).map((b) => ({
            value: b.value,
            label: lang === 'fr' ? b.label_fr : b.label_en,
          })),
        };
      case 'condition':
        return {
          title: t.search.condition,
          searchable: false,
          options: (meta?.conditions ?? []).map((c) => ({
            value: c.value,
            label: lang === 'fr' ? c.label_fr : c.label_en,
          })),
        };
      case 'city':
        return {
          title: t.home.city,
          searchable: true,
          options: (meta?.cities ?? []).map((c) => ({
            value: c.name,
            label: c.name,
            subtitle: `${c.count}`,
          })),
        };
      case 'account_type':
        return {
          title: t.search.sellerType,
          searchable: false,
          options: [
            { value: 'particulier', label: t.detail.privateSeller },
            { value: 'concessionnaire', label: t.detail.dealer },
          ],
        };
      default:
        return { title: '', options: [], searchable: false };
    }
  }, [picker, meta, availableModels, lang, t]);

  const updateField = (key: keyof VehicleSearchFilters, value: string) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value || undefined };
      if (key === 'brand_id') {
        next.car_model_id = undefined;
      }
      return next;
    });
  };

  const renderSelectField = (
    label: string,
    displayValue: string | undefined,
    kind: Exclude<PickerKind, null>,
    disabled = false,
  ) => (
    <TouchableOpacity
      style={[styles.selectBox, disabled && { opacity: 0.5 }]}
      disabled={disabled}
      onPress={() => setPicker(kind)}
    >
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.selectValueRow}>
        <Text style={styles.selectValue} numberOfLines={1}>
          {displayValue || t.common.all}
        </Text>
        <ChevronDown size={16} color={colors.muted} />
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScreenHeader
        title={t.search.detailedTitle}
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity onPress={() => setFilters({})} style={styles.resetBtn}>
            <RotateCcw size={16} color={colors.orange} />
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.fieldLabel}>{t.search.keyword}</Text>
          <TextInput
            value={filters.q ?? ''}
            onChangeText={(val) => updateField('q', val)}
            placeholder={t.search.keywordPlaceholder}
            placeholderTextColor={colors.muted}
            style={styles.textInput}
          />
        </View>

        <View style={styles.card}>
          {renderSelectField(
            t.home.brand,
            selectedBrand?.name,
            'brand_id',
          )}
          {renderSelectField(
            t.home.model,
            availableModels.find((m) => String(m.id) === filters.car_model_id)?.name,
            'car_model_id',
            !filters.brand_id,
          )}
          {renderSelectField(t.home.city, filters.city, 'city')}
        </View>

        <View style={styles.card}>
          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>{t.search.priceMin}</Text>
              <TextInput
                value={filters.price_min ?? ''}
                onChangeText={(v) => updateField('price_min', v)}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.muted}
                style={styles.textInput}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>{t.search.priceMax}</Text>
              <TextInput
                value={filters.price_max ?? ''}
                onChangeText={(v) => updateField('price_max', v)}
                keyboardType="numeric"
                placeholder="50 000 000"
                placeholderTextColor={colors.muted}
                style={styles.textInput}
              />
            </View>
          </View>

          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>{t.search.yearMin}</Text>
              <TextInput
                value={filters.year_min ?? ''}
                onChangeText={(v) => updateField('year_min', v)}
                keyboardType="numeric"
                placeholder="2005"
                placeholderTextColor={colors.muted}
                style={styles.textInput}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>{t.search.yearMax}</Text>
              <TextInput
                value={filters.year_max ?? ''}
                onChangeText={(v) => updateField('year_max', v)}
                keyboardType="numeric"
                placeholder="2026"
                placeholderTextColor={colors.muted}
                style={styles.textInput}
              />
            </View>
          </View>

          <Text style={styles.fieldLabel}>{t.search.mileageMax}</Text>
          <TextInput
            value={filters.mileage_max ?? ''}
            onChangeText={(v) => updateField('mileage_max', v)}
            keyboardType="numeric"
            placeholder="200000"
            placeholderTextColor={colors.muted}
            style={styles.textInput}
          />
        </View>

        <View style={styles.card}>
          {renderSelectField(
            t.search.fuel,
            meta?.fuel_types?.find((f) => f.value === filters.fuel_type)?.[
              lang === 'fr' ? 'label_fr' : 'label_en'
            ],
            'fuel_type',
          )}
          {renderSelectField(
            t.search.transmission,
            meta?.transmissions?.find((tr) => tr.value === filters.transmission)?.[
              lang === 'fr' ? 'label_fr' : 'label_en'
            ],
            'transmission',
          )}
          {renderSelectField(
            t.search.bodyType,
            meta?.body_types?.find((b) => b.value === filters.body_type)?.[
              lang === 'fr' ? 'label_fr' : 'label_en'
            ],
            'body_type',
          )}
          {renderSelectField(
            t.search.condition,
            meta?.conditions?.find((c) => c.value === filters.condition)?.[
              lang === 'fr' ? 'label_fr' : 'label_en'
            ],
            'condition',
          )}
          {renderSelectField(
            t.search.sellerType,
            filters.account_type === 'concessionnaire'
              ? t.detail.dealer
              : filters.account_type === 'particulier'
                ? t.detail.privateSeller
                : undefined,
            'account_type',
          )}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.applyBtn}
          onPress={() => navigation.navigate('SearchResults', { filters })}
        >
          <Search size={18} color={colors.white} />
          <Text style={styles.applyText}>{t.search.applyFilters}</Text>
        </TouchableOpacity>
      </View>

      <SelectModal
        visible={picker !== null}
        title={pickerConfig.title}
        options={pickerConfig.options}
        selectedValue={picker ? (filters[picker] as string) ?? '' : ''}
        searchable={pickerConfig.searchable}
        clearLabel={t.common.all}
        onSelect={(val) => {
          if (picker) updateField(picker, val);
        }}
        onClose={() => setPicker(null)}
      />
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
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
  scroll: { padding: 14, gap: 12, paddingBottom: 24 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 10,
  },
  row2: { flexDirection: 'row' as const, gap: 10 },
  fieldLabel: { fontSize: 12, color: COLORS.muted, fontWeight: '600' as const, marginBottom: 4 },
  textInput: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    color: COLORS.text,
    fontSize: 14,
  },
  selectBox: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  selectValueRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  selectValue: { color: COLORS.text, fontSize: 14, fontWeight: '600' as const, flex: 1 },
  bottomBar: {
    padding: 14,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  applyBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 48,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  applyText: { color: COLORS.white, fontSize: 15, fontWeight: '800' as const },
});
