/**
 * SQLite persistence via expo-sqlite (native only — Metro resolves this file on
 * iOS/Android; web loads the no-op `db.ts` instead, so expo-sqlite never enters
 * the web bundle). All data lives in one small `app.db`. Nested objects are
 * stored as JSON-string columns; every state change rewrites a full snapshot in
 * one transaction (data is tiny, so this is sub-ms on device).
 */
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import {
  DEFAULT_NOTIFICATIONS,
  DEFAULT_PROFILE,
  DEFAULT_SYNC,
  DEFAULT_THEME,
  type NotificationPrefs,
  type ProfileSettings,
  type SyncMeta,
} from './settings';
import { THEME_IDS, type ThemeId } from './theme';
import {
  type CustomCategory,
  type Note,
  type Priority,
  type RepeatRule,
  type Subtask,
  type Task,
  type TaskTemplate,
} from './events';
import type { Hydrated, Snapshot } from './db';

const DB_NAME = 'app.db';

/** Row shapes returned by SQLite (NULL columns surface as `null`). */
interface TaskRow {
  id: string;
  title: string;
  cat: string;
  start: string;
  end: string;
  priority: string;
  done: number;
  doneOn: string | null;
  time: string | null;
  duration: number | null;
  reminder: number;
  repeat: string | null;
  planOf: string | null;
  mark: string | null;
  mood: string | null;
  num: number | null;
  note: string | null;
  subs: string | null;
}
interface NoteRow {
  id: string;
  title: string;
  emoji: string;
  repeat: string;
  days: string;
  time: string | null;
  doneOn: string;
  cat: string | null;
  priority: string | null;
}
interface TemplateRow {
  id: string;
  title: string;
  emoji: string;
  cat: string;
  priority: string;
  time: string | null;
}
interface CategoryRow {
  id: string;
  label: string;
  tone: string;
}

/**
 * One entry per schema version, keyed by `PRAGMA user_version`. Future schema
 * changes append an entry (run once, in order) instead of editing this one.
 */
const MIGRATIONS: Array<(db: SQLiteDatabase) => void> = [
  (db) => {
    db.execSync(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        cat TEXT NOT NULL,
        start TEXT NOT NULL,
        end TEXT NOT NULL,
        priority TEXT NOT NULL,
        done INTEGER NOT NULL DEFAULT 0,
        time TEXT,
        reminder INTEGER NOT NULL DEFAULT 0,
        repeat TEXT,
        planOf TEXT
      );
      CREATE TABLE IF NOT EXISTS notes (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        emoji TEXT NOT NULL,
        repeat TEXT NOT NULL,
        days TEXT NOT NULL,
        time TEXT,
        doneOn TEXT NOT NULL,
        cat TEXT,
        priority TEXT
      );
      CREATE TABLE IF NOT EXISTS templates (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        emoji TEXT NOT NULL,
        cat TEXT NOT NULL,
        priority TEXT NOT NULL,
        time TEXT
      );
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY NOT NULL,
        label TEXT NOT NULL,
        tone TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);
  },
  // v1 → v2: tasks gained `duration`. Kept out of the v0 CREATE TABLE so this
  // ALTER is the single source of truth for both fresh and existing installs.
  (db) => {
    db.execSync('ALTER TABLE tasks ADD COLUMN duration INTEGER;');
  },
  // v2 → v3: tasks gained the row "mark" (mark type + mood emoji + pie-fill
  // progress, stored in the `num` column).
  (db) => {
    db.execSync('ALTER TABLE tasks ADD COLUMN mark TEXT;');
    db.execSync('ALTER TABLE tasks ADD COLUMN mood TEXT;');
    db.execSync('ALTER TABLE tasks ADD COLUMN num INTEGER;');
  },
  // v3 → v4: tasks gained the detail-modal extras — `note` (special note) and
  // `totalTime` (accumulated timer seconds across sessions).
  (db) => {
    db.execSync('ALTER TABLE tasks ADD COLUMN note TEXT;');
    db.execSync('ALTER TABLE tasks ADD COLUMN totalTime INTEGER;');
  },
  // v4 → v5: tasks gained the subtask checklist (`subs` — JSON array).
  (db) => {
    db.execSync('ALTER TABLE tasks ADD COLUMN subs TEXT;');
  },
  // v5 → v6: task completion became PER DAY (`doneOn` JSON keys). The legacy
  // `done` flag migrates to "done on its start date".
  (db) => {
    db.execSync('ALTER TABLE tasks ADD COLUMN doneOn TEXT;');
    db.execSync(`UPDATE tasks SET doneOn = '["' || start || '"]' WHERE done = 1;`);
  },
];

