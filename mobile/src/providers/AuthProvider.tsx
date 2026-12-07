import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { storageService } from '../services/storage';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  authReady: boolean;
  setUser: (user: User | null) => void;
  setAuth: (user: User, token: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const res = await authService.me();
      setUser(res.user);
      await storageService.setUser(res.user);
    } catch (err) {
      const status = (err as { status?: number })?.status;
      if (status === 401) {
        await storageService.removeToken();
        await storageService.removeUser();
        setToken(null);
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    Promise.all([storageService.getToken(), storageService.getUser()])
      .then(([storedToken, storedUser]) => {
        if (storedToken) {
          setToken(storedToken);
          if (storedUser) setUser(storedUser);
        }
      })
      .finally(() => {
        setAuthReady(true);
      });
  }, []);

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    refreshUser();
  }, [token, refreshUser]);

  const setAuth = useCallback(async (u: User, t: string) => {
    await Promise.all([storageService.setToken(t), storageService.setUser(u)]);
    setToken(t);
    setUser(u);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // ignore network error during logout
    }
    await Promise.all([storageService.removeToken(), storageService.removeUser()]);
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      authReady,
      setUser,
      setAuth,
      logout,
      refreshUser,
    }),
    [user, token, authReady, setAuth, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
