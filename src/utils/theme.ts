/**
 * Theme system: a small set of semantic color tokens per theme, applied as
 * inline `style` at the brand-color sites (NativeWind classes can't swap
 * values at runtime). `theme` is exposed via `useAppState()`; the active id
 * persists in the DB `settings` table. Category colors in `events.ts` stay
 * constant across themes (they're data identity, not theme chrome).
 */
import { C } from './colors';

export const THEME_IDS = ['sky', 'classic', 'pink', 'orange', 'matcha'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export interface AppTheme {
  id: ThemeId;
  /** Picker label. */
  label: string;
  /** Picker swatch fill. */
  swatch: string;
  /** Dark mode: the shared text components lighten neutral text colors. */
  dark: boolean;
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
    swatch: '#E0F4FF',
    dark: false,
    bg: '#E6F9FF',
    blobs: ['#FFFFFF', '#E0F4FF', '#DFF5FF', '#FFFFFF'],
    card: '#F0FAFF',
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
    dark: false,
    bg: '#FAF6F3',
    blobs: ['#E0F2FE', '#FFF7ED', '#EDE9FE', '#ECFDF5'],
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
  pink: {
    id: 'pink',
    label: 'Pink',
    swatch: '#FDE8F0',
    dark: false,
    bg: '#FFF0F5',
    blobs: ['#FFFFFF', '#FDE8F0', '#FFD6E6', '#FFFFFF'],
    card: '#FFF8FB',
    surface: '#FFDCE9',
    border: '#FFB7CD',
    primary: '#F472B6',
    onPrimary: '#0F172A',
    primaryGradient: ['#F472B6', '#DB2777'],
    gradientText: C.white,
    textAccent: '#1E293B',
    textSoft: '#BE185D',
  },
  orange: {
    id: 'orange',
    label: 'Orange',
    swatch: '#FFEDE3',
    dark: false,
    bg: '#FFF7F0',
    blobs: ['#FFFFFF', '#FFEDE3', '#FFDCC4', '#FFFFFF'],
    card: '#FFFBF7',
    surface: '#FFE3CE',
    border: '#FFC39A',
    primary: '#EF6905',
    onPrimary: C.white,
    primaryGradient: ['#FF8A3D', '#EF6905'],
    gradientText: C.white,
    textAccent: '#1E293B',
    textSoft: '#C25007',
  },
  matcha: {
    id: 'matcha',
    label: 'Matcha',
    swatch: '#EAF4E1',
    dark: false,
    bg: '#F5FAF0',
    blobs: ['#FFFFFF', '#EAF4E1', '#DCEECB', '#FFFFFF'],
    card: '#FCFEF9',
    surface: '#E7F2D7',
    border: '#C6DCA6',
    primary: '#7CA048',
    onPrimary: '#0F172A',
    primaryGradient: ['#A3C06B', '#7CA048'],
    gradientText: '#0F172A',
    textAccent: '#1E293B',
    textSoft: '#4D6B2E',
  },
};

/** `#RRGGBB` + alpha fraction → 8-digit hex (RN supports it). */
export const hexA = (hex: string, a: number) =>
  `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`;

/* ── Dark variants ─────────────────────────────────────────────────────────
 * One per theme family, selected automatically when the device is in dark
 * mode (`useColorScheme` in use-app-state). The `dark` flag also drives the
 * shared text components' neutral remap (see text.tsx) so the hardcoded
 * light-theme text classes stay readable. Tailwind `dark:` variants follow
 * the same system scheme via NativeWind.
 */

export const THEME_DARK: Record<ThemeId, AppTheme> = {
  sky: {
    id: 'sky',
    label: 'Sky',
    swatch: '#E0F4FF',
    dark: true,
    bg: '#0F172A',
    blobs: ['#1E293B', '#172554', '#1E293B', '#334155'],
    card: '#1E293B',
    surface: '#334155',
    border: '#475569',
    primary: '#93C6E7',
    onPrimary: '#0F172A',
    primaryGradient: ['#60A5FA', '#2563EB'],
    gradientText: '#F8FAFC',
    textAccent: '#F1F5F9',
    textSoft: '#94A3B8',
  },
  classic: {
    id: 'classic',
    label: 'Classic',
    swatch: '#FAF6F3',
    dark: true,
    bg: '#0F172A',
    blobs: ['#1E293B', '#312E81', '#1E293B', '#334155'],
    card: '#1E293B',
    surface: '#334155',
    border: '#475569',
    primary: '#2196F3',
    onPrimary: '#FFFFFF',
    primaryGradient: ['#2196F3', '#0D47A1'],
    gradientText: '#FFFFFF',
    textAccent: '#F1F5F9',
    textSoft: '#90CAF9',
  },
  pink: {
    id: 'pink',
    label: 'Pink',
    swatch: '#FDE8F0',
    dark: true,
    bg: '#1B0F18',
    blobs: ['#2D1B2A', '#3B0F28', '#2D1B2A', '#4A1533'],
    card: '#2A1424',
    surface: '#3F1E33',
    border: '#5B2B47',
    primary: '#F472B6',
    onPrimary: '#0F172A',
    primaryGradient: ['#EC4899', '#BE185D'],
    gradientText: '#FFFFFF',
    textAccent: '#FDF2F8',
    textSoft: '#F9A8D4',
  },
  orange: {
    id: 'orange',
    label: 'Orange',
    swatch: '#FFEDE3',
    dark: true,
    bg: '#1A0F08',
    blobs: ['#2B1A0E', '#3B200E', '#2B1A0E', '#45270F'],
    card: '#241610',
    surface: '#3A2615',
    border: '#5A3A20',
    primary: '#FB923C',
    onPrimary: '#1E1105',
    primaryGradient: ['#F97316', '#C2410C'],
    gradientText: '#FFFFFF',
    textAccent: '#FFF7ED',
    textSoft: '#FDBA74',
  },
  matcha: {
    id: 'matcha',
    label: 'Matcha',
    swatch: '#EAF4E1',
    dark: true,
    bg: '#0F130B',
    blobs: ['#1A2112', '#1F2A14', '#1A2112', '#2A3819'],
    card: '#171D10',
    surface: '#26321A',
    border: '#3F5130',
    primary: '#A3C06B',
    onPrimary: '#0F130B',
    primaryGradient: ['#84A84B', '#5C7A2E'],
    gradientText: '#FFFFFF',
    textAccent: '#F0FBE4',
    textSoft: '#BCD99A',
  },
};
