import { translations } from '../src/i18n/translations';
import {
  ANDROID_EMULATOR_ORIGIN,
  API_ORIGIN,
  SECONDARY_API_ORIGIN,
  getActiveApiOrigin,
  getApiOrigins,
  resolveMediaUrl,
  setActiveApiOrigin,
} from '../src/lib/config';
import {
  formatFcfa,
  formatKm,
  getBodyTypeLabel,
  getConditionLabel,
  getFuelLabel,
  getPriceRatingInfo,
  getTransmissionLabel,
} from '../src/lib/format';
import {
  buildActiveFilterChips,
  countActiveFilters,
  removeFilterKey,
} from '../src/lib/searchFilters';
import {
  getExpenseCategoryLabel,
  getExpiryBadge,
  getWorkCategoryLabel,
} from '../src/lib/userSpace';
import { resolveTheme } from '../src/providers/ThemeProvider';
import { DARK_COLORS, LIGHT_COLORS } from '../src/theme/colors';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') {
      return collectKeys(v as Record<string, unknown>, key);
    }
    return [key];
  });
}

describe('i18n translations parity', () => {
  it('has identical keys in FR and EN dictionaries', () => {
    const frKeys = collectKeys(translations.fr).sort();
    const enKeys = collectKeys(translations.en).sort();
    expect(enKeys).toEqual(frKeys);
  });
});

describe('format helpers', () => {
  it('formats FCFA and kilometers with space grouping', () => {
    expect(formatFcfa(12500000)).toBe('12 500 000 FCFA');
    expect(formatKm(85000)).toBe('85 000 km');
  });

  it('returns localized labels for fuel, transmission, condition, and price rating', () => {
    expect(getFuelLabel('essence', 'fr')).toBe('Essence');
    expect(getFuelLabel('essence', 'en')).toBe('Petrol');
    expect(getFuelLabel('autre', 'en')).toBe('Other fuel type');
    expect(getTransmissionLabel('automatique', 'en')).toBe('Automatic');
    expect(getTransmissionLabel('semi_automatique', 'en')).toBe('Semi-automatic');
    expect(getConditionLabel('import_europe', 'en')).toBe('Europe Import');
    expect(getBodyTypeLabel('suv', 'fr')).toBe('SUV / 4x4');
    expect(getBodyTypeLabel('berline', 'en')).toBe('Sedan');
    expect(getBodyTypeLabel('enduro', 'en')).toBe('Enduro/Touring Enduro');
    expect(getBodyTypeLabel('chopper_cruiser', 'fr')).toBe('Chopper / Cruiser');
    expect(getBodyTypeLabel('camper_van', 'en')).toBe('Van');
    expect(getBodyTypeLabel('alcoves', 'fr')).toBe('Capucine');
    expect(getBodyTypeLabel('minibus', 'fr')).toBe('Minibus / Transport');
    expect(getPriceRatingInfo('very_good', 'en').label).toBe('Great price');
  });
});

describe('userSpace helpers', () => {
  it('returns localized work and expense category labels', () => {
    expect(getWorkCategoryLabel('mecanique', 'fr')).toBe('Mécanique générale');
    expect(getWorkCategoryLabel('mecanique', 'en')).toBe('General mechanics');
    expect(getExpenseCategoryLabel('carburant', 'en')).toBe('Fuel');
  });

  it('computes expiry badge states accurately', () => {
    expect(getExpiryBadge(null, 'fr')).toBeNull();
    const past = new Date(Date.now() - 5 * 86400000).toISOString();
    expect(getExpiryBadge(past, 'en')?.label).toContain('Expired');
    const far = new Date(Date.now() + 90 * 86400000).toISOString();
    expect(getExpiryBadge(far, 'en')?.label).toBe(far.slice(0, 10));
  });
});

