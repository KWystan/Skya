/**
 * Task / note / template domain model: base + user-created categories, repeat
 * rules, priority meta and pure recurrence helpers. No mock data — the app
 * starts empty at real "today".
 */
import type { IconName } from '@/components/icon';
import { DOW, daysBetween, MONTHS, parseKey } from './date';

/* ── Categories ──────────────────────────────────────────────────────────── */

/**
 * Base categories are fixed ids; user-created custom categories get generated
 * ids (`c1`, `c2`, …). `none` is the "no category" option.
 */
export type Category = string;

export const BASE_CATEGORY_IDS = ['none', 'work', 'personal', 'school', 'wishlist', 'birthday'] as const;

/** Entry in the category picker / filter menu. */
export interface CategoryOption {
  id: string;
  label: string;
  icon: IconName;
  dot: string;
}

/** Tailwind classes used to render a category across the UI. */
export interface CatStyle {
  label: string;
  icon: IconName;
  bar: string;   // solid vertical rail / event bar
  dot: string;   // small calendar dot
  chip: string;  // pill (activity chip, agenda emoji tile)
  ring: string;  // border color for the selected sheet chip
}

/**
 * Work uses the brand blue; the other base categories keep distinct semantic
 * hues (slate/violet/emerald/rose/amber) so categories stay distinguishable —
 * these are functional accents, not additional blue shades.
 */
export const BASE_CAT_STYLE: Record<string, CatStyle> = {
  none: {
    label: 'No category', icon: 'tag',
    bar: 'bg-slate-400', dot: 'bg-slate-400',
    chip: 'bg-slate-100 text-slate-600', ring: 'border-slate-400',
  },
  work: {
    label: 'Work', icon: 'briefcase',
    bar: 'bg-brand-500', dot: 'bg-brand-500',
    chip: 'bg-brand-50 text-brand-900', ring: 'border-brand-500',
  },
  personal: {
    label: 'Personal', icon: 'heart',
    bar: 'bg-violet-400', dot: 'bg-violet-400',
    chip: 'bg-violet-100 text-violet-600', ring: 'border-violet-400',
  },
  school: {
    label: 'School', icon: 'graduation-cap',
    bar: 'bg-emerald-400', dot: 'bg-emerald-400',
    chip: 'bg-emerald-100 text-emerald-600', ring: 'border-emerald-400',
  },
  wishlist: {
    label: 'Wishlist', icon: 'gift',
    bar: 'bg-rose-400', dot: 'bg-rose-400',
    chip: 'bg-rose-100 text-rose-600', ring: 'border-rose-400',
  },
  birthday: {
    label: 'Birthday', icon: 'star',
    bar: 'bg-amber-400', dot: 'bg-amber-400',
    chip: 'bg-amber-100 text-amber-600', ring: 'border-amber-400',
  },
};

/** Base categories as options, in picker/filter order. */
export const BASE_CATEGORIES: CategoryOption[] = BASE_CATEGORY_IDS.map((id) => ({
  id,
  label: BASE_CAT_STYLE[id].label,
  icon: BASE_CAT_STYLE[id].icon,
  dot: BASE_CAT_STYLE[id].dot,
}));

/* ── Custom categories ───────────────────────────────────────────────────── */

export type CatTone = 'teal' | 'orange' | 'fuchsia' | 'lime' | 'red';

export interface CustomCategory {
  id: string;
  label: string;
  tone: CatTone;
}

/** Accent tones new custom categories rotate through (non-blue). */
export const CUSTOM_CAT_TONES: CatTone[] = ['teal', 'orange', 'fuchsia', 'lime', 'red'];

/** Color half of a CatStyle for a custom tone; label + icon are added per-category. */
export const TONE_STYLE: Record<CatTone, Omit<CatStyle, 'label' | 'icon'>> = {
  teal: {
    bar: 'bg-teal-400', dot: 'bg-teal-400',
    chip: 'bg-teal-100 text-teal-700', ring: 'border-teal-400',
  },
  orange: {
    bar: 'bg-orange-400', dot: 'bg-orange-400',
    chip: 'bg-orange-100 text-orange-700', ring: 'border-orange-400',
  },
  fuchsia: {
    bar: 'bg-fuchsia-400', dot: 'bg-fuchsia-400',
    chip: 'bg-fuchsia-100 text-fuchsia-700', ring: 'border-fuchsia-400',
  },
  lime: {
    bar: 'bg-lime-400', dot: 'bg-lime-400',
    chip: 'bg-lime-100 text-lime-700', ring: 'border-lime-400',
  },
  red: {
    bar: 'bg-red-400', dot: 'bg-red-400',
    chip: 'bg-red-100 text-red-700', ring: 'border-red-400',
  },
};

