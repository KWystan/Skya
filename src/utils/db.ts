/**
 * Local persistence for app data (tasks, notes, templates, custom categories,
 * profile, notifications). The real implementation lives in
 * `db.native.ts` (expo-sqlite); this base module is what Metro resolves on web
 * and what tsc typechecks, so it must export the same surface as a no-op —
 * keeping expo-sqlite out of the web bundle entirely.
 */
import {
  DEFAULT_NOTIFICATIONS,
  DEFAULT_PROFILE,
  DEFAULT_SYNC,
  DEFAULT_THEME,
  type NotificationPrefs,
  type ProfileSettings,
  type SyncMeta,
} from './settings';
import { type CustomCategory, type Note, type Task, type TaskTemplate } from './events';
import type { ThemeId } from './theme';

/** Everything the app persists — mirrors the data slices of AppState. */
export interface Snapshot {
  tasks: Task[];
  notes: Note[];
  templates: TaskTemplate[];
  customCategories: CustomCategory[];
  profile: ProfileSettings;
  notifications: NotificationPrefs;
  /** Active theme id (`sky` | `classic`). */
  theme: ThemeId;
  /** Custom background image URI (file in the documents dir); null = none. */
  background: string | null;
  /** Cloud-sync bookkeeping (last successful sync time). */
  sync: SyncMeta;
}

/** `hydrateAll()` result: the persisted snapshot plus the next free id counters. */
export interface Hydrated extends Snapshot {
  /** Next value for the shared `u/n/t/b` id counter (tasks, notes, templates, blocks). */
  uidNext: number;
  /** Next value for the `c{n}` custom-category id counter. */
  catNext: number;
}

/** Web no-op: state stays in-memory (nothing to read from). */
export function hydrateAll(): Hydrated {
  return {
    tasks: [],
    notes: [],
    templates: [],
    customCategories: [],
    profile: DEFAULT_PROFILE,
    notifications: DEFAULT_NOTIFICATIONS,
    theme: DEFAULT_THEME,
    background: null,
    sync: DEFAULT_SYNC,
    uidNext: 1,
    catNext: 1,
  };
}

/** Web no-op: nothing to write. */
export function persistAll(_s: Snapshot): void {}
