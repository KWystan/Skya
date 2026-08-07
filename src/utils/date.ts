/**
 * Pure date helpers shared across the app.
 *
 * All dates are treated as calendar dates. `Date` values are always
 * noon-anchored (`12:00`) so day math is immune to DST / timezone edge cases,
 * and date keys are ISO-style `YYYY-MM-DD` strings that compare lexicographically
 * in the same order they occur chronologically.
 */

export const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const WEEKDAY_LONG = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
] as const;

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const pad = (n: number) => String(n).padStart(2, '0');

/** `YYYY-MM-DD` key for a Date (time component is ignored). */
export const keyOf = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Parse a `YYYY-MM-DD` key into a noon-anchored Date. */
export const parseKey = (k: string): Date => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};

export const addDays = (d: Date, n: number): Date => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

/** Monday of the week containing `d` (weeks start on Monday). */
export const mondayOf = (d: Date): Date => {
  const x = new Date(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};

export const daysBetween = (a: Date, b: Date): number =>
  Math.round((b.getTime() - a.getTime()) / 86_400_000);

/** Number of days in a month (`m` is 0-indexed). */
export const daysInMonth = (y: number, m: number): number =>
  new Date(y, m + 1, 0).getDate();

/** Clamp a day-of-month into the valid range for (y, m). */
export const clampDay = (y: number, m: number, day: number): number =>
  Math.min(day, daysInMonth(y, m));

/** `YYYY-MM-DD` key for (y, m, day) with the day clamped to the month length. */
export const makeKey = (y: number, m: number, day: number): string =>
  `${y}-${pad(m + 1)}-${pad(clampDay(y, m, day))}`;

/** "Tuesday" style label. */
export const longWeekday = (d: Date): string => WEEKDAY_LONG[d.getDay()];

/** "Tue" style label. */
export const shortWeekday = (d: Date): string => WEEKDAY_SHORT[d.getDay()];

/** "9:05 AM"-style label for a 24h `"HH:MM"` time string. */
export const timeLabel12 = (hhmm: string): string => {
  const [hRaw, mRaw] = hhmm.split(':');
  const h = Number(hRaw);
  const m = Number(mRaw ?? '0');
  const h12 = h % 12 || 12;
  const ampm = h < 12 ? 'AM' : 'PM';
  return `${h12}:${pad(m)} ${ampm}`;
};