describe('searchFilters helpers', () => {
  it('counts active filters excluding sort', () => {
    expect(countActiveFilters({ brand_id: '1', city: 'Douala', sort: 'price_asc' })).toBe(2);
    expect(countActiveFilters({ sort: 'recent' })).toBe(0);
  });

  it('removes dependent model when removing brand filter', () => {
    const next = removeFilterKey(
      { brand_id: '1', car_model_id: '10', city: 'Yaoundé' },
      'brand_id',
    );
    expect(next).toEqual({ city: 'Yaoundé' });
  });

  it('builds localized active filter chips', () => {
    const chips = buildActiveFilterChips(
      { vehicle_type: 'car', price_max: '5000000', ev: '1' },
      null,
      'en',
      translations.en,
    );
    expect(chips.map((c) => c.label)).toEqual([
      'Cars',
      '≤ 5 000 000 FCFA',
      'Hybrid / Electric',
    ]);
  });

  it('builds chips for extended technical and exterior filters', () => {
    const chips = buildActiveFilterChips(
      {
        mileage_min: '10000',
        power_min: '50',
        power_max: '150',
        body_type: 'enduro',
        color: 'Noir',
        feature: 'GPS',
      },
      null,
      'en',
      translations.en,
    );
    expect(chips.map((c) => c.label)).toEqual([
      '≥ 10 000 km',
      '≥ 50 hp',
      '≤ 150 hp',
      'Enduro/Touring Enduro',
      'Color: Noir',
      'GPS',
    ]);
  });

  it('handles multi-model, excluded brand, and variant filter chips', () => {
    const sampleMeta = {
      total_active: 1,
      brands: [
        {
          id: 1,
          name: 'Toyota',
          slug: 'toyota',
          logo_url: null,
          is_popular: true,
          car_models: [
            { id: 10, brand_id: 1, name: 'Corolla', slug: 'corolla' },
            { id: 11, brand_id: 1, name: 'Camry', slug: 'camry' },
          ],
        },
        { id: 7, name: 'BMW', slug: 'bmw', logo_url: null, is_popular: true, car_models: [] },
      ],
      cities: [],
      fuel_types: [],
      transmissions: [],
      body_types: [],
      conditions: [],
    };
    const chips = buildActiveFilterChips(
      { brand_id: '1', car_model_id: '10,11', variant: 'Prado', exclude_brand_id: '7' },
      sampleMeta,
      'fr',
      translations.fr,
    );
    expect(chips.map((c) => c.label)).toEqual(['Toyota', 'Corolla, Camry', '≠ BMW', 'Prado']);
    expect(removeFilterKey({ brand_id: '1', car_model_id: '10', variant: 'Prado' }, 'brand_id')).toEqual({});
  });
});

describe('theme resolution', () => {
  it('follows device color scheme when mode is system', () => {
    expect(resolveTheme('system', 'light')).toBe('light');
    expect(resolveTheme('system', 'dark')).toBe('dark');
    expect(resolveTheme('system', null)).toBe('dark');
  });

  it('respects explicit light or dark override', () => {
    expect(resolveTheme('light', 'dark')).toBe('light');
    expect(resolveTheme('dark', 'light')).toBe('dark');
  });

  it('uses provided palette tokens in format and expiry helpers', () => {
    expect(getPriceRatingInfo('very_good', 'fr', LIGHT_COLORS).color).toBe(LIGHT_COLORS.emerald);
    expect(getPriceRatingInfo('very_good', 'fr', DARK_COLORS).color).toBe(DARK_COLORS.emerald);
    const past = new Date(Date.now() - 5 * 86400000).toISOString();
    expect(getExpiryBadge(past, 'fr', LIGHT_COLORS)?.color).toBe(LIGHT_COLORS.red);
  });
});

describe('API origin & media resolution', () => {
  it('resolves relative media URLs against active origin and keeps full URLs', () => {
    setActiveApiOrigin(API_ORIGIN);
    expect(getActiveApiOrigin()).toBe(API_ORIGIN);
    expect(resolveMediaUrl('storage/vehicles/car.jpg')).toBe(
      `${API_ORIGIN}/storage/vehicles/car.jpg`,
    );
    expect(resolveMediaUrl('https://cdn.example.com/car.jpg')).toBe(
      'https://cdn.example.com/car.jpg',
    );
    setActiveApiOrigin(ANDROID_EMULATOR_ORIGIN);
    expect(resolveMediaUrl('/storage/a.jpg')).toBe(`${ANDROID_EMULATOR_ORIGIN}/storage/a.jpg`);
    expect(getApiOrigins()).toContain(API_ORIGIN);
    expect(getApiOrigins()).toContain(SECONDARY_API_ORIGIN);
    setActiveApiOrigin(API_ORIGIN);
  });
});
