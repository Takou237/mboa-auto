import { NativeModules, Platform } from 'react-native';

/**
 * Avec un téléphone physique en USB, lancer :
 *   npm run reverse   (ou adb reverse tcp:8000 tcp:8000 && adb reverse tcp:8080 tcp:8080)
 * afin que 127.0.0.1:8000 / 127.0.0.1:8080 pointent vers le serveur Laravel local.
 * Sur émulateur Android, 10.0.2.2:8000 / 10.0.2.2:8080 sont testés automatiquement.
 * En Wi-Fi (Metro distant), l'IP du serveur Metro est également détectée automatiquement.
 */
export const PRODUCTION_API_ORIGIN = 'https://backend-production-b44a4930.up.railway.app';
export const PUBLIC_WEB_ORIGIN = 'https://mboaauto.cm';
export const LOCAL_API_ORIGIN = 'http://127.0.0.1:8000';
export const SECONDARY_API_ORIGIN = 'http://127.0.0.1:8080';
export const ANDROID_EMULATOR_ORIGIN = 'http://10.0.2.2:8000';
export const ANDROID_EMULATOR_FALLBACK_ORIGIN = 'http://10.0.2.2:8080';

const IS_DEV = typeof __DEV__ !== 'undefined' && __DEV__;

export const API_ORIGIN = IS_DEV ? LOCAL_API_ORIGIN : PRODUCTION_API_ORIGIN;
export const API_BASE = `${API_ORIGIN}/api/v1`;

let activeOrigin = API_ORIGIN;
let originConfirmed = false;

function getMetroHostCandidates(): string[] {
  if (!IS_DEV) return [];
  const scriptURL: string | undefined = NativeModules?.SourceCode?.scriptURL;
  if (!scriptURL) return [];
  const match = scriptURL.match(/^https?:\/\/([^/:]+)(?::\d+)?/i);
  const host = match?.[1];
  if (!host || host === 'localhost' || host === '127.0.0.1' || host === '10.0.2.2') {
    return [];
  }
  return [`http://${host}:8000`, `http://${host}:8080`];
}

export function getApiOrigins(): string[] {
  if (!IS_DEV) {
    return Array.from(
      new Set([
        ...(originConfirmed ? [activeOrigin] : []),
        PRODUCTION_API_ORIGIN,
      ]),
    );
  }

  const candidates = [
    ...(originConfirmed ? [activeOrigin] : []),
    LOCAL_API_ORIGIN,
    SECONDARY_API_ORIGIN,
    ...getMetroHostCandidates(),
    ...(Platform.OS === 'android'
      ? [ANDROID_EMULATOR_ORIGIN, ANDROID_EMULATOR_FALLBACK_ORIGIN]
      : []),
    PRODUCTION_API_ORIGIN,
    activeOrigin,
  ];
  return Array.from(new Set(candidates));
}

export function getActiveApiOrigin(): string {
  return activeOrigin;
}

export function isOriginConfirmed(): boolean {
  return originConfirmed;
}

export function setActiveApiOrigin(origin: string, confirmed = false): void {
  activeOrigin = origin;
  if (confirmed) {
    originConfirmed = true;
  }
}

export function resetActiveApiOrigin(): void {
  originConfirmed = false;
}

export const FALLBACK_VEHICLE_IMAGE =
  'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=80';

export function resolveMediaUrl(path?: string | null): string {
  if (!path) return FALLBACK_VEHICLE_IMAGE;
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${activeOrigin}${normalized}`;
}
