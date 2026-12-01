import { COLORS } from '../theme/colors';

export const WORK_CATEGORIES = [
  { value: 'mecanique', label: 'Mécanique générale' },
  { value: 'carrosserie', label: 'Carrosserie & Peinture' },
  { value: 'pneus', label: 'Pneus & Géométrie' },
  { value: 'vidange', label: 'Vidange & Entretien' },
  { value: 'freinage', label: 'Freinage' },
  { value: 'suspension', label: 'Suspension & Train avant' },
  { value: 'electricite', label: 'Électricité & Diagnostic' },
  { value: 'climatisation', label: 'Climatisation' },
  { value: 'autre', label: 'Autre' },
] as const;

export const EXPENSE_CATEGORIES = [
  { value: 'reparation', label: 'Réparation / Devis' },
  { value: 'carburant', label: 'Carburant' },
  { value: 'assurance', label: 'Assurance' },
  { value: 'visite_technique', label: 'Visite technique' },
  { value: 'vignette', label: 'Vignette / Impôt' },
  { value: 'pieces', label: 'Pièces détachées' },
  { value: 'lavage', label: 'Lavage & Esthétique' },
  { value: 'autre', label: 'Autre' },
] as const;

export function getWorkCategoryLabel(value: string): string {
  return WORK_CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export function getExpenseCategoryLabel(value: string): string {
  return EXPENSE_CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export function getExpiryBadge(dateStr: string | null): {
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
      label: `Expiré (${Math.abs(diffDays)}j)`,
      color: COLORS.red,
      bg: COLORS.redSoft,
    };
  }
  if (diffDays <= 1) {
    return {
      label: diffDays === 0 ? "Expire aujourd'hui" : 'Expire demain',
      color: COLORS.red,
      bg: COLORS.redSoft,
    };
  }
  if (diffDays <= 7) {
    return {
      label: `J-${diffDays}`,
      color: COLORS.orange,
      bg: COLORS.orangeSoft,
    };
  }
  if (diffDays <= 30) {
    return {
      label: `J-${diffDays}`,
      color: COLORS.amber,
      bg: COLORS.amberSoft,
    };
  }
  return {
    label: dateStr,
    color: COLORS.emerald,
    bg: COLORS.emeraldSoft,
  };
}
