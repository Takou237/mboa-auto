import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, RotateCcw, Search, X } from 'lucide-react-native';
import { CAMPER_BODY_TYPES, MOTO_BODY_TYPES } from '../lib/format';
import { useLanguage } from '../providers/LanguageProvider';
import { useMeta } from '../providers/MetaProvider';
import { useTheme } from '../providers/ThemeProvider';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { VehicleSearchFilters } from '../types';

const BODY_TYPE_OPTIONS = [
  { value: 'suv', fr: 'SUV / 4x4', en: 'SUV / 4x4' },
  { value: 'pickup', fr: 'Pick-up', en: 'Pick-up' },
  { value: 'berline', fr: 'Berline', en: 'Sedan' },
  { value: 'citadine', fr: 'Citadine', en: 'City car' },
  { value: 'coupe', fr: 'Coupé / Sport', en: 'Coupe / Sport' },
  { value: 'utilitaire', fr: 'Utilitaire', en: 'Utility' },
  { value: 'moto', fr: 'Moto', en: 'Motorbike' },
];

const FALLBACK_CONDITIONS = [
  { value: 'occasion_cameroun', label_fr: 'Occasion Cameroun', label_en: 'Used in Cameroon' },
  { value: 'import_europe', label_fr: 'Arrivage / Import Europe', label_en: 'Europe Import' },
  { value: 'neuf', label_fr: 'Neuf (0 km)', label_en: 'New (0 km)' },
];

const COLOR_OPTIONS = [
  { name: 'beige', hex: '#D8C3A5' },
  { name: 'bleu', hex: '#3B82F6' },
  { name: 'brun', hex: '#78350F' },
  { name: 'jaune', hex: '#FACC15' },
  { name: 'or', hex: '#CA8A04' },
  { name: 'vert', hex: '#65A30D' },
  { name: 'gris', hex: '#9CA3AF' },
  { name: 'orange', hex: '#F97316' },
  { name: 'rouge', hex: '#EF4444' },
  { name: 'Noir', hex: '#18181B' },
  { name: 'argent', hex: '#E5E7EB' },
  { name: 'violet', hex: '#7C5DFA' },
  { name: 'blanc', hex: '#FFFFFF' },
];

const MAINTENANCE_OPTIONS = [
  "Carnet d'entretien",
  'Conforme aux normes de sécurité',
  'Garantie',
  'Révision complète',
  'Véhicule non-fumeur',
];

const PARKING_OPTIONS = [
  'Caméra de recul',
  'Arrière',
  'Avant',
  'Caméra 360°',
  'Radar de recul',
];

const EXTRAS_LIST = [
  'ABS',
  'Accès handicapés',
  'Antidémarrage',
  "Assistance au freinage d'urgence",
  'Assistance de démarrage en côte',
  "Assistant d'angle mort",
  'Assistant de vision nocturne',
  'Assistant feux de route',
  'Avertisseur de franchissement de ligne',
  'Capteur de lumière',
  'Capteur de pluie',
  'Contrôle de la pression des pneus',
  'Direction assistée',
  'Éclairage adaptatif',
  'ESP',
  'Fermeture centralisée',
  'Feux de jour LED',
  'Galerie de toit',
  'Hayon électrique',
  'Jantes alliage',
  'Pack sport',
  'Phare antibrouillard',
  'Phares LED',
  'Phares au xénon',
  'Roue de secours',
  'Suspension pneumatique',
  'Système Stop & Start',
  'Toit ouvrant',
  'Toit panoramique',
  'Verrouillage centralisé sans clé',
  'Vitres teintées',
];

const INTERIOR_MATERIALS = [
  'Alcantara',
  'Tissu',
  'Imitation cuir',
  'Cuir partiel',
  'Tout cuir',
  'Velours',
  'Autres',
];

const AIR_CONDITIONING_OPTIONS = [
  'Climatisation automatique',
  'Climatisation',
];

const INTERIOR_FEATURES = [
  'Accoudoir',
  'Affichage tête haute',
  'Android Auto',
  'Apple CarPlay',
  'Bluetooth',
  'Chargement par induction pour smartphones',
  'Cockpit numérique',
  'Commande vocale',
  "Éclairage d'ambiance",
  'Écran tactile',
  'GPS',
  'Isofix',
  'Kit mains libres',
  'Ordinateur de bord',
  'Port USB',
  'Réglage électrique des sièges',
  'Rétroviseur extérieur électrique',
  'Rétroviseurs extérieurs rabattables électriquement',
  'Sièges chauffants',
  'Sièges sport',
  "Système d'alarme",
  'Système de sonorisation',
  'Vitres électriques',
  'Volant en cuir',
  'Volant multifonction',
];

