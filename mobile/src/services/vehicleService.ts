import type {
  Inquiry,
  MetaFilters,
  PaginatedResponse,
  Vehicle,
  VehicleSearchFilters,
} from '../types';
import { httpRequest } from './httpClient';

function buildSearchQuery(filters: VehicleSearchFilters, page = 1, perPage = 12): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      params.append(k, String(v));
    }
  });
  params.append('page', String(page));
  params.append('per_page', String(perPage));
  return params.toString();
}

export const vehicleService = {
  getMetaFilters: () => httpRequest<MetaFilters>('/meta/filters'),

  search: (filters: VehicleSearchFilters, page = 1, perPage = 12) =>
    httpRequest<PaginatedResponse<Vehicle>>(
      `/vehicles?${buildSearchQuery(filters, page, perPage)}`,
    ),

  getById: (vehicleId: number) =>
    httpRequest<{ vehicle: Vehicle; similar?: Vehicle[] } | Vehicle>(`/vehicles/${vehicleId}`),

  getMyVehicles: () =>
    httpRequest<{ vehicles?: Vehicle[]; data?: Vehicle[] }>('/my-vehicles'),

  createVehicle: (payload: Record<string, unknown> | FormData) =>
    httpRequest<{ vehicle: Vehicle }>('/vehicles', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),

  updateVehicle: (
    vehicleId: number,
    payload:
      | FormData
      | {
          title?: string;
          description?: string | null;
          price_fcfa?: number;
          status?: Vehicle['status'];
          city?: string;
          neighborhood?: string | null;
        },
  ) => {
    if (payload instanceof FormData) {
      payload.append('_method', 'PUT');
      return httpRequest<{ vehicle: Vehicle }>(`/vehicles/${vehicleId}`, {
        method: 'POST',
        body: payload,
      });
    }
    return httpRequest<{ vehicle: Vehicle }>(`/vehicles/${vehicleId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteVehicle: (vehicleId: number) =>
    httpRequest(`/vehicles/${vehicleId}`, { method: 'DELETE' }),

  sendInquiry: (
    vehicleId: number,
    payload: { sender_name: string; sender_phone: string; message: string },
  ) =>
    httpRequest(`/vehicles/${vehicleId}/inquiries`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMyInquiries: () => httpRequest<{ inquiries: Inquiry[] }>('/my-inquiries'),
};
