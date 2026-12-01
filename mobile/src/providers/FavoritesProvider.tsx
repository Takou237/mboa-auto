import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { favoritesService } from '../services/favoritesService';
import { useAuth } from './AuthProvider';

interface FavoritesContextValue {
  favoriteIds: number[];
  toggleFavorite: (vehicleId: number) => Promise<boolean>;
  refreshFavorites: () => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | undefined>(undefined);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);

  const refreshFavorites = useCallback(async () => {
    if (!token) {
      setFavoriteIds([]);
      return;
    }
    try {
      const res = await favoritesService.getFavorites();
      setFavoriteIds(res.favorites.map((v) => v.id));
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    refreshFavorites();
  }, [refreshFavorites]);

  const toggleFavorite = useCallback(
    async (vehicleId: number): Promise<boolean> => {
      if (!token) {
        throw new Error('AUTH_REQUIRED');
      }
      const res = await favoritesService.toggleFavorite(vehicleId);
      setFavoriteIds((prev) =>
        res.favorited ? [...new Set([...prev, vehicleId])] : prev.filter((id) => id !== vehicleId),
      );
      return res.favorited;
    },
    [token],
  );

  const value = useMemo(
    () => ({ favoriteIds, toggleFavorite, refreshFavorites }),
    [favoriteIds, toggleFavorite, refreshFavorites],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used inside FavoritesProvider');
  return ctx;
}
