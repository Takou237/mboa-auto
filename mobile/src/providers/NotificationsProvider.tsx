import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ensureNotificationChannels,
  registerFcmToken,
  requestPushPermission,
  subscribeForegroundPush,
  syncEngagementReminder,
  syncParkVehicleReminders,
} from '../services/pushService';
import { userSpaceService } from '../services/userSpaceService';
import { useAuth } from './AuthProvider';

interface NotificationsContextValue {
  unreadCount: number;
  unreadInquiriesCount: number;
  setUnreadInquiriesCount: (count: number) => void;
  refreshNotifications: () => Promise<void>;
}

const NotificationsContext = createContext<NotificationsContextValue | undefined>(undefined);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadInquiriesCount, setUnreadInquiriesCount] = useState(0);

  const refreshNotifications = useCallback(async () => {
    if (!token) {
      setUnreadCount(0);
      setUnreadInquiriesCount(0);
      return;
    }
    try {
      const [notifRes, inqRes] = await Promise.allSettled([
        userSpaceService.getNotifications(),
        userSpaceService.fetchMyInquiries(),
      ]);
      if (notifRes.status === 'fulfilled') {
        setUnreadCount(notifRes.value.unread_count ?? 0);
      }
      if (inqRes.status === 'fulfilled') {
        setUnreadInquiriesCount(inqRes.value.unread_count ?? 0);
      }
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  useEffect(() => {
    ensureNotificationChannels();
    requestPushPermission().then((granted) => {
      if (granted) {
        syncEngagementReminder();
      }
    });
    const unsub = subscribeForegroundPush(() => {
      refreshNotifications();
    });
    return unsub;
  }, [refreshNotifications]);

  useEffect(() => {
    if (!token) return;
    registerFcmToken();
    userSpaceService
      .getParkVehicles()
      .then((res) => syncParkVehicleReminders(res.vehicles ?? []))
      .catch(() => {});
  }, [token]);

  const value = useMemo(
    () => ({
      unreadCount,
      unreadInquiriesCount,
      setUnreadInquiriesCount,
      refreshNotifications,
    }),
    [unreadCount, unreadInquiriesCount, refreshNotifications],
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
