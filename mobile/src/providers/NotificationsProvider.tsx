import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { userSpaceService } from '../services/userSpaceService';
import { useAuth } from './AuthProvider';

interface NotificationsContextValue {
  unreadCount: number;
  refreshNotifications: () => Promise<void>;
}

const NotificationsContext = createContext<NotificationsContextValue | undefined>(undefined);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshNotifications = useCallback(async () => {
    if (!token) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await userSpaceService.getNotifications();
      setUnreadCount(res.unread_count ?? 0);
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  const value = useMemo(
    () => ({ unreadCount, refreshNotifications }),
    [unreadCount, refreshNotifications],
  );

  return (
    <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
  );
}

export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationsProvider');
  return ctx;
}
