import type {
  AdviceArticle,
  Expense,
  ParkVehicle,
  Quote,
  QuoteHeader,
  UserNotification,
  VehicleConstat,
  WorkOrder,
} from '../types';
import { httpRequest } from './httpClient';

export const userSpaceService = {
  // Mon Parc
  getParkVehicles: () => httpRequest<{ vehicles: ParkVehicle[] }>('/park/vehicles'),
  getParkVehicleDetail: (id: number) =>
    httpRequest<{
      vehicle: ParkVehicle;
      quotes: Quote[];
      constats: VehicleConstat[];
      expenses: Expense[];
      replaced_parts: unknown[];
    }>(`/park/vehicles/${id}`),
  createParkVehicle: (payload: Record<string, unknown> | FormData) =>
    httpRequest<{ vehicle: ParkVehicle }>('/park/vehicles', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  updateParkVehicle: (id: number, payload: Record<string, unknown>) =>
    httpRequest<{ vehicle: ParkVehicle }>(`/park/vehicles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteParkVehicle: (id: number) =>
    httpRequest(`/park/vehicles/${id}`, { method: 'DELETE' }),
  lookupPark: (clientCode: string, vehicleCode: string) =>
    httpRequest<{ client_name: string; vehicle_label: string }>(
      `/park/lookup?client_code=${encodeURIComponent(clientCode)}&vehicle_code=${encodeURIComponent(vehicleCode)}`,
    ),

  // Constats
  createConstat: (payload: Record<string, unknown> | FormData) =>
    httpRequest<{ constat: VehicleConstat }>('/constats', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),

  // Devis & En-tête
  getQuoteHeader: () => httpRequest<{ header: QuoteHeader | null }>('/quote-header'),
  upsertQuoteHeader: (payload: Record<string, unknown> | FormData) =>
    httpRequest<{ header: QuoteHeader }>('/quote-header', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  getQuotes: (scope: 'created' | 'received') =>
    httpRequest<{ quotes: Quote[] }>(`/quotes?scope=${scope}`),
  createQuote: (payload: Record<string, unknown>) =>
    httpRequest<{ quote: Quote }>('/quotes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  validateQuote: (
    quoteId: number,
    payload: { work_category: string; advance_paid_fcfa?: number },
  ) =>
    httpRequest<{ quote: Quote }>(`/quotes/${quoteId}/validate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  addQuotePayment: (quoteId: number, amount_fcfa: number) =>
    httpRequest<{ quote: Quote }>(`/quotes/${quoteId}/payment`, {
      method: 'POST',
      body: JSON.stringify({ amount_fcfa }),
    }),
  deleteQuote: (quoteId: number) =>
    httpRequest(`/quotes/${quoteId}`, { method: 'DELETE' }),

  // Travaux
  getWorks: () => httpRequest<{ works: WorkOrder[] }>('/works'),
  createWork: (payload: Record<string, unknown>) =>
    httpRequest<{ work: WorkOrder }>('/works', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateWorkStatus: (id: number, progress_status: 'planned' | 'in_progress' | 'done') =>
    httpRequest<{ work: WorkOrder }>(`/works/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ progress_status }),
    }),
  deleteWork: (id: number) => httpRequest(`/works/${id}`, { method: 'DELETE' }),

  // Dépenses
  getExpenses: () =>
    httpRequest<{
      expenses: Expense[];
      summary?: { total_fcfa: number; month_total_fcfa: number };
    }>('/expenses'),
  createExpense: (payload: Record<string, unknown>) =>
    httpRequest<{ expense: Expense }>('/expenses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteExpense: (id: number) => httpRequest(`/expenses/${id}`, { method: 'DELETE' }),

  // Notifications
  getNotifications: () =>
    httpRequest<{ notifications: UserNotification[]; unread_count: number }>('/notifications'),
  markNotificationRead: (id: number) =>
    httpRequest(`/notifications/${id}/read`, { method: 'POST' }),
  markAllNotificationsRead: () =>
    httpRequest('/notifications/read-all', { method: 'POST' }),

  // Conseils
  getAdvice: (category?: string, q?: string) => {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (q) params.append('q', q);
    const qs = params.toString();
    return httpRequest<{ articles: AdviceArticle[] }>(`/advice${qs ? `?${qs}` : ''}`);
  },
};
