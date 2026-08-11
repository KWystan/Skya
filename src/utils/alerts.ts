/**
 * Pure alert computation shared by the OS notification scheduler and the
 * in-app Alerts screen — both derive from the same rules so the in-app list
 * always matches what was scheduled.
 *
 * Rules (confirmed product choices):
 * - Task reminders fire once per task occurrence at `time − leadTime`,
 *   gated by the `taskReminders` master toggle, skipped when the task is
 *   done, the delivery is in the past, or the delivery time falls inside the
 *   quiet-hours window (skip — not bumped).
 * - Note nudges fire at the note's time on days its repeat matches, gated by
 *   `noteNudges`, with the same quiet-hours / past checks.
 * - The daily digest is scheduled by the native module as a repeating DAILY
 *   trigger and included here (gated by `dailyDigest`) only so the Alerts
 *   screen can list it.
 */
import { type Note, type Task } from './events';
import { noteMatches, occursOn } from './events';
import { type NotificationPrefs } from './settings';
import { addDays, keyOf, timeLabel12 } from './date';

/** Minutes before the task time a reminder fires, per lead-time chip. */
export const LEAD_TIME_MINUTES: Record<NotificationPrefs['leadTime'], number> = {
  'same-day': 0,
  '15m': 15,
  '30m': 30,
  '1h': 60,
  '1d': 1440,
};

/* ── Daily digest standard time ──────────────────────────────────────────────
 * Fixed rule (no per-user setting): the digest fires at 5:00 AM by default —
 * but when the day has a schedule at 5:00 AM or earlier, it fires 2 hours
 * before the earliest such task, so the briefing always lands ahead of the
 * day's first commitment instead of after it.
 */
export const DIGEST_DEFAULT_MIN = 5 * 60; // 5:00 AM
export const DIGEST_LEAD_MIN = 2 * 60; // fire 2h before early schedules

/** Digest minute-of-day for a given date: 05:00, or earliest task ≤ 5 AM − 2h. */
export function digestTimeFor(day: Date, tasks: Task[]): number {
  const k = keyOf(day);
  let earliest: number | undefined;
  for (const t of tasks) {
    if (!t.time) continue;
    const occurs = t.repeat && t.repeat.freq !== 'none' ? occursOn(t.repeat, t.start, k) : t.start === k;
    if (!occurs) continue;
    const m = minutesOf(t.time);
    if (m === null || m > DIGEST_DEFAULT_MIN) continue; // only ≤ 5 AM schedules matter
    if (earliest === undefined || m < earliest) earliest = m;
  }
  return earliest !== undefined ? Math.max(0, earliest - DIGEST_LEAD_MIN) : DIGEST_DEFAULT_MIN;
}

export type AlertKind = 'task' | 'note' | 'digest';

export interface Alert {
  /** Stable id — `task:<taskId>:<dateK>` / `note:<noteId>:<dateK>` / `digest:<dateK>`. */
  id: string;
  kind: AlertKind;
  title: string;
  body: string;
  /** Delivery date (lead time already applied). */
  at: Date;
  /** Source task id (canonical, without any `#date` suffix). */
  taskId?: string;
  /** Source note id. */
  noteId?: string;
  /** The day the alert belongs to (`YYYY-MM-DD`). */
  dateK: string;
}

/** `"HH:MM"` → minutes since midnight; null when malformed. */
export function minutesOf(hhmm: string): number | null {
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h) || h < 0 || h > 23) return null;
  const mm = Number.isFinite(m) && m >= 0 && m < 60 ? m : 0;
  return h * 60 + mm;
}

/** Whether a minute-of-day falls inside the quiet window (may cross midnight). */
export function inQuietHours(min: number, prefs: NotificationPrefs): boolean {
  const qh = prefs.quietHours;
  if (!qh.enabled) return false;
  const s = minutesOf(qh.start);
  const e = minutesOf(qh.end);
  if (s === null || e === null || s === e) return false;
  if (s < e) return min >= s && min < e;
  return min >= s || min < e; // window crosses midnight
}

/** "15 min" / "1 hour" / "Tomorrow" label for a lead-time minute count. */
export function leadLabel(min: number): string {
  if (min <= 0) return 'now';
  if (min >= 1440) return 'tomorrow';
  if (min % 60 === 0) {
    const h = min / 60;
    return h === 1 ? '1 hour' : `${h} hours`;
  }
  return `${min} min`;
}

/** "HH:MM" from a Date (local time). */
export function fmtHM(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Every alert that would fire in the `windowDays` starting at `today` (a
 * midnight-anchored Date). `includePast` keeps already-elapsed deliveries for
 * the Alerts screen ("Earlier today"); the scheduler always drops them.
 */
export function computeAlerts(
  tasks: Task[],
  notes: Note[],
  prefs: NotificationPrefs,
  today: Date,
  windowDays: number,
  opts: { includePast?: boolean } = {},
): Alert[] {
  const now = Date.now();
  const leadMin = LEAD_TIME_MINUTES[prefs.leadTime];
  const out: Alert[] = [];

  for (let i = 0; i < windowDays; i++) {
    const day = addDays(today, i);
    const k = keyOf(day);
    const dayStart = day.getTime();

    if (prefs.taskReminders) {
      for (const t of tasks) {
        if (!t.reminder || !t.time) continue;
        const occurs =
          t.repeat && t.repeat.freq !== 'none' ? occursOn(t.repeat, t.start, k) : t.start === k;
        if (!occurs) continue;
        if (t.doneOn.includes(k)) continue; // completed on this occurrence
        const tMin = minutesOf(t.time);
        if (tMin === null) continue;
        const at = new Date(dayStart + (tMin - leadMin) * 60_000);
        if (!opts.includePast && at.getTime() <= now) continue;
        if (inQuietHours(at.getHours() * 60 + at.getMinutes(), prefs)) continue;
        out.push({
          id: `task:${t.id}:${k}`,
          kind: 'task',
          title: t.title,
          body: `Starts ${timeLabel12(t.time)} · ${leadLabel(leadMin)}`,
          at,
          taskId: t.id.split('#')[0],
          dateK: k,
        });
      }
    }

    if (prefs.noteNudges) {
      for (const n of notes) {
        if (!n.time || !noteMatches(n, day)) continue;
        const nMin = minutesOf(n.time);
        if (nMin === null) continue;
        const at = new Date(dayStart + nMin * 60_000);
        if (!opts.includePast && at.getTime() <= now) continue;
        if (inQuietHours(at.getHours() * 60 + at.getMinutes(), prefs)) continue;
        out.push({
          id: `note:${n.id}:${k}`,
          kind: 'note',
          title: n.title,
          body: `Routine due at ${timeLabel12(n.time)} ${n.emoji}`,
          at,
          noteId: n.id,
          dateK: k,
        });
      }
    }
    if (prefs.dailyDigest) {
      // Per-day digest: 5:00 AM, or 2h before the earliest ≤ 5 AM schedule.
      const dMin = digestTimeFor(day, tasks);
      const at = new Date(dayStart + dMin * 60_000);
      out.push({
        id: `digest:${k}`,
        kind: 'digest',
        title: 'Your day, in one glance ☀️',
        body: 'Open the app to see today’s plan and routines.',
        at,
        dateK: k,
      });
    }
  }

  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}
