import type { Lang } from '../types';
import { COLORS, type ThemePalette } from '../theme/colors';

export const WORK_CATEGORIES = [
  { value: 'mecanique', label_fr: 'Mécanique générale', label_en: 'General mechanics' },
  { value: 'carrosserie', label_fr: 'Carrosserie & Peinture', label_en: 'Bodywork & Paint' },
  { value: 'pneus', label_fr: 'Pneus & Géométrie', label_en: 'Tires & Alignment' },
  { value: 'vidange', label_fr: 'Vidange & Entretien', label_en: 'Oil change & Service' },
  { value: 'freinage', label_fr: 'Freinage', label_en: 'Brakes' },
  { value: 'suspension', label_fr: 'Suspension & Train avant', label_en: 'Suspension & Front axle' },
  { value: 'electricite', label_fr: 'Électricité & Diagnostic', label_en: 'Electrical & Diagnostics' },
  { value: 'climatisation', label_fr: 'Climatisation', label_en: 'Air conditioning' },
  { value: 'autre', label_fr: 'Autre', label_en: 'Other' },
] as const;

export const EXPENSE_CATEGORIES = [
  { value: 'reparation', label_fr: 'Réparation / Devis', label_en: 'Repair / Quote' },
  { value: 'carburant', label_fr: 'Carburant', label_en: 'Fuel' },
  { value: 'assurance', label_fr: 'Assurance', label_en: 'Insurance' },
  { value: 'visite_technique', label_fr: 'Visite technique', label_en: 'Technical inspection' },
  { value: 'vignette', label_fr: 'Vignette / Impôt', label_en: 'Road tax' },
  { value: 'pieces', label_fr: 'Pièces détachées', label_en: 'Spare parts' },
  { value: 'lavage', label_fr: 'Lavage & Esthétique', label_en: 'Wash & Detailing' },
  { value: 'autre', label_fr: 'Autre', label_en: 'Other' },
] as const;

export function getWorkCategories(lang: Lang = 'fr') {
  return WORK_CATEGORIES.map((c) => ({
    value: c.value,
    label: lang === 'fr' ? c.label_fr : c.label_en,
  }));
}

export function getExpenseCategories(lang: Lang = 'fr') {
  return EXPENSE_CATEGORIES.map((c) => ({
    value: c.value,
    label: lang === 'fr' ? c.label_fr : c.label_en,
  }));
}

export function getWorkCategoryLabel(value: string, lang: Lang = 'fr'): string {
  const found = WORK_CATEGORIES.find((c) => c.value === value);
  if (!found) return value;
  return lang === 'fr' ? found.label_fr : found.label_en;
}

export function getExpenseCategoryLabel(value: string, lang: Lang = 'fr'): string {
  const found = EXPENSE_CATEGORIES.find((c) => c.value === value);
  if (!found) return value;
  return lang === 'fr' ? found.label_fr : found.label_en;
}

export function getExpiryBadge(
  dateStr: string | null,
  lang: Lang = 'fr',
  colors: ThemePalette = COLORS,
): {
  label: string;
  color: string;
  bg: string;
} | null {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      label:
        lang === 'fr'
          ? `Expiré (${Math.abs(diffDays)}j)`
          : `Expired (${Math.abs(diffDays)}d)`,
      color: colors.red,
      bg: colors.redSoft,
    };
  }
  if (diffDays <= 1) {
    return {
      label:
        diffDays === 0
          ? lang === 'fr'
            ? "Expire aujourd'hui"
            : 'Expires today'
          : lang === 'fr'
            ? 'Expire demain'
            : 'Expires tomorrow',
      color: colors.red,
      bg: colors.redSoft,
    };
  }
  if (diffDays <= 7) {
    return {
      label: lang === 'fr' ? `J-${diffDays}` : `D-${diffDays}`,
      color: colors.orange,
      bg: colors.orangeSoft,
    };
  }
  if (diffDays <= 30) {
    return {
      label: lang === 'fr' ? `J-${diffDays}` : `D-${diffDays}`,
      color: colors.amber,
      bg: colors.amberSoft,
    };
  }
  return {
    label: dateStr.slice(0, 10),
    color: colors.emerald,
    bg: colors.emeraldSoft,
  };
}

export const GARAGE_VEHICLE_TYPES = [
  { value: 'auto', label_fr: 'Auto', label_en: 'Car' },
  { value: 'moto', label_fr: 'Moto', label_en: 'Moto' },
  { value: 'utility', label_fr: 'Utilitaire', label_en: 'Utility' },
  { value: 'heavy_machinery', label_fr: 'Engins lourds', label_en: 'Heavy machinery' },
] as const;

export function getGarageVehicleTypeLabel(value: string, lang: Lang = 'fr'): string {
  const found = GARAGE_VEHICLE_TYPES.find((t) => t.value === value);
  if (!found) return value;
  return lang === 'fr' ? found.label_fr : found.label_en;
}
