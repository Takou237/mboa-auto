import type { TranslationDict } from '../i18n/translations';
import type { Lang, MetaFilters, VehicleSearchFilters } from '../types';
import {
  formatFcfa,
  formatKm,
  getBodyTypeLabel,
  getConditionLabel,
  getFuelLabel,
  getTransmissionLabel,
} from './format';

export interface ActiveFilterChip {
  key: keyof VehicleSearchFilters;
  label: string;
}

/**
 * Counts active search filters, excluding the sort order.
 */
export function countActiveFilters(filters: VehicleSearchFilters): number {
  return Object.entries(filters).filter(
    ([k, v]) => k !== 'sort' && v !== undefined && v !== null && String(v).trim() !== '',
  ).length;
}

/**
 * Removes a single filter key (clearing dependent model when brand is removed).
 */
export function removeFilterKey(
  filters: VehicleSearchFilters,
  key: keyof VehicleSearchFilters,
): VehicleSearchFilters {
  const next = { ...filters };
  delete next[key];
  if (key === 'brand_id') {
    delete next.car_model_id;
    delete next.exclude_car_model_id;
    delete next.variant;
  }
  return next;
}

/**
 * Builds localized display chips for all active search filters.
 */
export function buildActiveFilterChips(
  filters: VehicleSearchFilters,
  meta: MetaFilters | null,
  lang: Lang,
  t: TranslationDict,
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  if (filters.q) {
    chips.push({ key: 'q', label: `"${filters.q}"` });
  }
  if (filters.listing_type) {
    chips.push({
      key: 'listing_type',
      label:
        filters.listing_type === 'rent'
          ? lang === 'fr'
            ? 'À louer'
            : 'For rent'
          : lang === 'fr'
            ? 'À vendre'
            : 'For sale',
    });
  }
  if (filters.vehicle_type) {
    const typeMap: Record<string, string> = {
      car: t.home.cars,
      pickup: t.home.pickups,
      moto: t.home.motos,
      utility: t.home.utilities,
      camper: t.home.campers,
      heavy_machinery: lang === 'fr' ? 'Engins lourds' : 'Heavy machinery',
    };
    chips.push({
      key: 'vehicle_type',
      label: typeMap[filters.vehicle_type] ?? filters.vehicle_type,
    });
  }
  if (filters.brand_id) {
    const brand = meta?.brands?.find((b) => String(b.id) === String(filters.brand_id));
    chips.push({ key: 'brand_id', label: brand?.name ?? `#${filters.brand_id}` });

    if (filters.car_model_id) {
      const ids = String(filters.car_model_id).split(',').filter(Boolean);
      const names = ids.map(
        (id) => brand?.car_models?.find((m) => String(m.id) === id)?.name ?? `#${id}`,
      );
      chips.push({
        key: 'car_model_id',
        label: names.join(', '),
      });
    }
    if (filters.exclude_car_model_id) {
      const ids = String(filters.exclude_car_model_id).split(',').filter(Boolean);
      const names = ids.map(
        (id) => brand?.car_models?.find((m) => String(m.id) === id)?.name ?? `#${id}`,
      );
      chips.push({
        key: 'exclude_car_model_id',
        label: `≠ ${names.join(', ')}`,
      });
    }
  } else if (filters.car_model_id) {
    chips.push({ key: 'car_model_id', label: `#${filters.car_model_id}` });
  }
  if (filters.exclude_brand_id) {
    const excludedBrand = meta?.brands?.find(
      (b) => String(b.id) === String(filters.exclude_brand_id),
    );
    chips.push({
      key: 'exclude_brand_id',
      label: `≠ ${excludedBrand?.name ?? `#${filters.exclude_brand_id}`}`,
    });
  }
  if (filters.variant) {
    chips.push({ key: 'variant', label: filters.variant });
  }

  if (filters.city) {
    chips.push({ key: 'city', label: filters.city });
  }
  if (filters.price_min) {
    chips.push({ key: 'price_min', label: `≥ ${formatFcfa(Number(filters.price_min))}` });
  }
  if (filters.price_max) {
    chips.push({ key: 'price_max', label: `≤ ${formatFcfa(Number(filters.price_max))}` });
  }
  if (filters.year_min) {
    chips.push({ key: 'year_min', label: `≥ ${filters.year_min}` });
  }
  if (filters.year_max) {
    chips.push({ key: 'year_max', label: `≤ ${filters.year_max}` });
  }
  if (filters.mileage_min) {
    chips.push({ key: 'mileage_min', label: `≥ ${formatKm(Number(filters.mileage_min))}` });
  }
  if (filters.mileage_max) {
    chips.push({ key: 'mileage_max', label: `≤ ${formatKm(Number(filters.mileage_max))}` });
  }
  if (filters.power_min) {
    chips.push({ key: 'power_min', label: `≥ ${filters.power_min} ${t.detail.hp}` });
  }
  if (filters.power_max) {
    chips.push({ key: 'power_max', label: `≤ ${filters.power_max} ${t.detail.hp}` });
  }
  if (filters.fuel_type) {
    chips.push({ key: 'fuel_type', label: getFuelLabel(filters.fuel_type, lang) });
  }
  if (filters.transmission) {
    chips.push({
      key: 'transmission',
      label: getTransmissionLabel(filters.transmission, lang),
    });
  }
  if (filters.body_type) {
    const bodyLabels = filters.body_type
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean)
      .map((val) => {
        const body =
          meta?.body_types?.find((b) => b.value === val) ??
          meta?.heavy_machinery_body_types?.find((b) => b.value === val) ??
          meta?.moto_body_types?.find((b) => b.value === val) ??
          meta?.camper_body_types?.find((b) => b.value === val);
        return body
          ? lang === 'fr'
            ? body.label_fr
            : body.label_en
          : getBodyTypeLabel(val, lang);
      });
    if (bodyLabels.length > 0) {
      chips.push({ key: 'body_type', label: bodyLabels.join(', ') });
    }
  }
  if (filters.condition) {
    chips.push({
      key: 'condition',
      label: getConditionLabel(filters.condition, lang),
    });
  }
  if (filters.color) {
    chips.push({
      key: 'color',
      label: `${t.detail.color}: ${filters.color}`,
    });
  }
  if (filters.feature) {
    const featureLabels = filters.feature
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (featureLabels.length > 0) {
      chips.push({
        key: 'feature',
        label: featureLabels.join(', '),
      });
    }
  }
  if (filters.account_type) {
    chips.push({
      key: 'account_type',
      label: filters.account_type === 'concessionnaire' ? t.detail.dealer : t.detail.privateSeller,
    });
  }
  if (filters.ev === '1') {
    chips.push({ key: 'ev', label: t.home.evHybrid });
  }
  if (filters.verified === '1') {
    chips.push({ key: 'verified', label: t.home.verifiedSellers });
  }
  if (filters.featured === '1') {
    chips.push({ key: 'featured', label: t.home.featuredTitle });
  }

  return chips;
}