let db: SQLiteDatabase | null = null;

/** Open the database once and run any pending migrations. Null on failure. */
function getDb(): SQLiteDatabase | null {
  if (db) return db;
  try {
    const opened = openDatabaseSync(DB_NAME);
    const row = opened.getFirstSync<{ user_version: number }>('PRAGMA user_version') ?? { user_version: 0 };
    let v = row.user_version ?? 0;
    while (v < MIGRATIONS.length) {
      MIGRATIONS[v](opened);
      v += 1;
      opened.execSync(`PRAGMA user_version = ${v}`);
    }
    db = opened;
  } catch {
    db = null; // A corrupt/unopenable DB must never crash the app.
  }
  return db;
}

/* ── Row ↔ object mappers ─────────────────────────────────────────────────── */

const parseJson = <T>(json: string | null): T | undefined => (json ? (JSON.parse(json) as T) : undefined);
const parseArr = <T>(json: string): T[] => (json ? (JSON.parse(json) as T[]) : []);

const rowToTask = (r: TaskRow): Task => ({
  id: r.id,
  title: r.title,
  cat: r.cat,
  start: r.start,
  end: r.end,
  priority: r.priority as Priority,
  // Pre-v6 rows carry completion in the legacy `done` flag → done on start.
  doneOn: r.doneOn ? parseArr<string>(r.doneOn) : r.done ? [r.start] : [],
  time: r.time ?? undefined,
  duration: r.duration ?? undefined,
  reminder: !!r.reminder,
  repeat: parseJson<RepeatRule>(r.repeat),
  planOf: r.planOf ?? undefined,
  mark: (r.mark as Task['mark']) ?? undefined,
  mood: r.mood ?? undefined,
  progress: r.num ?? undefined,
  note: r.note ?? undefined,
  subs: r.subs ? parseArr<Subtask>(r.subs) : undefined,
});

const rowToNote = (r: NoteRow): Note => ({
  id: r.id,
  title: r.title,
  emoji: r.emoji,
  repeat: r.repeat as Note['repeat'],
  days: parseArr<number>(r.days),
  time: r.time ?? null,
  doneOn: parseArr<string>(r.doneOn),
  cat: r.cat ?? undefined,
  priority: r.priority ? (r.priority as Priority) : undefined,
});

const rowToTemplate = (r: TemplateRow): TaskTemplate => ({
  id: r.id,
  title: r.title,
  emoji: r.emoji,
  cat: r.cat,
  priority: r.priority as Priority,
  time: r.time ?? null,
});

const rowToCategory = (r: CategoryRow): CustomCategory => ({
  id: r.id,
  label: r.label,
  tone: r.tone as CustomCategory['tone'],
});

/* ── Id-counter seeding ───────────────────────────────────────────────────── */

/** Largest `[untb]<n>-` prefix across task/note/template ids. */
function nextUid(tasks: Task[], notes: Note[], templates: TaskTemplate[]): number {
  let max = 0;
  const bump = (id: string) => {
    const m = /^[untb](\d+)-/.exec(id);
    if (m) max = Math.max(max, Number(m[1]));
  };
  for (const t of tasks) bump(t.id);
  for (const n of notes) bump(n.id);
  for (const t of templates) bump(t.id);
  return max + 1;
}

