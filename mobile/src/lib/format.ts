import type { Lang } from '../types';
import { COLORS, type ThemePalette } from '../theme/colors';

function formatThousands(value: number): string {
  const rounded = Math.round(value || 0);
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatFcfa(amount: number): string {
  return `${formatThousands(amount)} FCFA`;
}

export function getRentPeriodLabel(period?: string | null, lang: Lang = 'fr'): string {
  switch (period) {
    case 'week':
      return lang === 'fr' ? '/ semaine' : '/ week';
    case 'month':
      return lang === 'fr' ? '/ mois' : '/ month';
    default:
      return lang === 'fr' ? '/ jour' : '/ day';
  }
}

export function formatVehiclePrice(
  amount: number,
  listingType?: string | null,
  rentPeriod?: string | null,
  lang: Lang = 'fr',
): string {
  const base = formatFcfa(amount);
  if (listingType === 'rent') {
    return `${base} ${getRentPeriodLabel(rentPeriod, lang)}`;
  }
  return base;
}

export function formatKm(km: number): string {
  return `${formatThousands(km)} km`;
}

export function formatWhatsAppDigits(raw?: string | null): string {
  if (!raw) return '';
  let digits = raw.replace(/\D+/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.length === 9 && (digits.startsWith('6') || digits.startsWith('2'))) {
    digits = `237${digits}`;
  }
  return digits;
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
    autre: { fr: 'Autre carburant', en: 'Other fuel type' },
  };
  return map[fuel]?.[lang] ?? fuel;
}

