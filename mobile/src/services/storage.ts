import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Lang } from '../types';

const KEYS = {
  TOKEN: 'mboa_token',
  LANG: 'mboa_lang',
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
};
