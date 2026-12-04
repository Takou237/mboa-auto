import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import type { Lang, MetaFilters, SiteConfig, User, Vehicle } from '../types';

interface AppContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  user: User | null;
  setUser: (u: User | null) => void;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  logout: () => Promise<void>;
  meta: MetaFilters | null;
  siteConfig: SiteConfig | null;
  refreshSiteConfig: () => Promise<void>;
  favoriteIds: number[];
  toggleFavorite: (vehicleId: number) => Promise<boolean>;
  unreadNotificationsCount: number;
  unreadMessagesCount: number;
  setUnreadMessagesCount: React.Dispatch<React.SetStateAction<number>>;
  refreshNotifications: () => Promise<void>;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>('fr');
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('mboa_token'));
  const [meta, setMeta] = useState<MetaFilters | null>(() => {
    try {
      const cached = sessionStorage.getItem('mboa_meta_cache_v2');
      return cached ? (JSON.parse(cached) as MetaFilters) : null;
    } catch {
      return null;
    }
  });
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(() => {
    try {
      const cached = sessionStorage.getItem('mboa_site_config_v1');
      return cached ? (JSON.parse(cached) as SiteConfig) : null;
    } catch {
      return null;
    }
  });
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const refreshSiteConfig = async () => {
    try {
      const data = await apiRequest<SiteConfig>('/site-config');
      setSiteConfig(data);
      try {
        sessionStorage.setItem('mboa_site_config_v1', JSON.stringify(data));
      } catch {
        // ignore
      }
    } catch {
      // ignore
    }
  };

  const refreshNotifications = async () => {
    if (!token) {
      setUnreadNotificationsCount(0);
      setUnreadMessagesCount(0);
      return;
    }
    try {
      const [notifRes, inqRes] = await Promise.all([
        apiRequest<{ unread_count: number }>('/notifications'),
        apiRequest<{ unread_count?: number }>('/my-inquiries'),
      ]);
      setUnreadNotificationsCount(notifRes.unread_count ?? 0);
      if (typeof inqRes.unread_count === 'number') {
        setUnreadMessagesCount(inqRes.unread_count);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    refreshSiteConfig();
    apiRequest<MetaFilters>('/meta/filters')
      .then((data) => {
        setMeta(data);
        try {
          sessionStorage.setItem('mboa_meta_cache_v2', JSON.stringify(data));
        } catch {
          // ignore storage quota errors
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!token) {
      setUser(null);
      setFavoriteIds([]);
      setUnreadNotificationsCount(0);
      setUnreadMessagesCount(0);
      return;
    }

    apiRequest<{ user: User }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {
        localStorage.removeItem('mboa_token');
        setToken(null);
        setUser(null);
      });

    apiRequest<{ favorites: Vehicle[] }>('/favorites')
      .then((res) => setFavoriteIds(res.favorites.map((v) => v.id)))
      .catch(() => {});

    apiRequest<{ unread_count: number }>('/notifications')
      .then((res) => setUnreadNotificationsCount(res.unread_count ?? 0))
      .catch(() => {});

    apiRequest<{ unread_count?: number }>('/my-inquiries')
      .then((res) => setUnreadMessagesCount(res.unread_count ?? 0))
      .catch(() => {});
  }, [token]);

  const setAuth = (u: User, t: string) => {
    localStorage.setItem('mboa_token', t);
    setToken(t);
    setUser(u);
    setAuthModalOpen(false);
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    localStorage.removeItem('mboa_token');
    setToken(null);
    setUser(null);
    setFavoriteIds([]);
    setUnreadNotificationsCount(0);
    setUnreadMessagesCount(0);
  };

  const toggleFavorite = async (vehicleId: number) => {
    if (!token) {
      setAuthModalOpen(true);
      return false;
    }
    const res = await apiRequest<{ favorited: boolean }>(`/favorites/${vehicleId}/toggle`, {
      method: 'POST',
    });
    setFavoriteIds((prev) =>
      res.favorited ? [...new Set([...prev, vehicleId])] : prev.filter((id) => id !== vehicleId)
    );
    return res.favorited;
  };

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        user,
        setUser,
        token,
        setAuth,
        logout,
        meta,
        siteConfig,
        refreshSiteConfig,
        favoriteIds,
        toggleFavorite,
        unreadNotificationsCount,
        unreadMessagesCount,
        setUnreadMessagesCount,
        refreshNotifications,
        authModalOpen,
        setAuthModalOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
