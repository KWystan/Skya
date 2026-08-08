/**
 * 6-segment progress ring — the right-edge "mark" of a task row and the
 * option previews in the mark picker. The `filled` segments (1–6) render gray
 * (progress achieved reads as neutral), the remaining segments render in the
 * category color; a done task shows a full gray pie with a check in the hole.
 */
import Svg, { Path } from 'react-native-svg';
import { View } from 'react-native';
import { C } from '@/utils/colors';
import { Icon } from './icon';

/** Filled-segment color — slate-400, a clear neutral gray. */
const FILLED = C.slate400;

export function ProgressPie({
  color,
  filled,
  done,
  size = 28,
}: {
  color: string;
  filled: number;
  done: boolean;
  size?: number;
}) {
  const cx = size / 2;
  const r = cx - 0.5;
  const segs = done ? 6 : Math.min(6, Math.max(1, filled));
  const hole = r * 1.2;
  const wedges = Array.from({ length: 6 }, (_, i) => {
    const a0 = (i * 60 - 90) * (Math.PI / 180);
    const a1 = ((i + 1) * 60 - 90) * (Math.PI / 180);
    const x0 = cx + r * Math.cos(a0);
    const y0 = cx + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cx + r * Math.sin(a1);
    return (
      <Path
        key={i}
        d={`M ${cx} ${cx} L ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1} Z`}
        fill={i < segs ? FILLED : color}
      />
    );
  });
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {wedges}
      </Svg>
      <View
        className="absolute items-center justify-center"
        style={{
          width: hole,
          height: hole,
          borderRadius: hole / 2,
          backgroundColor: '#fff',
          left: (size - hole) / 2,
          top: (size - hole) / 2,
        }}
      >
        {done && <Icon name="check" size={12} color={C.slate700} strokeWidth={3} />}
      </View>
    </View>
  );
}
