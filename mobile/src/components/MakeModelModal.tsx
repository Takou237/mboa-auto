import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowLeft, Check, RefreshCw, X } from 'lucide-react-native';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { Brand, CarModel } from '../types';
import { BrandLogo } from './BrandLogo';

export interface MakeModelSelection {
  brand_id?: string;
  exclude_brand_id?: string;
  car_model_id?: string;
  exclude_car_model_id?: string;
  variant?: string;
}

const MOTO_POPULAR_SLUGS = new Set([
  'bmw',
  'honda',
  'yamaha',
  'kawasaki',
  'suzuki',
  'ktm',
  'ducati',
  'harley-davidson',
]);

const CAMPER_POPULAR_SLUGS = new Set([
  'hymer',
  'hobby',
  'knaus',
  'dethleffs',
  'burstner',
  'lmc',
  'weinsberg',
  'fendt',
  'volkswagen',
  'mercedes-benz',
  'toyota',
]);

const HEAVY_POPULAR_SLUGS = new Set([
  'caterpillar',
  'komatsu',
  'jcb',
  'volvo-ce',
  'liebherr',
  'hitachi',
  'manitou',
  'case',
  'bobcat',
  'doosan',
]);

interface MakeModelModalProps {
  visible: boolean;
  brands: Brand[];
  vehicleType?: string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  initialSelection: MakeModelSelection;
  startOnBrandId?: string;
  onApply: (selection: MakeModelSelection) => void;
  onClose: () => void;
}

interface BrandSection {
  title: string;
  data: Brand[];
}

