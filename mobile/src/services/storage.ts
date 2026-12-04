import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Lang, MetaFilters, ThemeMode } from '../types';

const KEYS = {
  TOKEN: 'mboa_token',
  LANG: 'mboa_lang',
  THEME: 'mboa_theme',
  META_CACHE: 'mboa_meta_cache_v1',
} as const;

export const storageService = {
  getToken: (): Promise<string | null> => AsyncStorage.getItem(KEYS.TOKEN),
  setToken: (token: string): Promise<void> => AsyncStorage.setItem(KEYS.TOKEN, token),
  removeToken: (): Promise<void> => AsyncStorage.removeItem(KEYS.TOKEN),

  getLanguage: async (): Promise<Lang | null> => {
    const val = await AsyncStorage.getItem(KEYS.LANG);
    return val === 'fr' || val === 'en' ? val : null;
  },
  setLanguage: (lang: Lang): Promise<void> => AsyncStorage.setItem(KEYS.LANG, lang),

  getThemeMode: async (): Promise<ThemeMode | null> => {
    const val = await AsyncStorage.getItem(KEYS.THEME);
    return val === 'system' || val === 'dark' || val === 'light' ? val : null;
  },
  setThemeMode: (mode: ThemeMode): Promise<void> => AsyncStorage.setItem(KEYS.THEME, mode),

  getMetaCache: async (): Promise<MetaFilters | null> => {
    try {
      const raw = await AsyncStorage.getItem(KEYS.META_CACHE);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as MetaFilters;
      return parsed && Array.isArray(parsed.brands) ? parsed : null;
    } catch {
      return null;
    }
  },
  setMetaCache: async (meta: MetaFilters): Promise<void> => {
    try {
      await AsyncStorage.setItem(KEYS.META_CACHE, JSON.stringify(meta));
    } catch {
      // ignore storage quota errors
    }
  },
};
