import { NativeModules, Platform } from 'react-native';
import type { Lang } from '../types';

/**
 * Détecte la langue par défaut de l'appareil (fr ou en).
 * Tout code locale commençant par "fr" retourne 'fr', sinon 'en'.
 */
export function detectDeviceLanguage(): Lang {
  try {
    let rawLocale = '';

    if (Platform.OS === 'ios') {
      rawLocale =
        NativeModules.SettingsManager?.settings?.AppleLocale ||
        NativeModules.SettingsManager?.settings?.AppleLanguages?.[0] ||
        '';
    } else {
      rawLocale = NativeModules.I18nManager?.localeIdentifier || '';
    }

    if (!rawLocale && typeof Intl !== 'undefined') {
      rawLocale = Intl.DateTimeFormat().resolvedOptions().locale || '';
    }

    return rawLocale.toLowerCase().startsWith('fr') ? 'fr' : 'en';
  } catch {
    return 'fr';
  }
}