interface MoreFiltersModalProps {
  visible: boolean;
  filters: VehicleSearchFilters;
  totalCount: number | null;
  onUpdateField: (key: keyof VehicleSearchFilters, value: string) => void;
  onResetExtra: () => void;
  onClose: () => void;
  onShowOffers: () => void;
}

export function MoreFiltersModal({
  visible,
  filters,
  totalCount,
  onUpdateField,
  onResetExtra,
  onClose,
  onShowOffers,
}: MoreFiltersModalProps) {
  const { lang, t } = useLanguage();
  const { meta } = useMeta();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [showAllExtras, setShowAllExtras] = useState(false);
  const [showAllInterior, setShowAllInterior] = useState(false);

  const isMoto = filters.vehicle_type === 'moto';
  const isCamper = filters.vehicle_type === 'camper';
  const bodyTypeOptions = isMoto
    ? MOTO_BODY_TYPES
    : isCamper
      ? CAMPER_BODY_TYPES
      : BODY_TYPE_OPTIONS;
  const conditionsList = meta?.conditions?.length ? meta.conditions : FALLBACK_CONDITIONS;
  const visibleExtras = showAllExtras ? EXTRAS_LIST : EXTRAS_LIST.slice(0, 10);
  const visibleInterior = showAllInterior
    ? INTERIOR_FEATURES
    : INTERIOR_FEATURES.slice(0, 10);

  const offerCtaLabel =
    totalCount !== null
      ? t.search.showOffersCount.replace(
          '{count}',
          new Intl.NumberFormat('fr-FR').format(totalCount),
        )
      : t.search.showOffers;

  const selectedFeatures = (filters.feature ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const selectedBodyTypes = (filters.body_type ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const toggleCommaFilter = (
    key: 'feature' | 'body_type',
    current: string[],
    item: string,
  ) => {
    const exists = current.includes(item);
    const next = exists ? current.filter((v) => v !== item) : [...current, item];
    onUpdateField(key, next.join(','));
  };

  const renderFeatureChips = (items: string[]) => (
    <View style={styles.chipWrap}>
      {items.map((item) => {
        const active = selectedFeatures.includes(item);
        return (
          <TouchableOpacity
            key={item}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => toggleCommaFilter('feature', selectedFeatures, item)}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{item}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.iconBtn} hitSlop={8}>
            <X size={20} color={colors.heading} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t.search.moreFilters}</Text>
          <TouchableOpacity onPress={onResetExtra} style={styles.iconBtn} hitSlop={8}>
            <RotateCcw size={18} color={colors.orange} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Body Type (Carrosserie / Moto type) */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>
              {isMoto || isCamper ? t.search.vehicleType : t.search.bodyType}
            </Text>
            <View style={styles.chipWrap}>
              {bodyTypeOptions.map((bt) => {
                const active = selectedBodyTypes.includes(bt.value);
                return (
                  <TouchableOpacity
                    key={bt.value}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => toggleCommaFilter('body_type', selectedBodyTypes, bt.value)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {lang === 'fr' ? bt.fr : bt.en}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Vehicle Origin / Condition */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>{t.search.condition}</Text>
            <View style={styles.chipWrap}>
              {conditionsList.map((c) => {
                const active = filters.condition === c.value;
                return (
                  <TouchableOpacity
                    key={c.value}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => onUpdateField('condition', active ? '' : c.value)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {lang === 'fr' ? c.label_fr : c.label_en}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Exterior Colour */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>{t.search.exteriorColor}</Text>
            <View style={styles.colorGrid}>
              {COLOR_OPTIONS.map((c) => {
                const active = (filters.color ?? '').toLowerCase() === c.name.toLowerCase();
                return (
                  <TouchableOpacity
                    key={c.name}
                    style={[styles.colorChip, active && styles.chipActive]}
                    onPress={() => onUpdateField('color', active ? '' : c.name)}
                  >
                    <View
                      style={[
                        styles.colorSwatch,
                        { backgroundColor: c.hex, borderColor: colors.border },
                      ]}
                    />
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                      numberOfLines={1}
                    >
                      {c.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                style={[
                  styles.colorChip,
                  filters.color === 'Métallisé' && styles.chipActive,
                ]}
                onPress={() =>
                  onUpdateField(
                    'color',
                    filters.color === 'Métallisé' ? '' : 'Métallisé',
                  )
                }
              >
                <View
                  style={[
                    styles.colorSwatch,
                    styles.metallicSwatch,
                    { borderColor: colors.border },
                  ]}
                />
                <Text
                  style={[
                    styles.chipText,
                    filters.color === 'Métallisé' && styles.chipTextActive,
                  ]}
                >
                  {t.search.metallic}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Maintenance & Parking Sensors */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>{t.search.maintenance}</Text>
            {renderFeatureChips(MAINTENANCE_OPTIONS)}

            {!isMoto && (
              <>
                <View style={styles.divider} />
                <Text style={styles.sectionTitle}>{t.search.parkingSensors}</Text>
                {renderFeatureChips(PARKING_OPTIONS)}
              </>
            )}
          </View>

          {!isMoto && (
            <>
              {/* Exterior Extras */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>{t.search.extras}</Text>
                {renderFeatureChips(visibleExtras)}
                <TouchableOpacity
                  onPress={() => setShowAllExtras((prev) => !prev)}
                  style={styles.showAllBtn}
                >
                  <Text style={styles.showAllText}>
                    {showAllExtras ? t.search.showLess : `${t.search.showAll} (${EXTRAS_LIST.length})`}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Interior: Material, A/C, Interior Features */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>{t.search.interiorMaterial}</Text>
                {renderFeatureChips(INTERIOR_MATERIALS)}

                <View style={styles.divider} />
                <Text style={styles.sectionTitle}>{t.search.airConditioning}</Text>
                {renderFeatureChips(AIR_CONDITIONING_OPTIONS)}

                <View style={styles.divider} />
                <Text style={styles.sectionTitle}>{t.search.interiorFeatures}</Text>
                {renderFeatureChips(visibleInterior)}
                <TouchableOpacity
                  onPress={() => setShowAllInterior((prev) => !prev)}
                  style={styles.showAllBtn}
                >
                  <Text style={styles.showAllText}>
                    {showAllInterior
                      ? t.search.showLess
                      : `${t.search.showAll} (${INTERIOR_FEATURES.length})`}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {/* Offer Details */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>{t.search.offerDetails}</Text>

            <TouchableOpacity
              style={styles.checkRow}
              onPress={() =>
                onUpdateField('verified', filters.verified === '1' ? '' : '1')
              }
            >
              <View
                style={[
                  styles.checkbox,
                  filters.verified === '1' && styles.checkboxChecked,
                ]}
              >
                {filters.verified === '1' && <Check size={14} color={colors.white} />}
              </View>
              <Text style={styles.checkLabel}>{t.search.verifiedSellersOnly}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.checkRow}
              onPress={() =>
                onUpdateField('featured', filters.featured === '1' ? '' : '1')
              }
            >
              <View
                style={[
                  styles.checkbox,
                  filters.featured === '1' && styles.checkboxChecked,
                ]}
              >
                {filters.featured === '1' && <Check size={14} color={colors.white} />}
              </View>
              <View style={styles.dealBadge}>
                <View style={styles.dealDot} />
                <Text style={styles.dealBadgeText}>{t.home.topDealsBadge}</Text>
              </View>
              <Text style={styles.checkLabel}>{t.search.topDealsOnly}</Text>
            </TouchableOpacity>

            <View style={styles.divider} />
            <Text style={styles.fieldLabel}>{t.search.searchInDescription}</Text>
            <TextInput
              value={filters.q ?? ''}
              onChangeText={(v) => onUpdateField('q', v)}
              placeholder={t.search.keywordPlaceholder}
              placeholderTextColor={colors.muted}
              style={styles.textInput}
            />
          </View>
        </ScrollView>

        {/* Bottom CTA Bar */}
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={styles.showOffersBtn}
            onPress={() => {
              onClose();
              onShowOffers();
            }}
          >
            <Search size={17} color={colors.white} />
            <Text style={styles.showOffersText}>{offerCtaLabel}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const createStyles = (colors: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800' as const,
    color: colors.heading,
  },
  scroll: {
    padding: 14,
    gap: 12,
    paddingBottom: 24,
  },
  sectionCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800' as const,
    color: colors.heading,
  },
  chipWrap: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    borderColor: colors.purple,
    backgroundColor: colors.purpleSoft,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.heading,
    fontWeight: '700' as const,
  },
  colorGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  colorChip: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  colorSwatch: {
    width: 15,
    height: 15,
    borderRadius: 4,
    borderWidth: 1,
  },
  metallicSwatch: {
    backgroundColor: '#9CA3AF',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  showAllBtn: {
    alignSelf: 'flex-start' as const,
    paddingVertical: 4,
  },
  showAllText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: colors.orange,
  },
  checkRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    paddingVertical: 4,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  checkboxChecked: {
    backgroundColor: colors.purple,
    borderColor: colors.purple,
  },
  checkLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.text,
  },
  dealBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    backgroundColor: '#FB8C6F',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  dealDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#121316',
  },
  dealBadgeText: {
    color: '#121316',
    fontSize: 11,
    fontWeight: '900' as const,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: colors.muted,
  },
  textInput: {
    height: 42,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    color: colors.text,
    fontSize: 14,
  },
  bottomBar: {
    padding: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  showOffersBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.orange,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  showOffersText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800' as const,
  },
});
