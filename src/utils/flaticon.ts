/**
 * Free Flaticon icons applied to event art (notes / templates).
 *
 * HOW IT WORKS
 * ------------
 * The app stores event art as emoji strings (`Note.emoji`,
 * `TaskTemplate.emoji`). `flaticonXml(emoji)` returns the SVG source of the
 * matching free Flaticon icon when one is registered; the `EventIcon`
 * component renders it via `react-native-svg`'s `SvgXml` (already bundled in
 * Expo Go SDK 54 — no new dependency, no Metro change) and falls back to the
 * plain emoji otherwise.
 *
 * LICENSE (Free Flaticon license)
 * -------------------------------
 * These icons are the FREE tier of www.flaticon.com, which requires visible
 * attribution. Keep each icon's author credit (shown on its Flaticon download
 * page) in assets/icons/flaticon/README.md and reference Flaticon in the
 * app's credits.
 */
import { XML_BY_EMOJI } from './flaticon-icons.generated';

export interface FlaticonIconMeta {
  /** Emoji this icon replaces (the stored `emoji` value). */
  emoji: string;
  /** Human label, used in pickers / docs. */
  label: string;
  /** Suggested free download search on flaticon.com. */
  search: string;
  /** Filename to save the downloaded SVG as in assets/icons/flaticon/. */
  file: string;
}

/**
 * One Flaticon icon per emoji the app actually uses (union of NOTE_EMOJIS,
 * TEMPLATE_EMOJIS and the seed notes/templates).
 */
export const FLATICON_CATALOG: FlaticonIconMeta[] = [
  { emoji: '☀️', label: 'Sun', search: 'sun', file: 'sun.svg' },
  { emoji: '🧘', label: 'Stretch', search: 'meditation', file: 'meditation.svg' },
  { emoji: '💧', label: 'Water', search: 'water drop', file: 'water-drop.svg' },
  { emoji: '📚', label: 'Book', search: 'books', file: 'books.svg' },
  { emoji: '🏃', label: 'Run', search: 'running', file: 'running.svg' },
  { emoji: '🌿', label: 'Plant', search: 'plant', file: 'plant.svg' },
  { emoji: '💊', label: 'Pill', search: 'pill', file: 'pill.svg' },
  { emoji: '🎯', label: 'Target', search: 'target', file: 'target.svg' },
  { emoji: '🏋️', label: 'Gym', search: 'dumbbell', file: 'dumbbell.svg' },
  { emoji: '💼', label: 'Work', search: 'briefcase', file: 'briefcase.svg' },
  { emoji: '🧠', label: 'Brain', search: 'brain', file: 'brain.svg' },
  { emoji: '💻', label: 'Laptop', search: 'laptop', file: 'laptop.svg' },
  { emoji: '💬', label: 'Chat', search: 'chat bubble', file: 'chat.svg' },
];

const BY_EMOJI: Record<string, FlaticonIconMeta> = Object.fromEntries(
  FLATICON_CATALOG.map((m) => [m.emoji, m]),
);

/** SVG source for an emoji's Flaticon icon, or null when not registered yet. */
export function flaticonXml(emoji: string): string | null {
  return XML_BY_EMOJI[emoji] ?? null;
}

/** Catalog metadata for an emoji, or null when it has no Flaticon icon. */
export function flaticonMeta(emoji: string): FlaticonIconMeta | null {
  return BY_EMOJI[emoji] ?? null;
}
