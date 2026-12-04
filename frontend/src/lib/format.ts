import type { Lang } from '../types';

export function formatFcfa(amount: number): string {
  return `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`;
}

export function formatListingPrice(
  amount: number,
  listingType?: 'sale' | 'rent',
  rentPeriod?: 'day' | 'week' | 'month' | null,
  lang: Lang = 'fr'
): string {
  const base = formatFcfa(amount);
  if (listingType !== 'rent') return base;
  const suffixMap: Record<'day' | 'week' | 'month', { fr: string; en: string }> = {
    day: { fr: '/ jour', en: '/ day' },
    week: { fr: '/ sem.', en: '/ wk' },
    month: { fr: '/ mois', en: '/ mo' },
  };
  const suffix = suffixMap[rentPeriod || 'day']?.[lang] ?? '/ jour';
  return `${base} ${suffix}`;
}

export function getListingTypeLabel(listingType?: 'sale' | 'rent', lang: Lang = 'fr'): string {
  if (listingType === 'rent') return lang === 'fr' ? 'À louer' : 'For rent';
  return lang === 'fr' ? 'À vendre' : 'For sale';
}

export function formatKm(km: number): string {
  return `${new Intl.NumberFormat('fr-FR').format(km)} km`;
}

export function getPriceRatingInfo(rating: string, lang: Lang) {
  switch (rating) {
    case 'very_good':
      return {
        label: lang === 'fr' ? 'Très bon prix' : 'Great price',
        bg: 'bg-emerald-600 text-white',
        bars: 3,
      };
    case 'good':
      return {
        label: lang === 'fr' ? 'Bon prix' : 'Good price',
        bg: 'bg-emerald-100 text-emerald-800',
        bars: 2,
      };
    default:
      return {
        label: lang === 'fr' ? 'Prix correct' : 'Fair price',
        bg: 'bg-amber-100 text-amber-800',
        bars: 1,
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