/** Largest bare `c<n>` custom-category id (no dash — a different pattern). */
function nextCat(cats: CustomCategory[]): number {
  let max = 0;
  for (const c of cats) {
    const m = /^c(\d+)$/.exec(c.id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return max + 1;
}

/* ── Public API ───────────────────────────────────────────────────────────── */

/** Load every persisted slice plus the next free id counters. */
export function hydrateAll(): Hydrated {
  const empty = (): Hydrated => ({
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
  });
  const database = getDb();
  if (!database) return empty();

  try {
    const tasks = database.getAllSync<TaskRow>('SELECT * FROM tasks ORDER BY rowid');
    const notes = database.getAllSync<NoteRow>('SELECT * FROM notes ORDER BY rowid');
    const templates = database.getAllSync<TemplateRow>('SELECT * FROM templates ORDER BY rowid');
    const customCategories = database.getAllSync<CategoryRow>('SELECT * FROM categories ORDER BY rowid');
    const profileRow = database.getFirstSync<{ value: string }>("SELECT value FROM settings WHERE key = 'profile'");
    const notifRow = database.getFirstSync<{ value: string }>("SELECT value FROM settings WHERE key = 'notifications'");
    const themeRow = database.getFirstSync<{ value: string }>("SELECT value FROM settings WHERE key = 'theme'");
    const bgRow = database.getFirstSync<{ value: string }>("SELECT value FROM settings WHERE key = 'background'");
    const syncRow = database.getFirstSync<{ value: string }>("SELECT value FROM settings WHERE key = 'sync'");

    const hydratedTasks = tasks.map(rowToTask);
    const hydratedNotes = notes.map(rowToNote);
    const hydratedTemplates = templates.map(rowToTemplate);
    const hydratedCats = customCategories.map(rowToCategory);

    return {
      tasks: hydratedTasks,
      notes: hydratedNotes,
      templates: hydratedTemplates,
      customCategories: hydratedCats,
      // Legacy cleanup: early installs persisted the placeholder name
      // "Maya Skye" — treat it as an unset (guest) profile.
      profile:
        profileRow && JSON.parse(profileRow.value).name !== 'Maya Skye'
          ? (JSON.parse(profileRow.value) as ProfileSettings)
          : DEFAULT_PROFILE,
      notifications: notifRow ? (JSON.parse(notifRow.value) as NotificationPrefs) : DEFAULT_NOTIFICATIONS,
      theme: themeRow && (THEME_IDS as readonly string[]).includes(themeRow.value) ? (themeRow.value as ThemeId) : DEFAULT_THEME,
      background: bgRow && bgRow.value ? bgRow.value : null,
      sync: syncRow ? (JSON.parse(syncRow.value) as SyncMeta) : DEFAULT_SYNC,
      uidNext: nextUid(hydratedTasks, hydratedNotes, hydratedTemplates),
      catNext: nextCat(hydratedCats),
    };
  } catch {
    return empty();
  }
}

/**
 * Rewrite the whole snapshot in one transaction. Full-slice replace (instead of
 * per-row upsert) also removes rows deleted in-app and preserves insert order.
 */
export function persistAll(s: Snapshot): void {
  const database = getDb();
  if (!database) return;
  try {
    database.withTransactionSync(() => {
      database.execSync('DELETE FROM tasks');
      for (const t of s.tasks) {
        database.runSync(
          'INSERT INTO tasks (id, title, cat, start, end, priority, done, doneOn, time, duration, reminder, repeat, planOf, mark, mood, num, note, subs) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          t.id,
          t.title,
          t.cat,
          t.start,
          t.end,
          t.priority,
          t.doneOn.length > 0 ? 1 : 0,
          t.doneOn.length > 0 ? JSON.stringify(t.doneOn) : null,
          t.time ?? null,
          t.duration ?? null,
          t.reminder ? 1 : 0,
          t.repeat ? JSON.stringify(t.repeat) : null,
          t.planOf ?? null,
          t.mark ?? null,
          t.mood ?? null,
          t.progress ?? null,
          t.note ?? null,
          t.subs && t.subs.length > 0 ? JSON.stringify(t.subs) : null,
        );
      }

      database.execSync('DELETE FROM notes');
      for (const n of s.notes) {
        database.runSync(
          'INSERT INTO notes (id, title, emoji, repeat, days, time, doneOn, cat, priority) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          n.id,
          n.title,
          n.emoji,
          n.repeat,
          JSON.stringify(n.days),
          n.time ?? null,
          JSON.stringify(n.doneOn),
          n.cat ?? null,
          n.priority ?? null,
        );
      }

      database.execSync('DELETE FROM templates');
      for (const t of s.templates) {
        database.runSync(
          'INSERT INTO templates (id, title, emoji, cat, priority, time) VALUES (?, ?, ?, ?, ?, ?)',
          t.id,
          t.title,
          t.emoji,
          t.cat,
          t.priority,
          t.time ?? null,
        );
      }

      database.execSync('DELETE FROM categories');
      for (const c of s.customCategories) {
        database.runSync('INSERT INTO categories (id, label, tone) VALUES (?, ?, ?)', c.id, c.label, c.tone);
      }

      database.execSync('DELETE FROM settings');
      database.runSync('INSERT INTO settings (key, value) VALUES (?, ?)', 'profile', JSON.stringify(s.profile));
      database.runSync('INSERT INTO settings (key, value) VALUES (?, ?)', 'notifications', JSON.stringify(s.notifications));
      database.runSync('INSERT INTO settings (key, value) VALUES (?, ?)', 'theme', s.theme);
      database.runSync('INSERT INTO settings (key, value) VALUES (?, ?)', 'background', s.background ?? '');
      database.runSync('INSERT INTO settings (key, value) VALUES (?, ?)', 'sync', JSON.stringify(s.sync));
    });
  } catch {
    // Persistence failures must never break the UI — state stays in memory.
  }
}
