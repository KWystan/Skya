/**
 * Notification lifecycle, mounted once inside <AppStateProvider>:
 * - init the expo-notifications handler + Android channels on launch;
 * - rebuild the OS schedule whenever tasks / notes / notification prefs
 *   change (debounced) or the app returns to the foreground — the window is
 *   recalculated from the same pure rules as the Alerts screen;
 * - prompt for OS permission the first time the user actually enables
 *   notifications (toggle on, or a task saved with a reminder);
 * - route notification taps: task tap → open that task's editor, otherwise
 *   jump the home screen to the alert's date.
 */
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useRouter } from 'expo-router';
import {
  getLastTap,
  initNotifications,
  onNotificationTap,
  requestPermission,
  resyncSchedule,
} from '@/utils/notifications';
import { useAppState } from './use-app-state';

export function useNotifications() {
  const { tasks, notes, notifications, showToast, openEditTask, selectDate } = useAppState();
  const router = useRouter();

  // Latest snapshot for the foreground resync + tap handlers (avoids stale closures).
  const snap = useRef({ tasks, notes, prefs: notifications });
  snap.current = { tasks, notes, prefs: notifications };

  const wantsNotifications =
    notifications.taskReminders ||
    notifications.noteNudges ||
    notifications.dailyDigest ||
    tasks.some((t) => t.reminder);
  const wantedBefore = useRef(false);
  const prompted = useRef(false);

  // Startup: handler + channels, foreground resync, tap routing.
  useEffect(() => {
    initNotifications();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        resyncSchedule({ ...snap.current, windowDays: 14 });
      }
    });

    const handleTap = (tap: { type: string; taskId: string | null; dateK: string | null }) => {
      if (tap.type === 'task' && tap.taskId) {
        const task = snap.current.tasks.find((t) => t.id === tap.taskId);
        if (task) {
          openEditTask(task);
          return;
        }
      }
      const k = tap.dateK && /^\d{4}-\d{2}-\d{2}$/.test(tap.dateK) ? tap.dateK : null;
      if (k) selectDate(k);
      router.push('/');
    };
    const unsubscribe = onNotificationTap(handleTap);
    getLastTap().then((tap) => {
      if (tap) handleTap(tap);
    });

    return () => {
      sub.remove();
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced rebuild whenever data or prefs change.
  useEffect(() => {
    const t = setTimeout(() => {
      resyncSchedule({ tasks, notes, prefs: notifications, windowDays: 14 });
    }, 400);
    return () => clearTimeout(t);
  }, [tasks, notes, notifications]);

  // First-enable permission prompt (once per launch).
  useEffect(() => {
    if (wantsNotifications && !wantedBefore.current && !prompted.current) {
      prompted.current = true;
      requestPermission().then((status) => {
        if (status === 'denied') {
          showToast('Notifications are off — enable them in Settings 🔕');
        }
      });
    }
    wantedBefore.current = wantsNotifications;
  }, [wantsNotifications, showToast]);
}

/** Mount point — renders nothing, just runs the notification lifecycle. */
export function NotificationsSync() {
  useNotifications();
  return null;
}