export function getTransmissionLabel(trans: string, lang: Lang): string {
  if (trans === 'automatique') return lang === 'fr' ? 'Automatique' : 'Automatic';
  if (trans === 'semi_automatique') return lang === 'fr' ? 'Semi-automatique' : 'Semi-automatic';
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

export const MOTO_BODY_TYPES: { value: string; fr: string; en: string }[] = [
  { value: 'chopper_cruiser', fr: 'Chopper / Cruiser', en: 'Chopper/Cruiser' },
  { value: 'combination_sidecar', fr: 'Side-car / Attelage', en: 'Combination/Sidecar' },
  { value: 'dirt_bike', fr: 'Dirt Bike', en: 'Dirt Bike' },
  { value: 'enduro', fr: 'Enduro / Trail', en: 'Enduro/Touring Enduro' },
  { value: 'lightweight_moto', fr: 'Moto légère (125cc)', en: 'Lightweight Motorcycle/Motorbike' },
  { value: 'moped', fr: 'Cyclomoteur / Mobylette', en: 'Motor-assisted Bicycle/Small Moped' },
  { value: 'moto', fr: 'Moto classique', en: 'Motorcycle' },
  { value: 'naked_bike', fr: 'Naked Bike', en: 'Naked Bike' },
  { value: 'other_moto', fr: 'Autre type', en: 'Other vehicle type' },
  { value: 'pocketbike', fr: 'Pocketbike', en: 'Pocketbike' },
  { value: 'quad', fr: 'Quad', en: 'Quad' },
  { value: 'racing', fr: 'Compétition / Racing', en: 'Racing' },
  { value: 'roadster', fr: 'Roadster', en: 'Roadster' },
  { value: 'rally_cross', fr: 'Rallye / Cross', en: 'Rally/Cross' },
  { value: 'scooter', fr: 'Scooter', en: 'Scooter' },
  { value: 'sport_touring', fr: 'Sport-GT', en: 'Sport Touring Motorcycles' },
  { value: 'super_sport', fr: 'Sportive / Supersport', en: 'Sports/Super Sports Bike' },
  { value: 'streetfighter', fr: 'Streetfighter', en: 'Streetfighter' },
  { value: 'super_moto', fr: 'Supermotard', en: 'Super Moto' },
  { value: 'tourer', fr: 'Routière / Tourer', en: 'Tourer' },
  { value: 'trike', fr: 'Trike', en: 'Trike' },
];

export const CAMPER_BODY_TYPES: { value: string; fr: string; en: string }[] = [
  { value: 'alcoves', fr: 'Capucine', en: 'Alcoves' },
  { value: 'integrated', fr: 'Intégral', en: 'Integrated' },
  { value: 'camper_van', fr: 'Fourgon aménagé / Van', en: 'Van' },
  { value: 'mobile_home', fr: 'Camping-car / Mobil-home', en: 'Mobile Home' },
  { value: 'partly_integrated', fr: 'Profilé', en: 'Partly Integrated' },
  { value: 'cabin', fr: 'Cellule / Cabine', en: 'Cabin' },
  { value: 'motorhome_other', fr: 'Camping-car, autre', en: 'Motor Homes, Other' },
  { value: 'motorhome_pickup', fr: 'Camping-car / Pick-up', en: 'Motor Homes/Pickup' },
  { value: 'caravan', fr: 'Caravane', en: 'Caravan' },
  { value: 'minibus', fr: 'Minibus / Transport', en: 'Minibus' },
  { value: 'other_camper', fr: 'Autre type', en: 'Other vehicle type' },
];

export const HEAVY_MACHINERY_BODY_TYPES: { value: string; fr: string; en: string }[] = [
  { value: 'pelle', fr: 'Pelle mécanique / Excavateur', en: 'Excavator' },
  { value: 'bulldozer', fr: 'Bulldozer', en: 'Bulldozer' },
  { value: 'chargeuse', fr: 'Chargeuse sur pneus', en: 'Wheel loader' },
  { value: 'grue', fr: 'Grue mobile / Télescopique', en: 'Mobile crane' },
  { value: 'compacteur', fr: 'Compacteur / Rouleau', en: 'Compactor / Roller' },
  { value: 'niveleuse', fr: 'Niveleuse (Grader)', en: 'Motor grader' },
  { value: 'chariot_elevateur', fr: 'Chariot élévateur', en: 'Forklift' },
  { value: 'trancheuse', fr: 'Trancheuse', en: 'Trencher' },
  { value: 'foreuse', fr: 'Foreuse', en: 'Drilling rig' },
  { value: 'engin_autre', fr: 'Autre engin lourd', en: 'Other heavy machinery' },
];

export function getYearOptions(
  maxYear: number = new Date().getFullYear() + 1,
  minYear: number = 1900,
): number[] {
  const years: number[] = [];
  for (let y = maxYear; y >= minYear; y -= 1) {
    years.push(y);
  }
  return years;
}

export function getBodyTypeLabel(bodyType: string, lang: Lang): string {
  const map: Record<string, { fr: string; en: string }> = {
    suv: { fr: 'SUV / 4x4', en: 'SUV / 4x4' },
    berline: { fr: 'Berline', en: 'Sedan' },
    pickup: { fr: 'Pick-up', en: 'Pick-up' },
    citadine: { fr: 'Citadine', en: 'City car' },
    utilitaire: { fr: 'Utilitaire', en: 'Utility' },
    coupe: { fr: 'Coupé / Sport', en: 'Coupe / Sport' },
    break: { fr: 'Break', en: 'Estate / Wagon' },
    cabriolet: { fr: 'Cabriolet', en: 'Cabriolet / Roadster' },
    monospace: { fr: 'Monospace', en: 'MPV / Minivan' },
    moto_electrique: { fr: 'Moto électrique', en: 'Electric motorbike' },
  };
  if (map[bodyType]) return map[bodyType][lang];
  const motoMatch = MOTO_BODY_TYPES.find((m) => m.value === bodyType);
  if (motoMatch) return motoMatch[lang];
  const camperMatch = CAMPER_BODY_TYPES.find((c) => c.value === bodyType);
  if (camperMatch) return camperMatch[lang];
  const heavyMatch = HEAVY_MACHINERY_BODY_TYPES.find((h) => h.value === bodyType);
  if (heavyMatch) return heavyMatch[lang];
  return bodyType;
}

/**
 * Returns true when a media path or URL points to a supported video file.
 */
export function isVideoUrl(url?: string | null): boolean {
  if (!url) return false;
  return /\.(mp4|mov|webm|m4v|avi|mkv)(\?|#|$)/i.test(url.trim());
}
