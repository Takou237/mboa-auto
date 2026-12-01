import { API_BASE } from '../lib/config';
import { storageService } from './storage';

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

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const firstError = data?.errors
      ? (Object.values(data.errors).flat()[0] as string)
      : data?.message;
    throw new Error(firstError || 'Une erreur est survenue.');
  }

  return data as T;
}
