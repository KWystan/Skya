/**
 * Theme system: a small set of semantic color tokens per theme, applied as
 * inline `style` at the brand-color sites (NativeWind classes can't swap
 * values at runtime). `theme` is exposed via `useAppState()`; the active id
 * persists in the DB `settings` table. Category colors in `events.ts` stay
 * constant across themes (they're data identity, not theme chrome).
 */
import { C } from './colors';

export const THEME_IDS = ['sky', 'classic'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export interface AppTheme {
  id: ThemeId;
  /** Picker label. */
  label: string;
  /** Picker swatch fill. */
  swatch: string;
  /** App canvas background. */
  bg: string;
  /** Decorative blob colors (size/position/opacity stay static classes). */
  blobs: readonly [string, string, string, string];
  /** Large container / card / sheet fill — was `bg-white`. */
  card: string;
  /** Light surface fill — was `brand-50` (chips, today tint, selected rows). */
  surface: string;
  /** Borders/dividers — was `brand-200`. */
  border: string;
  /** Primary fill / active — was `brand-500`. */
  primary: string;
  /** Text on a `primary` fill (dark in Sky so pastel stays readable). */
  onPrimary: string;
  /** Primary action gradient — was `[brand-500, brand-900]`. */
  primaryGradient: readonly [string, string];
  /** Text on `primaryGradient`. */
  gradientText: string;
  /** Emphasis text — was `text-brand-900`. */
  textAccent: string;
  /** Subtle label text (section headers) — was `text-brand-500`. */
  textSoft: string;
}

export const THEMES: Record<ThemeId, AppTheme> = {
  sky: {
    id: 'sky',
    label: 'Sky',
    swatch: '#FAEFFA',
    bg: '#E6F9FF',
    blobs: ['#FFFFFF', '#FAEFFA', '#DFF5FF', '#FFFFFF'],
    card: '#FAEFFA',
    surface: '#D8F4FF',
    border: '#AEE2FF',
    primary: '#93C6E7',
    onPrimary: '#0F172A',
    primaryGradient: ['#AEE2FF', '#93C6E7'],
    gradientText: '#0F172A',
    textAccent: '#0F172A',
    textSoft: '#334155',
  },
  classic: {
    id: 'classic',
    label: 'Classic',
    swatch: '#FAF6F3',
    bg: '#FAF6F3',
    blobs: ['#FCE7F3', '#FFF7ED', '#EDE9FE', '#FFE4E6'],
    card: '#FFFFFF',
    surface: C.brand50,
    border: C.brand200,
    primary: C.brand500,
    onPrimary: C.white,
    primaryGradient: [C.brand500, C.brand900],
    gradientText: C.white,
    textAccent: C.brand900,
    textSoft: C.brand500,
  },
};

/** `#RRGGBB` + alpha fraction → 8-digit hex (RN supports it). */
export const hexA = (hex: string, a: number) =>
  `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`;
