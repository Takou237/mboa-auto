import { Platform } from 'react-native';

/**
 * Avec un téléphone physique en USB, lancer :
 *   adb reverse tcp:8080 tcp:8080
 * afin que 127.0.0.1:8080 pointe directement vers le serveur Laravel local.
 * Sur émulateur Android, 10.0.2.2:8080 est utilisé en repli automatique.
 */
export const API_ORIGIN = 'http://127.0.0.1:8080';
export const ANDROID_EMULATOR_ORIGIN = 'http://10.0.2.2:8080';
export const API_BASE = `${API_ORIGIN}/api/v1`;

let activeOrigin = API_ORIGIN;

export function getApiOrigins(): string[] {
  const candidates =
    Platform.OS === 'android'
      ? [activeOrigin, API_ORIGIN, ANDROID_EMULATOR_ORIGIN]
      : [activeOrigin, API_ORIGIN];
  return Array.from(new Set(candidates));
}

export function getActiveApiOrigin(): string {
  return activeOrigin;
}

export function setActiveApiOrigin(origin: string): void {
  activeOrigin = origin;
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
