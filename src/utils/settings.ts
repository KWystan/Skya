/**
 * Profile & settings domain: account identity (name / avatar) and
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
}

/**
 * Avatar options for the picker. The empty entry renders as the "initial
 * letter" tile — the branded-gradient fallback (matches the prototype header).
 */
export const AVATAR_OPTIONS = [
  '', '🧑🚀', '🦊', '🐼', '🦋', '🌟', '🌈', '🍀', '⚡', '🎧', '🌻', '🐱', '🍄',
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
  /** `"HH:MM"` 24h time the daily digest fires. */
  digestTime: string;
}

/* ── Defaults ─────────────────────────────────────────────────────────────── */

/** Default profile — a guest: empty name and avatar. Users set their own. */
export const DEFAULT_PROFILE: ProfileSettings = {
  name: '',
  avatar: '',
};

export const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  dailyDigest: false,
  taskReminders: true,
  noteNudges: true,
  quietHours: { enabled: false, start: '22:00', end: '07:00' },
  leadTime: '30m',
  digestTime: '08:00',
};

/* ── Cloud sync metadata ─────────────────────────────────────────────────── */

export interface SyncMeta {
  /** Epoch ms of the last successful cloud write/read; null = never synced. */
  syncedAt: number | null;
}

export const DEFAULT_SYNC: SyncMeta = { syncedAt: null };

/** Default theme id — the Sky palette is the app's default look. */
export const DEFAULT_THEME: ThemeId = 'sky';
