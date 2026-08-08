/**
 * Renders an event's art: the registered free Flaticon SVG when one exists
 * for the emoji, otherwise the emoji itself. Sized to match the layout slot.
 *
 * To add an icon: download the free SVG from flaticon.com into
 * assets/icons/flaticon/ (see FLATICON_CATALOG in utils/flaticon.ts), then run
 * `node scripts/embed-flaticon.mjs` to register it here.
 */
import { Text } from '@/components/text';
import { SvgXml } from 'react-native-svg';
import { flaticonXml } from '@/utils/flaticon';

export function EventIcon({ emoji, size = 16 }: { emoji: string; size?: number }) {
  const xml = flaticonXml(emoji);
  if (xml) {
    return <SvgXml xml={xml} width={size} height={size} />;
  }
  return <Text style={{ fontSize: size, lineHeight: Math.round(size * 1.25) }}>{emoji}</Text>;
}
