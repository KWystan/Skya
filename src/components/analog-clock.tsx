/**
 * SVG analog clock face. Drag anywhere on the dial to set the active hand —
 * the hour hand in `hour` mode, the minute hand in `minute` mode. Hour input
 * works on a 12-hour dial but preserves the meridian of the current value, so
 * AM/PM stays owned by the parent picker.
 */
import { View } from 'react-native';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import { C } from '@/utils/colors';

const SIZE = 260;
const CX = SIZE / 2;
const CY = SIZE / 2;
const R = SIZE / 2 - 8;
const HOUR_LEN = R - 48;
const MINUTE_LEN = R - 22;

export interface ClockTime {
  /** 0-23 */
  hour: number;
  /** 0-59 */
  minute: number;
}

export function AnalogClock({
  value,
  mode,
  onChange,
}: {
  value: ClockTime;
  mode: 'hour' | 'minute';
  onChange(next: ClockTime): void;
}) {
  const { hour, minute } = value;

  /** Clockwise degrees from 12 o'clock for a touch point. */
  const angleOf = (x: number, y: number) => {
    const a = Math.atan2(x - CX, -(y - CY)); // radians, 12 o'clock = 0
    return ((a * 180) / Math.PI + 360) % 360;
  };

  const apply = (deg: number) => {
    if (mode === 'hour') {
      let h12 = Math.round(deg / 30) % 12;
      if (h12 === 0) h12 = 12;
      const pm = hour >= 12;
      onChange({ hour: (h12 % 12) + (pm ? 12 : 0), minute });
    } else {
      onChange({ hour, minute: Math.round(deg / 6) % 60 });
    }
  };

  const handle = (e: { nativeEvent: { locationX: number; locationY: number } }) => {
    const dx = Math.min(Math.max(e.nativeEvent.locationX, 0), SIZE);
    const dy = Math.min(Math.max(e.nativeEvent.locationY, 0), SIZE);
    apply(angleOf(dx, dy));
  };

  const hourRad = (((hour % 12) + minute / 60) * 30 * Math.PI) / 180;
  const minuteRad = (minute * 6 * Math.PI) / 180;

  return (
    <View
      style={{ width: SIZE, height: SIZE }}
      onStartShouldSetResponder={() => true}
      onResponderGrant={handle}
      onResponderMove={handle}
      accessibilityRole="adjustable"
      accessibilityLabel={mode === 'hour' ? 'Hour dial' : 'Minute dial'}
    >
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} pointerEvents="none">
        {/* Face */}
        <Circle cx={CX} cy={CY} r={R} fill="#FFFFFF" stroke={C.brand200} strokeWidth={1.5} />

        {/* Hour ticks + numbers */}
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * 30 * Math.PI) / 180;
          const major = i % 3 === 0;
          const tickLen = major ? 9 : 5;
          const x1 = CX + Math.sin(a) * (R - tickLen);
          const y1 = CY - Math.cos(a) * (R - tickLen);
          const x2 = CX + Math.sin(a) * (R - 1);
          const y2 = CY - Math.cos(a) * (R - 1);
          const label = i === 0 ? 12 : i;
          return (
            <SvgText
              key={i}
              x={CX + Math.sin(a) * (R - 26)}
              y={CY - Math.cos(a) * (R - 26) + 4}
              textAnchor="middle"
              fill={C.slate500}
              fontSize={13}
              fontWeight="700"
            >
              {label}
            </SvgText>
          );
        })}

        {/* Minute dots (every 5 min) */}
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * 30 * Math.PI) / 180;
          return (
            <Circle
              key={`dot-${i}`}
              cx={CX + Math.sin(a) * (R - 14)}
              cy={CY - Math.cos(a) * (R - 14)}
              r={1.5}
              fill={C.slate300}
            />
          );
        })}

        {/* Minute hand */}
        <Line
          x1={CX}
          y1={CY}
          x2={CX + Math.sin(minuteRad) * MINUTE_LEN}
          y2={CY - Math.cos(minuteRad) * MINUTE_LEN}
          stroke={mode === 'minute' ? C.brand500 : C.slate300}
          strokeWidth={mode === 'minute' ? 4.5 : 3}
          strokeLinecap="round"
        />

        {/* Hour hand */}
        <Line
          x1={CX}
          y1={CY}
          x2={CX + Math.sin(hourRad) * HOUR_LEN}
          y2={CY - Math.cos(hourRad) * HOUR_LEN}
          stroke={mode === 'hour' ? C.brand500 : C.slate300}
          strokeWidth={mode === 'hour' ? 5 : 3.5}
          strokeLinecap="round"
        />

        {/* Center cap */}
        <Circle cx={CX} cy={CY} r={5.5} fill={C.slate800} />
        <Circle cx={CX} cy={CY} r={2.5} fill="#FFFFFF" />
      </Svg>
    </View>
  );
}
