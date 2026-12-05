import type {
  PaginatedResponse,
  SparePart,
  SparePartMeta,
  SparePartSearchFilters,
} from '../types';
import { httpRequest } from './httpClient';

function buildQuery(filters: SparePartSearchFilters, page = 1, perPage = 12): string {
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

export const sparePartService = {
  getMeta: () => httpRequest<SparePartMeta>('/spare-parts/meta'),

  search: (filters: SparePartSearchFilters = {}, page = 1, perPage = 12) =>
    httpRequest<PaginatedResponse<SparePart>>(
      `/spare-parts?${buildQuery(filters, page, perPage)}`,
    ),

  getById: (id: number) =>
    httpRequest<{ spare_part: SparePart; similar?: SparePart[] }>(`/spare-parts/${id}`),

  create: (payload: FormData | Record<string, unknown>) =>
    httpRequest<{ message?: string; spare_part: SparePart }>('/spare-parts', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),

  remove: (id: number) =>
    httpRequest<{ message?: string }>(`/spare-parts/${id}`, {
      method: 'DELETE',
    }),
};
