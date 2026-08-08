/**
 * Profile & settings domain: account identity (name / avatar / status) and
 * notification preferences. All state lives in the AppState singleton and
 * persists to the local SQLite DB via @/utils/db (see use-app-state).
 */

/* ── Account identity ─────────────────────────────────────────────────────── */

import type { ThemeId } from './theme';

export interface ProfileSettings {
  /** Display name shown in the home greeting. */
  name: string;
  /** Avatar emoji; empty string falls back to the name's initial. */
  avatar: string;
  /** Status badge text shown in the calendar header; empty = hidden. */
  status: string;
}

/**
 * Avatar options for the picker. The empty entry renders as the "initial
 * letter" tile — the branded-gradient fallback (matches the prototype header).
 */
export const AVATAR_OPTIONS = [
  '', '🧑🚀', '🦊', '🐼', '🦋', '🌟', '🌈', '🍀', '⚡', '🎧', '🌻', '🐱', '🍄',
] as const;

/**
 * Status options for the calendar-header badge. `id` is stored verbatim in
 * `profile.status`; the empty id hides the badge. `dot` tints the badge bullet.
 */
export const STATUS_OPTIONS = [
  { id: '', label: 'None — hide badge', dot: 'bg-slate-300' },
  { id: 'Available', label: 'Available', dot: 'bg-emerald-400' },
  { id: 'Focusing', label: 'Focusing', dot: 'bg-emerald-400' },
  { id: 'Busy', label: 'Busy', dot: 'bg-emerald-400' },
  { id: 'Away', label: 'Away', dot: 'bg-amber-500' },
] as const;

/* ── Notifications ────────────────────────────────────────────────────────── */

export interface QuietHours {
  enabled: boolean;
  /** `"HH:MM"` 24h quiet-hours window. */
  start: string;
  end: string;
}

export const LEAD_TIME_OPTIONS = [
  { id: 'same-day', label: 'Same day' },
  { id: '15m', label: '15 min' },
  { id: '30m', label: '30 min' },
  { id: '1h', label: '1 hour' },
  { id: '1d', label: '1 day' },
] as const;

export type LeadTime = (typeof LEAD_TIME_OPTIONS)[number]['id'];

export interface NotificationPrefs {
  dailyDigest: boolean;
  taskReminders: boolean;
  noteNudges: boolean;
  quietHours: QuietHours;
  /** Reminder lead-time chip id. */
  leadTime: LeadTime;
}

/* ── Defaults ─────────────────────────────────────────────────────────────── */

export const DEFAULT_PROFILE: ProfileSettings = {
  name: 'Maya Skye',
  avatar: '',
  status: '',
};

export const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  dailyDigest: false,
  taskReminders: true,
  noteNudges: true,
  quietHours: { enabled: false, start: '22:00', end: '07:00' },
  leadTime: '30m',
};

/** Default theme id — the Sky palette is the app's default look. */
export const DEFAULT_THEME: ThemeId = 'sky';
