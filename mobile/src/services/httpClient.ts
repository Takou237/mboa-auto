import { ANDROID_EMULATOR_ORIGIN, getApiOrigins, setActiveApiOrigin } from '../lib/config';
import { storageService } from './storage';

const REQUEST_TIMEOUT_MS = 10000;
const FALLBACK_TIMEOUT_MS = 2500;

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: options.signal ?? controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function httpRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await storageService.getToken();
  const isFormData = options.body instanceof FormData;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const origins = getApiOrigins();
  let response: Response | undefined;
  let lastNetworkError: unknown;

  for (const [index, origin] of origins.entries()) {
    const timeoutMs =
      index > 0 && origin === ANDROID_EMULATOR_ORIGIN ? FALLBACK_TIMEOUT_MS : REQUEST_TIMEOUT_MS;
    try {
      response = await fetchWithTimeout(
        `${origin}/api/v1${path}`,
        {
          ...options,
          headers,
        },
        timeoutMs,
      );
      setActiveApiOrigin(origin);
      break;
    } catch (err) {
      lastNetworkError = err;
    }
  }

  if (!response) {
    if (lastNetworkError instanceof Error && lastNetworkError.name === 'AbortError') {
      throw new Error('Délai dépassé (Laravel injoignable sur le port 8080).');
    }
    throw lastNetworkError instanceof Error
      ? lastNetworkError
      : new Error('Connexion au serveur impossible.');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const firstError = data?.errors
      ? (Object.values(data.errors).flat()[0] as string)
      : data?.message;
    throw new Error(firstError || 'Une erreur est survenue.');
  }

  return data as T;
}
