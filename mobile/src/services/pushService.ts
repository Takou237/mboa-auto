import AsyncStorage from '@react-native-async-storage/async-storage';
import { PermissionsAndroid, Platform } from 'react-native';
import notifee, { AndroidImportance, TriggerType } from '@notifee/react-native';
import type { ParkVehicle } from '../types';
import { userSpaceService } from './userSpaceService';

export const CHANNEL_PARK_ALERTS = 'park_alerts';
export const CHANNEL_ENGAGEMENT = 'engagement';
const ENGAGEMENT_PREF_KEY = 'mboa_engagement_push_enabled';
const ENGAGEMENT_TRIGGER_ID = 'mboa-engagement-48h';

let channelsReady = false;

export async function ensureNotificationChannels(): Promise<void> {
  if (channelsReady || Platform.OS !== 'android') return;
  try {
    await notifee.createChannel({
      id: CHANNEL_PARK_ALERTS,
      name: 'Alertes Parc & Devis',
      importance: AndroidImportance.HIGH,
      sound: 'default',
    });
    await notifee.createChannel({
      id: CHANNEL_ENGAGEMENT,
      name: 'Offres & Nouveautés',
      importance: AndroidImportance.DEFAULT,
      sound: 'default',
    });
    channelsReady = true;
  } catch {
    // ignore in non-native environments
  }
}

export async function requestPushPermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
      const status = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );
      if (status !== PermissionsAndroid.RESULTS.GRANTED) {
        return false;
      }
    }
    const settings = await notifee.requestPermission();
    return Boolean(settings.authorizationStatus);
  } catch {
    return false;
  }
}

export async function displayLocalNotification(
  title: string,
  body: string,
  channelId: string = CHANNEL_PARK_ALERTS,
  data?: Record<string, string>,
): Promise<void> {
  try {
    await ensureNotificationChannels();
    await notifee.displayNotification({
      title,
      body,
      data,
      android: {
        channelId,
        pressAction: { id: 'default' },
        smallIcon: 'ic_launcher',
      },
    });
  } catch {
    // ignore
  }
}

/**
 * Schedules daily local reminders from J-7 down to J-0 at 09:00 AM
 * for every upcoming expiry date on the user's Park vehicles.
 */
export async function syncParkVehicleReminders(vehicles: ParkVehicle[]): Promise<void> {
  try {
    await ensureNotificationChannels();

    // Clear previous park reminders before rescheduling
    const existingIds = await notifee.getTriggerNotificationIds();
    const parkIds = existingIds.filter((id) => id.startsWith('park-'));
    await Promise.all(parkIds.map((id) => notifee.cancelTriggerNotification(id)));

    const now = Date.now();
    const fields: Array<{ key: keyof ParkVehicle; label: string }> = [
      { key: 'insurance_expires_at', label: 'Assurance automobile' },
      { key: 'technical_visit_expires_at', label: 'Visite technique' },
      { key: 'vignette_expires_at', label: 'Vignette automobile' },
      { key: 'next_oil_change_date', label: 'Vidange moteur' },
    ];

    for (const v of vehicles) {
      const vLabel = `${v.brand_name} ${v.model_name}`;
      for (const f of fields) {
        const raw = v[f.key];
        if (typeof raw !== 'string' || !raw) continue;

        const expiry = new Date(raw);
        if (Number.isNaN(expiry.getTime())) continue;
        expiry.setHours(9, 0, 0, 0);

        for (let daysBefore = 7; daysBefore >= 0; daysBefore--) {
          const triggerTs = expiry.getTime() - daysBefore * 86400000;
          if (triggerTs <= now + 5000) continue;

          const whenText =
            daysBefore === 0
              ? "expire aujourd'hui !"
              : daysBefore === 1
                ? 'expire demain (J-1) !'
                : `expire dans ${daysBefore} jours (J-${daysBefore})`;

          await notifee.createTriggerNotification(
            {
              id: `park-${v.id}-${String(f.key)}-d${daysBefore}`,
              title: `${f.label} — ${whenText}`,
              body: `${f.label} pour votre ${vLabel} (${v.plate_number || v.vehicle_code}) ${whenText}`,
              data: {
                type: 'park_expiry',
                park_vehicle_id: String(v.id),
                field: String(f.key),
              },
              android: {
                channelId: CHANNEL_PARK_ALERTS,
                pressAction: { id: 'default' },
              },
            },
            {
              type: TriggerType.TIMESTAMP,
              timestamp: triggerTs,
            },
          );
        }
      }
    }
  } catch {
    // ignore in test/headless mode
  }
}

