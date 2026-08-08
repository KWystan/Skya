/**
 * Shared calendar day cell — used by the month grid, the week view and the
 * year view's mini-months. Renders the circular highlight (inline geometry +
 * always-painted background so Android never drops the corner radius), the
 * day number and up to three category dots. `compact` shrinks it for the
 * year view's mini-months.
 */
import { Pressable, View } from 'react-native';
import { Header } from '@/components/text';
import { useAppState } from '@/hooks/use-app-state';
import { keyOf } from '@/utils/date';
import { taskColorByIndex } from '@/utils/events';

export function DayCell({
  date,
  inMonth = true,
  filter = 'all',
  compact = false,
  onPress,
}: {
  date: Date;
  /** Muted styling for days outside the displayed month (month view only). */
  inMonth?: boolean;
  /** Category filter for the dots ('all' shows everything). */
  filter?: string;
  /** Year-view mini-month variant (smaller circle + dot). */
  compact?: boolean;
  onPress(k: string): void;
}) {
  const { selectedK, todayK, dotsFor } = useAppState();
  const k = keyOf(date);
  const sel = k === selectedK;
  const today = k === todayK;
  const dots = inMonth
    ? dotsFor(k)
        .filter((ev) => filter === 'all' || ev.cat === filter)
        .slice(0, 3)
    : [];

  const size = compact ? 22 : 40;

  return (
    <Pressable
      onPress={() => onPress(k)}
      accessibilityRole="button"
      accessibilityState={{ selected: sel }}
      className="flex-1 flex-col items-center pt-0.5 rounded-xl"
    >
      <View
        style={{
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: size / 2,
          // overflow hidden forces the rounded clip on Android — toggling the
          // selection background can otherwise square the corners.
          overflow: 'hidden',
          backgroundColor: sel ? 'rgba(0,0,0,0.10)' : today ? 'rgba(0,0,0,0.05)' : 'rgba(0,0,0,0)',
        }}
      >
        <Header
          className={`${compact ? 'text-[9px]' : 'text-[13px]'} ${
            sel ? 'font-bold text-neutral-900' : inMonth ? 'text-neutral-700' : 'text-neutral-400'
          }`}
        >
          {date.getDate()}
        </Header>
      </View>
      <View className="flex-row gap-0.5 mt-[3px]" style={{ height: compact ? 3 : 5 }}>
        {dots.map((ev, i) => (
          <View
            key={ev.id}
            className="rounded-full"
            style={{
              width: compact ? 3 : 6,
              height: compact ? 3 : 6,
              backgroundColor: taskColorByIndex(i),
            }}
          />
        ))}
      </View>
    </Pressable>
  );
}
