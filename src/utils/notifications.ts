/**
 * Notification scheduling surface. The real implementation lives in
 * `notifications.native.ts` (expo-notifications); this base module is what
 * Metro resolves on web and what tsc typechecks — it exports the same surface
 * as a no-op so expo-notifications never enters the web bundle.
 */
import type { Note, Task } from './events';
import type { NotificationPrefs } from './settings';

export interface ScheduleInput {
  tasks: Task[];
  notes: Note[];
  prefs: NotificationPrefs;
  /** Scheduling window in days from today (default 14). */
  windowDays?: number;
}

export interface AlertTap {
  type: string;
  taskId: string | null;
  noteId: string | null;
  dateK: string | null;
}

export type PermissionStatus = 'granted' | 'denied' | 'undetermined';

/** One-time startup: foreground presentation handler + Android channels. */
export function initNotifications(): void {}

/** Rebuild the OS schedule from the current snapshot. */
export function resyncSchedule(_input: ScheduleInput): Promise<void> {
  return Promise.resolve();
}

/** Prompt for OS notification permission. */
export function requestPermission(): Promise<PermissionStatus> {
  return Promise.resolve('denied');
}

/** Current OS permission status (no user-facing prompt). */
export function getPermissionStatus(): Promise<PermissionStatus> {
  return Promise.resolve('denied');
}

/** Last notification the user tapped (cold-start deep link). */
export function getLastTap(): Promise<AlertTap | null> {
  return Promise.resolve(null);
}

/** Subscribe to notification taps; returns an unsubscribe function. */
export function onNotificationTap(_cb: (tap: AlertTap) => void): () => void {
  return () => {};
}
