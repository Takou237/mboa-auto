import {
  getActiveApiOrigin,
  getApiOrigins,
  isOriginConfirmed,
  resetActiveApiOrigin,
  setActiveApiOrigin,
} from '../lib/config';
import { storageService } from './storage';

const REQUEST_TIMEOUT_MS = 25000;
const UPLOAD_TIMEOUT_MS = 60000;
const PROBE_TIMEOUT_MS = 10000;
const IS_DEV = typeof __DEV__ !== 'undefined' && __DEV__;

let pendingOriginProbe: Promise<string> | null = null;

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = options.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

async function probeOriginGroup(origins: string[], timeoutMs = PROBE_TIMEOUT_MS): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    let remaining = origins.length;
    let settled = false;
    let primaryError: unknown;
    let fallbackError: unknown;
    const probeAbort = new AbortController();

    if (remaining === 0) {
      reject(new Error('Aucune URL API configurée.'));
      return;
    }

    origins.forEach((origin) => {
      const isEmulatorOrigin = origin.includes('10.0.2.2');
      fetchWithTimeout(
        `${origin}/api/v1/health`,
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: probeAbort.signal,
        },
        timeoutMs,
      )
        .then((res) => {
          if (!settled && res.ok) {
            settled = true;
            setActiveApiOrigin(origin, true);
            probeAbort.abort();
            resolve(origin);
            return;
          }
          throw new Error(`HTTP ${res.status}`);
        })
        .catch((err) => {
          if (isEmulatorOrigin) {
            fallbackError = err;
          } else if (!primaryError) {
            primaryError = err;
          }
          remaining -= 1;
          if (!settled && remaining === 0) {
            settled = true;
            reject(primaryError ?? fallbackError);
          }
        });
    });
  });
}

async function probeOrigins(): Promise<string> {
  const origins = getApiOrigins();
  if (!IS_DEV) {
    return probeOriginGroup(origins, PROBE_TIMEOUT_MS);
  }
  const localOrigins = origins.filter((o) => !o.startsWith('https://'));
  const remoteOrigins = origins.filter((o) => o.startsWith('https://'));
  if (localOrigins.length > 0) {
    try {
      return await probeOriginGroup(localOrigins, 2500);
    } catch (localErr) {
      if (remoteOrigins.length === 0) throw localErr;
    }
  }
  return probeOriginGroup(remoteOrigins, PROBE_TIMEOUT_MS);
}

async function resolveReachableOrigin(): Promise<string> {
  if (isOriginConfirmed()) {
    return getActiveApiOrigin();
  }
  const origins = getApiOrigins();
  if (origins.length === 1) {
    setActiveApiOrigin(origins[0], true);
    return origins[0];
  }
  if (!pendingOriginProbe) {
    pendingOriginProbe = probeOrigins().finally(() => {
      pendingOriginProbe = null;
    });
  }
  return pendingOriginProbe;
}

function buildNetworkError(err: unknown): Error {
  if (!IS_DEV) {
    if (err instanceof Error && err.name === 'AbortError') {
      return new Error(
        'Délai d’attente dépassé. Vérifiez votre connexion internet et réessayez.',
      );
    }
    return new Error(
      'Impossible de joindre le serveur MboaAuto. Vérifiez votre connexion internet et réessayez.',
    );
  }

  if (err instanceof Error && err.name === 'AbortError') {
    return new Error(
      'Délai dépassé : Laravel injoignable. En USB : rebranche le téléphone et lance npm run reverse. En Wi-Fi : lance php artisan serve --host=0.0.0.0 --port=8000.',
    );
  }
  if (err instanceof Error && err.message) {
    return new Error(
      `Serveur Laravel injoignable (${err.message}). En USB : lance npm run reverse. En Wi-Fi : lance php artisan serve --host=0.0.0.0 --port=8000.`,
    );
  }
  return new Error(
    'Connexion au serveur Laravel impossible (port 8000/8080).',
  );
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

  const timeoutMs = isFormData ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS;

  let response: Response;
  try {
    const origin = await resolveReachableOrigin();
    try {
      response = await fetchWithTimeout(`${origin}/api/v1${path}`, {
        ...options,
        headers,
      }, timeoutMs);
    } catch (firstErr) {
      if (getApiOrigins().length <= 1) {
        throw firstErr;
      }
      // Confirmed origin might have changed (e.g. Laravel restarted on another port)
      resetActiveApiOrigin();
      const nextOrigin = await resolveReachableOrigin();
      response = await fetchWithTimeout(`${nextOrigin}/api/v1${path}`, {
        ...options,
        headers,
      }, timeoutMs);
    }
  } catch (err) {
    throw buildNetworkError(err);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      response.status === 401
        ? 'Session expirée ou non connecté. Veuillez vous reconnecter.'
        : (data?.errors
            ? (Object.values(data.errors).flat()[0] as string)
            : data?.message) || 'Une erreur est survenue.';
    const err = new Error(message) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  return data as T;
}
