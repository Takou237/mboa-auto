import type { Lang } from '../types';
import { COLORS, type ThemePalette } from '../theme/colors';

function formatThousands(value: number): string {
  const rounded = Math.round(value || 0);
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatFcfa(amount: number): string {
  return `${formatThousands(amount)} FCFA`;
}

export function formatKm(km: number): string {
  return `${formatThousands(km)} km`;
}

export function formatDate(dateStr?: string | null, lang: Lang = 'fr'): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateFr(dateStr?: string | null): string {
  return formatDate(dateStr, 'fr');
}

export function getPriceRatingInfo(
  rating: string,
  lang: Lang,
  colors: ThemePalette = COLORS,
) {
  switch (rating) {
    case 'very_good':
      return {
        label: lang === 'fr' ? 'Très bon prix' : 'Great price',
        color: colors.emerald,
        bg: colors.emeraldSoft,
        bars: 5,
      };
    case 'good':
      return {
        label: lang === 'fr' ? 'Bon prix' : 'Good price',
        color: colors.emerald,
        bg: colors.emeraldSoft,
        bars: 4,
      };
    default:
      return {
        label: lang === 'fr' ? 'Prix juste' : 'Fair price',
        color: colors.amber,
        bg: colors.amberSoft,
        bars: 3,
      };
  }
}

export function getFuelLabel(fuel: string, lang: Lang): string {
  const map: Record<string, { fr: string; en: string }> = {
    essence: { fr: 'Essence', en: 'Petrol' },
    diesel: { fr: 'Diesel', en: 'Diesel' },
    hybride: { fr: 'Hybride', en: 'Hybrid' },
    electrique: { fr: 'Électrique', en: 'Electric' },
  };
  return map[fuel]?.[lang] ?? fuel;
}

export function getTransmissionLabel(trans: string, lang: Lang): string {
  if (trans === 'automatique') return lang === 'fr' ? 'Automatique' : 'Automatic';
  return lang === 'fr' ? 'Manuelle' : 'Manual';
}

export function getConditionLabel(cond: string, lang: Lang): string {
  const map: Record<string, { fr: string; en: string }> = {
    occasion_cameroun: { fr: 'Occasion Cameroun', en: 'Used in Cameroon' },
    import_europe: { fr: 'Arrivage Europe', en: 'Europe Import' },
    neuf: { fr: 'Neuf (0 km)', en: 'New (0 km)' },
  };
  return map[cond]?.[lang] ?? cond;
}
