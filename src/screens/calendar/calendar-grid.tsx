/**
 * Month grid: day-of-week header plus one row per week. Each day cell shows
 * up to three category dots for the tasks covering it — tap a day to select
 * it. Task bars were removed (crowded on busy months); the dots + Home/Task
 * list carry the detail.
 */
import { Pressable, Text, View } from 'react-native';
import { useMemo, type ReactNode } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { addDays, daysInMonth, DOW, keyOf, mondayOf } from '@/utils/date';

const WEEK_HEADER_H = 46; // day cells

export function CalendarGrid() {
  const { viewY, viewM, selectedK, todayK, dotsFor, selectDate, catStyle } = useAppState();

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
            const k = keyOf(d);
            const inMonth = d.getMonth() === viewM;
            const sel = k === selectedK;
            const today = k === todayK;
            const wknd = i >= 5;
            const dots = inMonth ? dotsFor(k).slice(0, 3) : [];
            return (
              <Pressable
                key={k}
                onPress={() => selectDate(k)}
                accessibilityRole="button"
                accessibilityState={{ selected: sel }}
                className={`flex-1 flex-col items-center pt-1 rounded-xl ${wknd ? 'bg-amber-50/40' : ''}`}
              >
                <View
                  className={`w-10 h-10 items-center justify-center rounded-full ${
                    sel ? 'bg-black/10' : today ? 'bg-black/5' : ''
                  }`}
                >
                  <Text
                    className={`text-[13px] ${
                      sel ? 'font-bold text-neutral-900' : inMonth ? 'text-neutral-400' : 'text-neutral-300'
                    }`}
                  >
                    {d.getDate()}
                  </Text>
                </View>
                <View className="flex-row gap-0.5 h-[5px] mt-[3px]">
                  {dots.map((ev) => (
                    <View key={ev.id} className={`w-1.5 h-1.5 rounded-full ${catStyle(ev.cat).dot}`} />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      );
    }
    return out;
  }, [viewY, viewM, selectedK, todayK, dotsFor, catStyle]);

  return (
    <View>
      <View className="flex-row mb-1">
        {DOW.map((d) => (
          <Text
            key={d}
            className="flex-1 text-center text-[10px] font-extrabold uppercase tracking-widest text-neutral-400"
          >
            {d}
          </Text>
        ))}
      </View>

      {weeks}
    </View>
  );
}
