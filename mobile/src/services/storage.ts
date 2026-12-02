import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Lang, ThemeMode } from '../types';

const KEYS = {
  TOKEN: 'mboa_token',
  LANG: 'mboa_lang',
  THEME: 'mboa_theme',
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
};
