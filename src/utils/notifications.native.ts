/**
 * Native scheduler for expo-notifications (iOS/Android only — Metro resolves
 * this file on native; web loads the no-op `notifications.ts`).
 *
 * Strategy: on any data/prefs change the hook cancels everything and
 * rebuilds a 14-day window of one-off DATE triggers (task reminders + note
 * nudges, from the shared `computeAlerts` rules), plus a single repeating
 * DAILY trigger for the digest. Delivery is approximate under Doze (no
 * SCHEDULE_EXACT_ALARM by design); Android 13+ needs a channel to exist
 * before the permission prompt, so `ensureChannels` runs at startup.
 *
 * Expo Go guard: importing `expo-notifications` inside Expo Go runs the
 * module's remote-push auto-registration side-effect, which logs a scary
 * ERROR (Android push was removed from Expo Go in SDK 53) even though this
 * app only schedules LOCAL notifications. So in Expo Go the module is never
 * imported and every call degrades to a no-op; a development build (or a
 * production binary) activates the real scheduler automatically.
 */
import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';
import { computeAlerts } from './alerts';
import type { AlertTap, PermissionStatus, ScheduleInput } from './notifications';

type NotificationsModule = typeof import('expo-notifications');

let Notifications: NotificationsModule | null = null;
try {
  if (!isRunningInExpoGo()) {
    // Lazy require keeps the module (and its push-token side-effect) out of
    // Expo Go bundles entirely.
    const mod = require('expo-notifications') as NotificationsModule;
    // Remote push is unused — stop server-registration attempts on the device.
    void mod.setAutoServerRegistrationEnabledAsync(false).catch(() => {});
    Notifications = mod;
  }
} catch {
  Notifications = null;
}

const CHANNELS = {
  reminders: 'reminders',
  nudges: 'nudges',
  digest: 'digest',
} as const;

/** Foreground presentation: show banner + list + sound, skip badge. */
export function initNotifications(): void {
  if (!Notifications) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Android channels (no-op elsewhere). Must exist before the Android 13 prompt. */
export async function ensureChannels(): Promise<void> {
  if (Platform.OS !== 'android' || !Notifications) return;
  await Notifications.setNotificationChannelAsync(CHANNELS.reminders, {
    name: 'Task reminders',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 150, 250],
  });
  await Notifications.setNotificationChannelAsync(CHANNELS.nudges, {
    name: 'Routine nudges',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  await Notifications.setNotificationChannelAsync(CHANNELS.digest, {
    name: 'Daily digest',
    importance: Notifications.AndroidImportance.LOW,
  });
}

const channelFor = (kind: string): string =>
  kind === 'task' ? CHANNELS.reminders : kind === 'note' ? CHANNELS.nudges : CHANNELS.digest;

/** Rebuild the OS schedule from the current snapshot (idempotent). */
export async function resyncSchedule(input: ScheduleInput): Promise<void> {
  if (!Notifications) return;
  const { tasks, notes, prefs, windowDays = 14 } = input;

  await ensureChannels();

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Cancellation must never break the UI — scheduling just won't be fresh.
  }

  const status = await Notifications.getPermissionsAsync();
  const allowed =
    status.granted || status.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
  if (!allowed) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const alerts = computeAlerts(tasks, notes, prefs, today, windowDays).filter(
    (a) => a.kind !== 'digest', // digest is scheduled below as a repeating trigger
  );

  for (const a of alerts) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: a.title,
          body: a.body,
          data: { type: a.kind, taskId: a.taskId ?? null, noteId: a.noteId ?? null, dateK: a.dateK },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: a.at,
          channelId: channelFor(a.kind),
        },
      });
    } catch {
      // One bad entry must not kill the rest of the rebuild.
    }
  }

  if (prefs.dailyDigest) {
    const [h, m] = prefs.digestTime.split(':').map(Number);
    if (Number.isFinite(h) && h >= 0 && h < 24 && Number.isFinite(m) && m >= 0 && m < 60) {
      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Your day, in one glance ☀️',
            body: 'Open the app to see today’s plan and routines.',
            data: { type: 'digest', taskId: null, noteId: null, dateK: null },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: h,
            minute: m,
            channelId: CHANNELS.digest,
          },
        });
      } catch {
        // Same as above — never break the UI.
      }
    }
  }
}

const mapStatus = (s: { granted: boolean; status: string }): PermissionStatus =>
  s.granted ? 'granted' : s.status === 'undetermined' ? 'undetermined' : 'denied';

/** Prompt for OS notification permission (channel first on Android 13). */
export async function requestPermission(): Promise<PermissionStatus> {
  if (!Notifications) return 'undetermined';
  await ensureChannels();
  const result = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: true, allowSound: true },
  });
  return mapStatus(result);
}

/** Current OS permission status (no user-facing prompt). */
export async function getPermissionStatus(): Promise<PermissionStatus> {
  if (!Notifications) return 'undetermined';
  return mapStatus(await Notifications.getPermissionsAsync());
}

const toTap = (data: unknown): AlertTap | null => {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  return {
    type: String(d.type ?? ''),
    taskId: typeof d.taskId === 'string' ? d.taskId : null,
    noteId: typeof d.noteId === 'string' ? d.noteId : null,
    dateK: typeof d.dateK === 'string' ? d.dateK : null,
  };
};

/** Last notification the user tapped (cold-start deep link). */
export async function getLastTap(): Promise<AlertTap | null> {
  if (!Notifications) return null;
  const response = await Notifications.getLastNotificationResponseAsync();
  return response ? toTap(response.notification.request.content.data) : null;
}

/** Subscribe to notification taps; returns an unsubscribe function. */
export function onNotificationTap(cb: (tap: AlertTap) => void): () => void {
  if (!Notifications) return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    const tap = toTap(response.notification.request.content.data);
    if (tap) cb(tap);
  });
  return () => sub.remove();
}
