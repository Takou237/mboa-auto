import type {
  AdviceArticle,
  Expense,
  GarageAppointment,
  GarageDetailResponse,
  GaragePartner,
  Inquiry,
  InspectionRequest,
  ParkClientOption,
  ParkVehicle,
  ParkVehicleOption,
  PublicParkHistoryPayload,
  Quote,
  QuoteHeader,
  QuoteItem,
  SellerProfileResponse,
  UserNotification,
  Vehicle,
  VehicleConstat,
  VehicleSearchFilters,
  WorkOrder,
} from '../types';
import { httpRequest } from './httpClient';

function buildOptionalQuery(paramsObj?: Record<string, string | number | undefined>): string {
  if (!paramsObj) return '';
  const params = new URLSearchParams();
  Object.entries(paramsObj).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      params.append(k, String(v));
    }
  });
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export const userSpaceService = {
  // Mon Parc
  getParkVehicles: () => httpRequest<{ vehicles: ParkVehicle[] }>('/park/vehicles'),
  getParkVehicleDetail: (id: number) =>
    httpRequest<{
      vehicle: ParkVehicle;
      validated_quotes?: Quote[];
      quotes?: Quote[];
      replaced_parts: QuoteItem[];
      constats: VehicleConstat[];
      expenses: Expense[];
    }>(`/park/vehicles/${id}`),
  createParkVehicle: (payload: Record<string, unknown> | FormData) =>
    httpRequest<{ vehicle: ParkVehicle }>('/park/vehicles', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  updateParkVehicle: (id: number, payload: Record<string, unknown> | FormData) => {
    if (payload instanceof FormData) {
      payload.append('_method', 'PUT');
      return httpRequest<{ vehicle: ParkVehicle }>(`/park/vehicles/${id}`, {
        method: 'POST',
        body: payload,
      });
    }
    return httpRequest<{ vehicle: ParkVehicle }>(`/park/vehicles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
  deleteParkVehicle: (id: number) =>
    httpRequest(`/park/vehicles/${id}`, { method: 'DELETE' }),
  lookupPark: (clientCode: string, vehicleCode: string) =>
    httpRequest<{ client_name: string; vehicle_label: string }>(
      `/park/lookup?client_code=${encodeURIComponent(clientCode)}&vehicle_code=${encodeURIComponent(vehicleCode)}`,
    ),
  fetchPublicParkHistory: (vehicleCode: string) =>
    httpRequest<PublicParkHistoryPayload>(
      `/park/public/${encodeURIComponent(vehicleCode)}`,
    ),
  getParkQrPrintUrl: (parkVehicleId: number) =>
    httpRequest<{ url: string }>(`/park/vehicles/${parkVehicleId}/qr-print-url`),
  searchParkClients: (q?: string) =>
    httpRequest<{ clients: ParkClientOption[] }>(
      `/park/clients${buildOptionalQuery({ q })}`,
    ),
  fetchClientParkVehicles: (clientCode: string, q?: string) =>
    httpRequest<{ client: ParkClientOption | null; vehicles: ParkVehicleOption[] }>(
      `/park/client-vehicles${buildOptionalQuery({ client_code: clientCode, q })}`,
    ),

  // Constats
  createConstat: (payload: Record<string, unknown> | FormData) =>
    httpRequest<{ constat: VehicleConstat }>('/constats', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  deleteConstat: (id: number) =>
    httpRequest(`/constats/${id}`, { method: 'DELETE' }),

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
  updateQuote: (quoteId: number, payload: Record<string, unknown>) =>
    httpRequest<{ quote: Quote }>(`/quotes/${quoteId}`, {
      method: 'PUT',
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
  getQuotePdfUrl: (quoteId: number) =>
    httpRequest<{ url: string }>(`/quotes/${quoteId}/pdf-url`),
  generateQuoteFromVoice: (payload: FormData | { transcript: string; lang?: string }) =>
    httpRequest<{
      draft: {
        transcript: string;
        title: string;
        work_category: string;
        constat_description: string;
        client_name?: string | null;
        client_phone?: string | null;
        vehicle_label?: string | null;
        items: Array<{
          designation: string;
          item_type: 'part' | 'labor';
          quantity: number;
          unit_price_fcfa: number;
          is_part_replaced: boolean;
        }>;
      };
    }>('/quotes/voice-draft', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),

  // Travaux
  getWorks: (filters?: { category?: string; park_vehicle_id?: string | number }) =>
    httpRequest<{ works: WorkOrder[] }>(`/works${buildOptionalQuery(filters)}`),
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
  getExpenses: (filters?: { category?: string; park_vehicle_id?: string | number }) =>
    httpRequest<{
      expenses: Expense[];
      summary?: { total_all_fcfa: number; total_month_fcfa: number; count: number };
    }>(`/expenses${buildOptionalQuery(filters)}`),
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

  // Messages / Inquiries
  fetchMyInquiries: () =>
    httpRequest<{ inquiries: Inquiry[]; unread_count: number }>('/my-inquiries'),
  markInquiryRead: (id: number) =>
    httpRequest<{ inquiry: Inquiry; unread_count: number }>(`/my-inquiries/${id}/read`, {
      method: 'POST',
    }),

  // Conseils
  getAdvice: (category?: string, q?: string) =>
    httpRequest<{ articles: AdviceArticle[] }>(`/advice${buildOptionalQuery({ category, q })}`),

  // Garages & Rendez-vous
  getGarages: (filters?: {
    city?: string;
    q?: string;
    specialty?: string;
    vehicle_type?: string;
  }) =>
    httpRequest<{ garages: GaragePartner[] }>(`/garages${buildOptionalQuery(filters)}`),
  getGarageDetail: (garageId: number) =>
    httpRequest<GarageDetailResponse>(`/garages/${garageId}`),
  getMyGarages: () =>
    httpRequest<{ garages: GaragePartner[] }>('/my-garages'),
  createGarage: (payload: FormData) =>
    httpRequest<{ garage: GaragePartner }>('/garages', {
      method: 'POST',
      body: payload,
    }),
  updateGarage: (id: number, payload: FormData) =>
    httpRequest<{ garage: GaragePartner }>(`/garages/${id}`, {
      method: 'POST',
      body: payload,
    }),
  deleteGarage: (id: number) =>
    httpRequest<{ message: string }>(`/garages/${id}`, {
      method: 'DELETE',
    }),
  requestGarageQuote: (
    garageId: number,
    payload: {
      park_vehicle_id?: number | null;
      standalone_vehicle_label?: string | null;
      work_category: string;
      title: string;
      description?: string | null;
    },
  ) =>
    httpRequest<{ quote: Quote }>(`/garages/${garageId}/quote-request`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getSellerProfile: (userId: number) =>
    httpRequest<SellerProfileResponse>(`/sellers/${userId}`),
  getAppointments: () =>
    httpRequest<{ appointments: GarageAppointment[] }>('/appointments'),
  createAppointment: (payload: {
    garage_id: number;
    park_vehicle_id?: number | null;
    specialty: string;
    preferred_date: string;
    message?: string;
  }) =>
    httpRequest<{ appointment: GarageAppointment }>('/appointments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAppointmentStatus: (
    id: number,
    status: 'pending' | 'confirmed' | 'completed' | 'cancelled',
  ) =>
    httpRequest<{ appointment: GarageAppointment }>(`/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getInspections: () =>
    httpRequest<{ my_requests: InspectionRequest[]; inspector_missions: InspectionRequest[] }>(
      '/inspections',
    ),

  requestInspection: (
    vehicleId: number,
    payload: { inspector_id?: number | null; buyer_notes?: string },
  ) =>
    httpRequest<{ inspection: InspectionRequest }>(`/vehicles/${vehicleId}/inspections`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  completeInspection: (
    inspectionId: number,
    payload: {
      title: string;
      description?: string;
      inspector_recommendation: 'recommended' | 'with_reserves' | 'not_recommended';
    },
  ) =>
    httpRequest(`/inspections/${inspectionId}/complete`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  askAdvisor: (payload: {
    message: string;
    lang: 'fr' | 'en';
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  }) =>
    httpRequest<{
      reply: string;
      mode: 'ai' | 'local';
      recommended_category: string | null;
      recommended_options: string[];
      search_filters: VehicleSearchFilters;
      vehicles: Vehicle[];
      follow_up_prompts: string[];
    }>('/assistant/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  registerDeviceToken: (payload: {
    token: string;
    platform: 'android' | 'ios' | 'web';
    engagement_enabled?: boolean;
  }) =>
    httpRequest('/device-tokens', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updatePushPreferences: (engagement_enabled: boolean) =>
    httpRequest<{ engagement_enabled: boolean }>('/device-tokens/preferences', {
      method: 'PATCH',
      body: JSON.stringify({ engagement_enabled }),
    }),

  deleteDeviceToken: (token: string) =>
    httpRequest('/device-tokens', {
      method: 'DELETE',
      body: JSON.stringify({ token }),
    }),
};
