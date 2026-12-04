import { httpRequest } from '../services/httpClient';
import { storageService } from '../services/storage';

export const TOKEN_STORAGE_KEY = 'mboa_token';

export async function getStoredToken(): Promise<string | null> {
  return storageService.getToken();
}

export async function setStoredToken(token: string): Promise<void> {
  await storageService.setToken(token);
}

export async function removeStoredToken(): Promise<void> {
  await storageService.removeToken();
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  return httpRequest<T>(path, options);
}
