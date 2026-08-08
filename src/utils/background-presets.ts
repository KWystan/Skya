/**
 * Pre-made background images shipped with the app (bundled via require, so
 * they work on every platform with no file handling). The background state
 * stores the preset id (`preset:0` …) verbatim; a URI that doesn't start with
 * `preset:` is a user-picked photo stored in the documents dir. `null` = the
 * plain themed background (the default).
 */
import type { ImageSourcePropType } from 'react-native';

export interface BackgroundPreset {
  id: string;
  label: string;
  source: ImageSourcePropType;
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  { id: 'preset:0', label: 'Sunset', source: require('../../assets/sky-images/image-2.png') },
  { id: 'preset:1', label: 'Clouds', source: require('../../assets/sky-images/image-3.jpeg') },
  { id: 'preset:2', label: 'Main', source: require('../../assets/sky-images/main.jpeg') },
];

/** Whether a stored background value is a bundled preset id. */
export const isPreset = (bg: string | null): boolean => bg?.startsWith('preset:') ?? false;

/** The preset matching a stored id, or undefined. */
export const presetById = (id: string): BackgroundPreset | undefined =>
  BACKGROUND_PRESETS.find((p) => p.id === id);

/** Resolve any background value to an Image source (preset or file URI). */
export const backgroundSource = (bg: string | null): ImageSourcePropType | null => {
  if (!bg) return null;
  if (isPreset(bg)) return presetById(bg)?.source ?? null;
  return { uri: bg };
};