export async function getEngagementPushEnabled(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(ENGAGEMENT_PREF_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export async function setEngagementPushEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(ENGAGEMENT_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
  await syncEngagementReminder(enabled);
  try {
    await userSpaceService.updatePushPreferences(enabled);
  } catch {
    // ignore if offline or logged out
  }
}

/**
 * Schedules a local re-engagement notification every 48 hours
 * when the user has enabled engagement offers.
 */
export async function syncEngagementReminder(enabled?: boolean): Promise<void> {
  try {
    await ensureNotificationChannels();
    const active = enabled ?? (await getEngagementPushEnabled());
    await notifee.cancelTriggerNotification(ENGAGEMENT_TRIGGER_ID).catch(() => {});

    if (!active) return;

    const nextTimestamp = Date.now() + 48 * 3600 * 1000;
    await notifee.createTriggerNotification(
      {
        id: ENGAGEMENT_TRIGGER_ID,
        title: 'Découvrez les nouveautés sur MboaAuto',
        body: 'De nouveaux véhicules et pièces vérifiés vous attendent au Cameroun. Trouvez votre prochaine voiture dès aujourd’hui !',
        data: { type: 'engagement' },
        android: {
          channelId: CHANNEL_ENGAGEMENT,
          pressAction: { id: 'default' },
        },
      },
      {
        type: TriggerType.TIMESTAMP,
        timestamp: nextTimestamp,
      },
    );
  } catch {
    // ignore
  }
}

function getFirebaseMessaging() {
  try {
    const mod = require('@react-native-firebase/messaging');
    return mod?.default ?? mod;
  } catch {
    return null;
  }
}

export async function registerFcmToken(): Promise<{ ok: boolean; reason?: string }> {
  const messaging = getFirebaseMessaging();
  if (!messaging) {
    return { ok: false, reason: 'Module @react-native-firebase/messaging indisponible' };
  }

  try {
    const instance = messaging();
    if (Platform.OS === 'ios' && typeof instance.registerDeviceForRemoteMessages === 'function') {
      await instance.registerDeviceForRemoteMessages();
    }
    const fcmToken: string = await instance.getToken();
    if (!fcmToken) {
      return { ok: false, reason: 'Token FCM vide retourné par Firebase' };
    }
    const engagementEnabled = await getEngagementPushEnabled();
    await userSpaceService.registerDeviceToken({
      token: fcmToken,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      engagement_enabled: engagementEnabled,
    });
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (__DEV__) {
      console.warn('[Push] registerFcmToken error:', msg);
    }
    return { ok: false, reason: msg };
  }
}

export function subscribeForegroundPush(onIncoming?: () => void): () => void {
  const messaging = getFirebaseMessaging();
  if (!messaging) return () => {};

  try {
    const instance = messaging();
    const unsubMsg = instance.onMessage(
      async (remoteMessage: {
        notification?: { title?: string; body?: string };
        data?: Record<string, string>;
      }) => {
        const title = remoteMessage.notification?.title || 'MboaAuto';
        const body = remoteMessage.notification?.body || '';
        const channel =
          remoteMessage.data?.type === 'engagement' ? CHANNEL_ENGAGEMENT : CHANNEL_PARK_ALERTS;
        if (body) {
          await displayLocalNotification(title, body, channel, remoteMessage.data);
        }
        onIncoming?.();
      },
    );

    const unsubRefresh = instance.onTokenRefresh(async (newToken: string) => {
      try {
        const engagementEnabled = await getEngagementPushEnabled();
        await userSpaceService.registerDeviceToken({
          token: newToken,
          platform: Platform.OS === 'ios' ? 'ios' : 'android',
          engagement_enabled: engagementEnabled,
        });
      } catch {
        // ignore
      }
    });

    return () => {
      unsubMsg();
      unsubRefresh();
    };
  } catch {
    return () => {};
  }
}