/** Fallback for an unknown category id (or a category that was deleted). */
export const DEFAULT_CAT_STYLE: CatStyle = {
  label: 'Task',
  icon: 'tag',
  bar: 'bg-slate-400', dot: 'bg-slate-400',
  chip: 'bg-slate-100 text-slate-600', ring: 'border-slate-400',
};

/* ── Priorities ──────────────────────────────────────────────────────────── */

export const PRIORITIES = ['low', 'normal', 'high'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const PRIORITY_META: Record<Priority, { label: string; icon: IconName }> = {
  low: { label: 'Low', icon: 'arrow-down' },
  normal: { label: 'Normal', icon: 'minus' },
  high: { label: 'High', icon: 'alert-triangle' },
};

/* ── Repeat rules ────────────────────────────────────────────────────────── */

export type RepeatFreq =
  | 'none' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly'
  | 'custom' | 'weekday' | 'biweekly' | 'weekend';

export interface RepeatRule {
  freq: RepeatFreq;
  /** Interval multiplier; `every: 2` + weekly = every 2 weeks. */
  every: number;
  /** 0 = Mon … 6 = Sun; only meaningful when freq is `custom`. */
  days: number[];
}

export const REPEAT_OPTIONS: { freq: RepeatFreq; label: string }[] = [
  { freq: 'none', label: 'None' },
  { freq: 'hourly', label: 'Hourly' },
  { freq: 'daily', label: 'Daily' },
  { freq: 'weekly', label: 'Weekly' },
  { freq: 'monthly', label: 'Monthly' },
  { freq: 'yearly', label: 'Yearly' },
  { freq: 'custom', label: 'Custom' },
  { freq: 'weekday', label: 'Weekday' },
  { freq: 'biweekly', label: 'Biweekly' },
  { freq: 'weekend', label: 'Weekend' },
];

export const NO_REPEAT: RepeatRule = { freq: 'none', every: 1, days: [] };

/** "Every 2 weeks" / "Mon Wed Fri" style label for a rule. */
export function repeatLabelRule(rule: RepeatRule): string {
  switch (rule.freq) {
    case 'none': return 'Does not repeat';
    case 'hourly': return 'Every hour';
    case 'daily': return rule.every > 1 ? `Every ${rule.every} days` : 'Every day';
    case 'weekly': return rule.every > 1 ? `Every ${rule.every} weeks` : 'Every week';
    case 'monthly': return rule.every > 1 ? `Every ${rule.every} months` : 'Every month';
    case 'yearly': return rule.every > 1 ? `Every ${rule.every} years` : 'Every year';
    case 'weekday': return 'Weekdays';
    case 'biweekly': return 'Every 2 weeks';
    case 'weekend': return 'Weekends';
    case 'custom': {
      const days = rule.days.slice().sort().map((i) => DOW[i][0]).join(' ');
      return rule.every > 1 ? `Every ${rule.every} days on ${days}` : `Weekly on ${days}`;
    }
  }
}

/**
 * Whether a task that started on `startK` (and repeats per `rule`) falls on
 * date `k`. Evaluated at day granularity — "hourly" repeats every day at this
 * granularity (a documented simplification for the date-keyed calendar).
 */
export function occursOn(rule: RepeatRule, startK: string, k: string): boolean {
  if (rule.freq === 'none') return false;
  if (k < startK) return false;

  const start = parseKey(startK);
  const target = parseKey(k);
  const interval = Math.max(1, rule.every);

  // Whole-day count between start and target (ignores the time-of-day shift).
  const diff = Math.round((target.getTime() - start.getTime()) / 86_400_000);

  switch (rule.freq) {
    case 'hourly':
    case 'daily':
      return diff % interval === 0;
    case 'weekly':
    case 'biweekly':
      return diff % (7 * interval) === 0;
    case 'monthly':
      return target.getDate() === start.getDate() && diff % (28 * interval) < 7;
    case 'yearly':
      return target.getMonth() === start.getMonth() && target.getDate() === start.getDate();
    case 'weekday':
      return (target.getDay() + 6) % 7 < 5;
    case 'weekend':
      return (target.getDay() + 6) % 7 >= 5;
    case 'custom': {
      if (rule.days.length === 0) return false;
      const dow = (target.getDay() + 6) % 7; // Mon = 0
      return rule.days.includes(dow);
    }
    default:
      return false;
  }
}

/* ── Models ──────────────────────────────────────────────────────────────── */

export interface Task {
  id: string;
  title: string;
  cat: string;
  /** YYYY-MM-DD */
  start: string;
  /** YYYY-MM-DD (>= start) */
  end: string;
  priority: Priority;
  done: boolean;
  /** "HH:MM" or null */
  time?: string | null;
  /** Stored flag only — no real OS notification scheduling. */
  reminder?: boolean;
  /** Recurrence rule; absent/`freq: 'none'` means a one-off. */
  repeat?: RepeatRule;
  /**
   * `YYYY-MM-DD` of the named day plan that generated this task. Planner saves
   * replace every task tagged with the same key, so time blocks stay in sync
   * with the day plan they were expanded from.
   */
  planOf?: string;
}

export interface Note {
  id: string;
  title: string;
  emoji: string;
  repeat: 'daily' | 'weekdays' | 'weekends' | 'custom';
  /** 0 = Mon … 6 = Sun (used when repeat is `custom`). */
  days: number[];
  /** "HH:MM" or null */
  time: string | null;
  /** date keys the routine was checked off on */
  doneOn: string[];
  /** Set when the note was applied from a template → agenda renders it task-style. */
  cat?: string;
  priority?: Priority;
}

/**
 * A reusable task definition the user creates once and applies to one date
 * or a date range (each selected date becomes an individual single-day task).
 */
export interface TaskTemplate {
  id: string;
  title: string;
  emoji: string;
  cat: string;
  priority: Priority;
  /** "HH:MM" or null */
  time: string | null;
}

/* ── Day plans (Start Your Day) ─────────────────────────────── */

/**
 * A single time block in a named day plan. `start` uses the same 24h `"HH:MM"`
 * convention as `Task.time`; `durationMin` drives the timeline card height and
 * the running planned-hours total.
 */
export interface DayTimeBlock {
  id: string;
  /** 24h "HH:MM" start time */
  start: string;
  /** Duration in minutes (15m … multi-hour). */
  durationMin: number;
  title: string;
  cat: string;
  notes: string;
}

/**
 * A named day plan, persisted in AppState and tied to one calendar date key.
 * Acts as the reusable template for the day: saving it expands each block into
 * a discrete single-day task carrying `time: block.start`.
 */
export interface DayPlan {
  /** YYYY-MM-DD */
  k: string;
  /** User-chosen day name, e.g. "Monday Focus". */
  name: string;
  blocks: DayTimeBlock[];
}

/** Preset durations for the block form's chip selector. */
export const DURATION_OPTIONS: { label: string; minutes: number }[] = [
  { label: '15m', minutes: 15 },
  { label: '30m', minutes: 30 },
  { label: '45m', minutes: 45 },
  { label: '1h', minutes: 60 },
  { label: '2h', minutes: 120 },
];

/** "45m" / "1h" / "1h 30m" / "3h" label for a minute count. */
export function fmtDuration(min: number): string {
  const safe = Math.max(0, Math.round(min));
  if (safe < 60) return `${safe}m`;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export const NOTE_EMOJIS = ['☀️', '🧘', '💧', '📚', '🏃', '🌿', '💊', '🎯'];

/** Emojis a template can use — task-flavored superset of the note emojis. */
export const TEMPLATE_EMOJIS = ['🎯', '🏋️', '💼', '📚', '🧠', '💻', '🌿', '💊', '☀️', '🧘'];

/* ── Formatting helpers ──────────────────────────────────────────────────── */

/** "Feb 3" / "Feb 3 – 5" / "Feb 3 – Mar 6" range label. */
export const fmtRange = (ev: Task): string => {
  const s = parseKey(ev.start);
  const e = parseKey(ev.end);
  if (ev.start === ev.end) return `${MONTHS[s.getMonth()]} ${s.getDate()}`;
  if (s.getMonth() === e.getMonth()) {
    return `${MONTHS[s.getMonth()]} ${s.getDate()} – ${e.getDate()}`;
  }
  return `${MONTHS[s.getMonth()]} ${s.getDate()} – ${MONTHS[e.getMonth()]} ${e.getDate()}`;
};

export const isMulti = (ev: Task): boolean => ev.start !== ev.end;

export const spanDays = (ev: Task): number =>
  daysBetween(parseKey(ev.start), parseKey(ev.end)) + 1;

/* ── Repeating notes ─────────────────────────────────────────────────────── */

export function noteMatches(n: Note, date: Date): boolean {
  const dow = (date.getDay() + 6) % 7; // Mon = 0
  if (n.repeat === 'daily') return true;
  if (n.repeat === 'weekdays') return dow < 5;
  if (n.repeat === 'weekends') return dow >= 5;
  return n.days.includes(dow);
}

export function repeatLabel(n: Note): string {
  if (n.repeat === 'daily') return 'Every day';
  if (n.repeat === 'weekdays') return 'Weekdays';
  if (n.repeat === 'weekends') return 'Weekends';
  return n.days.slice().sort().map((i) => DOW[i][0]).join(' ');
}
