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
import { C } from '@/utils/colors';
import { Icon } from '@/components/icon';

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
  const { selectedK, todayK, dotsFor, theme } = useAppState();
  const k = keyOf(date);
  const sel = k === selectedK;
  const today = k === todayK;
  const dots = inMonth
    ? dotsFor(k)
        .filter((ev) => filter === 'all' || ev.cat === filter)
        .slice(0, 3)
    : [];
  // Warning marker: the day has a High / Important task scheduled.
  const hasWarning = dots.some((ev) => ev.priority === 'high' || ev.priority === 'important');

  const size = compact ? 22 : 40;

  return (
    <Pressable
      onPress={() => onPress(k)}
      accessibilityRole="button"
      accessibilityState={{ selected: sel }}
      className="flex-1 flex-col items-center pt-0.5 rounded-xl"
    >
      <View className="relative">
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
        {hasWarning && (
          <View
            className="absolute items-center justify-center rounded-full border"
            style={{
              width: compact ? 8 : 12,
              height: compact ? 8 : 12,
              top: compact ? -2 : -3,
              right: compact ? -2 : -3,
              backgroundColor: '#F59E0B',
              borderColor: theme.card,
            }}
          >
            <Icon name="alert-triangle" size={compact ? 5 : 8} color={C.white} strokeWidth={3} />
          </View>
        )}
      </View>
      <View className="flex-row gap-0.5 mt-[3px]" style={{ height: compact ? 3 : 5 }}>
        {dots.map((ev, i) =>
          // Done on this day → a green check instead of the colored dot.
          ev.doneOn.includes(k) ? (
            <View
              key={ev.id}
              className="rounded-full items-center justify-center"
              style={{ width: compact ? 5 : 8, height: compact ? 5 : 8 }}
            >
              <Icon name="check" size={compact ? 4 : 7} color={C.emerald400} strokeWidth={3.5} />
            </View>
          ) : (
            <View
              key={ev.id}
              className="rounded-full"
              style={{
                width: compact ? 3 : 6,
                height: compact ? 3 : 6,
                backgroundColor: taskColorByIndex(i),
              }}
            />
          ),
        )}
      </View>
    </Pressable>
  );
}