export function MakeModelModal({
  visible,
  brands,
  vehicleType,
  loading = false,
  error = null,
  onRetry,
  initialSelection,
  startOnBrandId,
  onApply,
  onClose,
}: MakeModelModalProps) {
  const { lang, t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [step, setStep] = useState<'make' | 'model'>('make');
  const [makeQuery, setMakeQuery] = useState('');
  const [modelQuery, setModelQuery] = useState('');
  const [activeBrandId, setActiveBrandId] = useState<string>('');
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>([]);
  const [variant, setVariant] = useState('');
  const [exclude, setExclude] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setMakeQuery('');
    setModelQuery('');

    const targetBrandId =
      startOnBrandId ||
      initialSelection.brand_id ||
      initialSelection.exclude_brand_id ||
      '';

    if (startOnBrandId && brands.some((b) => String(b.id) === String(startOnBrandId))) {
      setStep('model');
      setActiveBrandId(String(startOnBrandId));
    } else {
      setStep('make');
      setActiveBrandId(targetBrandId ? String(targetBrandId) : '');
    }

    const isExcludedBrand = Boolean(
      initialSelection.exclude_brand_id && !initialSelection.brand_id,
    );
    const isExcludedModel = Boolean(initialSelection.exclude_car_model_id);
    setExclude(isExcludedBrand || isExcludedModel);

    const rawModels = isExcludedModel
      ? initialSelection.exclude_car_model_id
      : initialSelection.car_model_id;
    setSelectedModelIds(rawModels ? String(rawModels).split(',').filter(Boolean) : []);
    setVariant(initialSelection.variant ?? '');
  }, [visible, startOnBrandId, initialSelection, brands]);

  const scopedBrands = useMemo(() => {
    if (!vehicleType) return brands;
    return brands.filter((b) =>
      (b.car_models ?? []).some((m) => !m.vehicle_type || m.vehicle_type === vehicleType),
    );
  }, [brands, vehicleType]);

  const activeBrand = useMemo(
    () => scopedBrands.find((b) => String(b.id) === activeBrandId),
    [scopedBrands, activeBrandId],
  );

  const brandSections = useMemo((): BrandSection[] => {
    const q = makeQuery.trim().toLowerCase();
    const sortedAll = [...scopedBrands].sort((a, b) => a.name.localeCompare(b.name));

    if (q) {
      const matched = sortedAll.filter((b) => b.name.toLowerCase().includes(q));
      return matched.length > 0 ? [{ title: '', data: matched }] : [];
    }

    const sections: BrandSection[] = [];
    const popular =
      vehicleType === 'moto'
        ? sortedAll.filter((b) => MOTO_POPULAR_SLUGS.has(b.slug))
        : vehicleType === 'camper'
          ? sortedAll.filter((b) => CAMPER_POPULAR_SLUGS.has(b.slug))
          : vehicleType === 'heavy_machinery'
            ? sortedAll.filter((b) => HEAVY_POPULAR_SLUGS.has(b.slug))
            : sortedAll.filter((b) => b.is_popular);
    if (popular.length > 0) {
      sections.push({
        title: t.search.topMakes,
        data: popular,
      });
    }

    const byLetter = new Map<string, Brand[]>();
    sortedAll.forEach((brand) => {
      const letter = brand.name.charAt(0).toUpperCase() || '#';
      const group = byLetter.get(letter);
      if (group) group.push(brand);
      else byLetter.set(letter, [brand]);
    });

    Array.from(byLetter.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([letter, list]) => {
        sections.push({ title: letter, data: list });
      });

    return sections;
  }, [scopedBrands, vehicleType, makeQuery, t.search.topMakes]);

  const filteredModels = useMemo((): CarModel[] => {
    const rawModels = activeBrand?.car_models ?? [];
    const scopedModels = vehicleType
      ? rawModels.filter((m) => !m.vehicle_type || m.vehicle_type === vehicleType)
      : rawModels;
    const models = [...scopedModels].sort((a, b) => a.name.localeCompare(b.name));
    const q = modelQuery.trim().toLowerCase();
    if (!q) return models;
    return models.filter((m) => m.name.toLowerCase().includes(q));
  }, [activeBrand, vehicleType, modelQuery]);

  const handleSelectBrand = (brand: Brand) => {
    const id = String(brand.id);
    if (id !== activeBrandId) {
      setSelectedModelIds([]);
      setVariant('');
    }
    setActiveBrandId(id);
    setModelQuery('');
    setStep('model');
  };

  const toggleModel = (modelId: string) => {
    setSelectedModelIds((prev) =>
      prev.includes(modelId) ? prev.filter((id) => id !== modelId) : [...prev, modelId],
    );
  };

  const handleClearSelection = () => {
    onApply({});
    onClose();
  };

  const handleConfirm = () => {
    if (!activeBrand) {
      onApply({});
      onClose();
      return;
    }

    const brandId = String(activeBrand.id);
    const trimmedVariant = variant.trim() || undefined;
    const modelCsv = selectedModelIds.length > 0 ? selectedModelIds.join(',') : undefined;

    if (exclude) {
      if (modelCsv) {
        onApply({
          brand_id: brandId,
          exclude_car_model_id: modelCsv,
          variant: trimmedVariant,
        });
      } else {
        onApply({
          exclude_brand_id: brandId,
          variant: trimmedVariant,
        });
      }
    } else {
      onApply({
        brand_id: brandId,
        car_model_id: modelCsv,
        variant: trimmedVariant,
      });
    }
    onClose();
  };

  const searchPlaceholder = lang === 'fr' ? 'Rechercher...' : 'Search...';
  const hasExistingFilter = Boolean(
    initialSelection.brand_id ||
      initialSelection.exclude_brand_id ||
      initialSelection.car_model_id ||
      initialSelection.exclude_car_model_id ||
      initialSelection.variant,
  );

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View style={styles.dialog}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              {step === 'model' && (
                <TouchableOpacity
                  onPress={() => setStep('make')}
                  hitSlop={10}
                  style={styles.backBtn}
                >
                  <ArrowLeft size={20} color={colors.heading} />
                </TouchableOpacity>
              )}
              <Text style={styles.title} numberOfLines={1}>
                {step === 'make' ? t.search.make : activeBrand?.name ?? t.search.make}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.excludeRow}
              activeOpacity={0.8}
              onPress={() => setExclude((prev) => !prev)}
            >
              <Text style={styles.excludeLabel}>{t.search.exclude}</Text>
              <View style={[styles.toggleTrack, exclude && styles.toggleTrackActive]}>
                <View style={[styles.toggleThumb, exclude && styles.toggleThumbActive]} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Search input */}
          <View style={styles.searchBox}>
            <TextInput
              value={step === 'make' ? makeQuery : modelQuery}
              onChangeText={step === 'make' ? setMakeQuery : setModelQuery}
              placeholder={searchPlaceholder}
              placeholderTextColor={colors.muted}
              style={styles.searchInput}
              autoCorrect={false}
            />
            {(step === 'make' ? makeQuery : modelQuery).length > 0 && (
              <TouchableOpacity
                onPress={() => (step === 'make' ? setMakeQuery('') : setModelQuery(''))}
                hitSlop={8}
              >
                <X size={16} color={colors.muted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Body */}
          {step === 'make' ? (
            loading && brands.length === 0 ? (
              <View style={styles.stateBox}>
                <ActivityIndicator color={colors.orange} />
                <Text style={styles.stateText}>{t.common.loading}</Text>
              </View>
            ) : brands.length === 0 ? (
              <View style={styles.stateBox}>
                <Text style={styles.stateText}>{error || t.search.brandsLoadError}</Text>
                {onRetry && (
                  <TouchableOpacity style={styles.retryBtn} onPress={onRetry}>
                    <RefreshCw size={15} color="#fff" />
                    <Text style={styles.retryBtnText}>{t.common.retry}</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <SectionList
                sections={brandSections}
                keyExtractor={(item, idx) => `${item.id}-${idx}`}
                keyboardShouldPersistTaps="handled"
                stickySectionHeadersEnabled={false}
                showsVerticalScrollIndicator
                style={styles.list}
                renderSectionHeader={({ section }) =>
                  section.title ? (
                    <View style={styles.sectionHeader}>
                      <Text style={styles.sectionHeaderText}>{section.title}</Text>
                    </View>
                  ) : null
                }
                renderItem={({ item }) => {
                  const isActive = String(item.id) === activeBrandId;
                  return (
                    <TouchableOpacity
                      style={[styles.brandRow, isActive && styles.rowActive]}
                      activeOpacity={0.75}
                      onPress={() => handleSelectBrand(item)}
                    >
                      <View style={styles.brandLogoSlot}>
                        <BrandLogo slug={item.slug} name={item.name} size={28} />
                      </View>
                      <Text style={styles.rowLabel} numberOfLines={1}>
                        {item.name}
                      </Text>
                      {isActive && <Check size={17} color={colors.purple} />}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.stateBox}>
                    <Text style={styles.stateText}>{t.common.noResults}</Text>
                  </View>
                }
              />
            )
          ) : (
            <FlatList
              data={filteredModels}
              keyExtractor={(item) => String(item.id)}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator
              style={styles.list}
              ListHeaderComponent={
                <View style={styles.modelHeaderBlock}>
                  <TouchableOpacity
                    style={styles.anyRow}
                    activeOpacity={0.75}
                    onPress={() => setSelectedModelIds([])}
                  >
                    <Text style={styles.rowLabel}>{t.search.any}</Text>
                    <View
                      style={[
                        styles.checkbox,
                        selectedModelIds.length === 0 && styles.checkboxChecked,
                      ]}
                    >
                      {selectedModelIds.length === 0 && (
                        <Check size={14} color="#fff" strokeWidth={3} />
                      )}
                    </View>
                  </TouchableOpacity>

                  <View style={styles.variantBox}>
                    <TextInput
                      value={variant}
                      onChangeText={setVariant}
                      placeholder={t.search.variantPlaceholder}
                      placeholderTextColor={colors.muted}
                      style={styles.variantInput}
                      autoCorrect={false}
                    />
                    {variant.length > 0 && (
                      <TouchableOpacity onPress={() => setVariant('')} hitSlop={8}>
                        <X size={15} color={colors.muted} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              }
              renderItem={({ item }) => {
                const id = String(item.id);
                const checked = selectedModelIds.includes(id);
                return (
                  <TouchableOpacity
                    style={styles.modelRow}
                    activeOpacity={0.75}
                    onPress={() => toggleModel(id)}
                  >
                    <Text style={styles.rowLabel} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                      {checked && <Check size={14} color="#fff" strokeWidth={3} />}
                    </View>
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                modelQuery.trim() ? (
                  <View style={styles.stateBox}>
                    <Text style={styles.stateText}>{t.common.noResults}</Text>
                  </View>
                ) : undefined
              }
            />
          )}

          {/* Footer */}
          <View style={styles.footer}>
            <View style={styles.footerLeft}>
              {hasExistingFilter && (
                <TouchableOpacity onPress={handleClearSelection} hitSlop={8}>
                  <Text style={styles.clearText}>{t.search.clearAll}</Text>
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.footerActions}>
              <TouchableOpacity onPress={onClose} style={styles.footerBtn} hitSlop={8}>
                <Text style={styles.footerActionText}>{t.common.cancel}</Text>
              </TouchableOpacity>
              {step === 'model' && (
                <TouchableOpacity onPress={handleConfirm} style={styles.footerBtn} hitSlop={8}>
                  <Text style={styles.footerActionText}>OK</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 18,
    paddingVertical: 28,
  },
  dialog: {
    width: '100%' as const,
    maxWidth: 440,
    maxHeight: '88%' as const,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden' as const,
  },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 12,
    gap: 12,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  backBtn: {
    padding: 2,
  },
  title: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800' as const,
    color: COLORS.heading,
  },
  excludeRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  excludeLabel: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: COLORS.textSecondary,
  },
  toggleTrack: {
    width: 44,
    height: 24,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.muted,
    backgroundColor: COLORS.inputBg,
    justifyContent: 'center' as const,
    paddingHorizontal: 3,
  },
  toggleTrackActive: {
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orangeSoft,
  },
  toggleThumb: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.muted,
  },
  toggleThumbActive: {
    alignSelf: 'flex-end' as const,
    backgroundColor: COLORS.orange,
  },
  searchBox: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginHorizontal: 18,
    marginBottom: 10,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.heading,
    paddingVertical: 0,
  },
  list: {
    flexGrow: 0,
    maxHeight: 460,
    paddingHorizontal: 18,
  },
  sectionHeader: {
    paddingTop: 16,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  sectionHeaderText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: COLORS.textSecondary,
  },
  brandRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingVertical: 13,
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
    gap: 14,
  },
  rowActive: {
    backgroundColor: COLORS.purpleSoft,
    borderRadius: 8,
  },
  brandLogoSlot: {
    width: 36,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600' as const,
    color: COLORS.heading,
  },
  modelHeaderBlock: {
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  anyRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingVertical: 13,
    paddingLeft: 18,
    paddingRight: 4,
    gap: 12,
  },
  variantBox: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginLeft: 18,
    marginBottom: 6,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
    gap: 8,
  },
  variantInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.heading,
    paddingVertical: 0,
  },
  modelRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingVertical: 13,
    paddingLeft: 18,
    paddingRight: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.muted,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  checkboxChecked: {
    borderColor: COLORS.purple,
    backgroundColor: COLORS.purple,
  },
  stateBox: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: 32,
    paddingHorizontal: 18,
    gap: 12,
  },
  stateText: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center' as const,
    lineHeight: 19,
  },
  retryBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  retryBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700' as const,
  },
  footer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  footerLeft: {
    flex: 1,
  },
  clearText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: COLORS.muted,
  },
  footerActions: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 22,
  },
  footerBtn: {
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  footerActionText: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: COLORS.orange,
  },
});
