import type { User } from '../types';
import { httpRequest } from './httpClient';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string | null;
  whatsapp_number?: string | null;
  city: string;
  account_type: 'particulier' | 'concessionnaire';
  company_name?: string | null;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export const authService = {
  login: (payload: LoginPayload) =>
    httpRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  register: (payload: RegisterPayload) =>
    httpRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => httpRequest<{ user: User }>('/auth/me'),

  updateProfile: (payload: Partial<User>) =>
    httpRequest<{ user: User }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    httpRequest('/auth/logout', {
      method: 'POST',
    }),
};
