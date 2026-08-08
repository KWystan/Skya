/**
 * App-wide typography (loaded in the root layout via expo-font):
 * - `Header` — Laugh Stock: playful display face for titles & section
 *   headers (currently the app-wide typeface).
 * - `Text` / `TextInput` — Laugh Stock: the "actual content" face too.
 *
 * React Native doesn't inherit `fontFamily` from parents, so screens and
 * components import Text / Header from here instead of react-native. Weight
 * utilities (`font-bold`…) are no-ops on single-weight faces, which is what
 * gives the uniform look.
 *
 * The older Rounded Robin / Mochi Boom faces stay registered under
 * FONT_ROUNDED / FONT_MOCHI so a future swap is a one-line change.
 */
import {
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  type ColorValue,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
} from 'react-native';
import { useAppState } from '@/hooks/use-app-state';

/** Currently-applied display typeface (headers, section titles, chrome). */
export const FONT_HEADER = 'LaughStock';
/** Currently-applied content typeface (body text, inputs, rows). */
export const FONT_CONTENT = 'LaughStock';
/** Alternative typefaces, still bundled for quick switching. */
export const FONT_ROUNDED = 'RoundedRobin';
export const FONT_MOCHI = 'MochiBoom';
export const FONT_PLAYFUL = 'PlayfulSanta';

const HEADER_BASE: TextStyle = { fontFamily: FONT_HEADER };
const CONTENT_BASE: TextStyle = { fontFamily: FONT_CONTENT };

/**
 * Custom faces are single-weight: pin `fontWeight` to normal AFTER the
 * caller's style so bold utilities (`font-bold`, `font-extrabold`…) become
 * true no-ops. Without this, Android tries to resolve `family + 700`, can't
 * find the weight variant, and silently falls back to the system font —
 * which is what made the active calendar number and the selected lead time
 * suddenly render in a different typeface.
 */
const NORMAL_WEIGHT: TextStyle = { fontWeight: '400' };

/**
 * Dark-theme neutral remap (Tailwind slate / neutral hexes → light variants).
 * Text colors are hardcoded as light-theme classes all over the app, so in a
 * dark theme the shared components swap dark neutrals for readable light ones
 * (semantic colors — brand, category, rose, etc. — pass through untouched).
 */
const DARK_NEUTRAL: Record<string, string> = {
  // slate-900 → 100
  '#0F172A': '#F1F5F9',
  '#1E293B': '#E2E8F0',
  '#334155': '#CBD5E1',
  '#475569': '#94A3B8',
  '#64748B': '#64748B',
  '#94A3B8': '#94A3B8',
  '#CBD5E1': '#64748B',
  '#E2E8F0': '#475569',
  // neutral-900 → 100
  '#171717': '#F5F5F5',
  '#262626': '#E5E5E5',
  '#404040': '#D4D4D4',
  '#525252': '#A3A3A3',
  '#737373': '#737373',
  '#A3A3A3': '#A3A3A3',
  '#D4D4D4': '#737373',
  '#E5E5E5': '#525252',
};

/** Remap neutral text colors to light variants when the active theme is dark. */
function darken(style: StyleProp<TextStyle>): StyleProp<TextStyle> {
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  if (!flat || typeof flat.color !== 'string') return style;
  const mapped = DARK_NEUTRAL[flat.color.toUpperCase()];
  return mapped ? [style, { color: mapped }] : style;
}

/** Dark-mode placeholder remap for TextInputs, if the color is a neutral hex. */
function darkPlaceholder(color: ColorValue | undefined): ColorValue | undefined {
  if (typeof color !== 'string') return color;
  return DARK_NEUTRAL[color.toUpperCase()] ?? color;
}

/** Display / heading text — the current header face (Laugh Stock). */
export function Header({ style, ...rest }: TextProps) {
  const { theme } = useAppState();
  return <RNText {...rest} style={[HEADER_BASE, theme.dark ? darken(style) : style, NORMAL_WEIGHT]} />;
}

/** Body / content text — the current content face (Laugh Stock). */
export function Text({ style, ...rest }: TextProps) {
  const { theme } = useAppState();
  return <RNText {...rest} style={[CONTENT_BASE, theme.dark ? darken(style) : style, NORMAL_WEIGHT]} />;
}

/** Content inputs — the current content face (Laugh Stock). */
export function TextInput(props: TextInputProps) {
  const { theme } = useAppState();
  return (
    <RNTextInput
      {...props}
      placeholderTextColor={theme.dark ? darkPlaceholder(props.placeholderTextColor) : props.placeholderTextColor}
      style={[CONTENT_BASE, theme.dark ? darken(props.style) : props.style, NORMAL_WEIGHT]}
    />
  );
}
