/**
 * Hex palette used for non-utility styling — icons, gradients and other spots
 * that can't read a Tailwind color. `brand` shades are the project's primary
 * blue palette; the rest are neutral / semantic accents from the prototype.
 */
export const C = {
  // Brand blues
  brand50: '#E3F2FD',
  brand200: '#90CAF9',
  brand500: '#2196F3',
  brand900: '#0D47A1',

  // Neutrals
  white: '#FFFFFF',
  slate900: '#0F172A',
  slate800: '#1E293B',
  slate700: '#334155',
  slate600: '#475569',
  slate500: '#64748B',
  slate400: '#94A3B8',
  slate300: '#CBD5E1',
  slate200: '#E2E8F0',

  // Semantic
  emerald400: '#34D399',
  amber500: '#F59E0B',
  rose500: '#F43F5E',
} as const;
