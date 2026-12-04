import type { SavedSearch, Vehicle } from '../types';
import { httpRequest } from './httpClient';

export const favoritesService = {
  getFavorites: () => httpRequest<{ favorites: Vehicle[] }>('/favorites'),

  toggleFavorite: (vehicleId: number) =>
    httpRequest<{ favorited: boolean }>(`/favorites/${vehicleId}/toggle`, {
      method: 'POST',
    }),

  getSavedSearches: () =>
    httpRequest<{ saved_searches: SavedSearch[] }>('/saved-searches'),

  createSavedSearch: (name: string, filters_json: Record<string, string>) =>
    httpRequest<{ saved_search: SavedSearch }>('/saved-searches', {
      method: 'POST',
      body: JSON.stringify({ name, filters_json }),
    }),

  deleteSavedSearch: (id: number) =>
    httpRequest(`/saved-searches/${id}`, { method: 'DELETE' }),
};
