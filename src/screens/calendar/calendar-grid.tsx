/**
 * Month grid: day-of-week header plus one row per week. Each day cell shows
 * up to three category dots for the tasks covering it — tap a day to select
 * it. Task bars were removed (crowded on busy months); the dots + Home/Task
 * list carry the detail.
 */
import { View } from 'react-native';
import { Text } from '@/components/text';
import { useMemo, type ReactNode } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { addDays, daysInMonth, DOW, keyOf, mondayOf } from '@/utils/date';
import { DayCell } from './day-cell';

export function CalendarGrid({ filter = 'all' }: { filter?: string }) {
  const { viewY, viewM, selectDate } = useAppState();

  const weeks = useMemo(() => {
    const dim = daysInMonth(viewY, viewM);
    const offset = (new Date(viewY, viewM, 1, 12).getDay() + 6) % 7;
    const gridStart = mondayOf(new Date(viewY, viewM, 1, 12));
    const nWeeks = Math.ceil((offset + dim) / 7);
    const out: ReactNode[] = [];

    for (let w = 0; w < nWeeks; w++) {
      const ws = addDays(gridStart, w * 7);
      out.push(
        <View key={w} className="flex-row h-[46px]">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(ws, i);
            return (
              <DayCell
                key={keyOf(d)}
                date={d}
                inMonth={d.getMonth() === viewM}
                filter={filter}
                onPress={selectDate}
              />
            );
          })}
        </View>
      );
    }
    return out;
  }, [viewY, viewM, filter, selectDate]);

  return (
    <View>
      <View className="flex-row mb-1">
        {DOW.map((d) => (
          <Text
            key={d}
            className="flex-1 text-center text-[10px] font-extrabold uppercase tracking-widest text-neutral-600"
          >
            {d}
          </Text>
        ))}
      </View>

      {weeks}
    </View>
  );
}
