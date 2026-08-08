/**
 * Year view: all 12 months of `viewY` in a responsive 3-per-row grid. Each
 * mini-month shows its name plus a compact Mon-first day grid. Tapping a day
 * selects it and jumps to Month view; tapping the month name does the same.
 */
import { Pressable, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useAppState } from '@/hooks/use-app-state';
import { addDays, daysInMonth, keyOf, mondayOf, MONTHS } from '@/utils/date';
import { DayCell } from './day-cell';

export function YearGrid({
  filter = 'all',
  onOpenMonth,
}: {
  filter?: string;
  /** Switch to month view (e.g. after tapping a day or month name). */
  onOpenMonth(): void;
}) {
  const { viewY, selectedK, selectDate, setViewMonth } = useAppState();
  const today = new Date();

  const openMonth = (m: number) => {
    setViewMonth(viewY, m);
    onOpenMonth();
  };

  const openDay = (k: string) => {
    selectDate(k);
    onOpenMonth();
  };

  return (
    <View className="flex-row flex-wrap">
      {MONTHS.map((name, m) => {
        const dim = daysInMonth(viewY, m);
        const offset = (new Date(viewY, m, 1, 12).getDay() + 6) % 7;
        const gridStart = mondayOf(new Date(viewY, m, 1, 12));
        const nWeeks = Math.ceil((offset + dim) / 7);
        const isCurrentMonth = viewY === today.getFullYear() && m === today.getMonth();

        return (
          <View key={name} className="w-1/3 px-1 mb-3">
            <Pressable
              onPress={() => openMonth(m)}
              accessibilityRole="button"
              accessibilityLabel={`Open ${name} ${viewY}`}
              className="self-start active:opacity-70"
            >
              <Header
                className={`text-[11px] font-extrabold mb-1 ${
                  isCurrentMonth ? 'text-slate-900' : 'text-slate-500'
                }`}
              >
                {name}
              </Header>
            </Pressable>

            <View className="rounded-xl p-1" style={{ backgroundColor: 'rgba(0,0,0,0.03)' }}>
              {Array.from({ length: nWeeks }, (_, w) => {
                const ws = addDays(gridStart, w * 7);
                return (
                  <View key={w} className="flex-row">
                    {Array.from({ length: 7 }, (_, i) => {
                      const d = addDays(ws, i);
                      return (
                        <DayCell
                          key={keyOf(d)}
                          date={d}
                          compact
                          inMonth={d.getMonth() === m}
                          filter={filter}
                          onPress={openDay}
                        />
                      );
                    })}
                  </View>
                );
              })}
            </View>

            {/* The selected day's month marker (keeps the selection visible). */}
            {selectedK.startsWith(`${viewY}-${String(m + 1).padStart(2, '0')}-`) && (
              <Text className="text-[8px] font-bold text-slate-400 text-center mt-0.5">●</Text>
            )}
          </View>
        );
      })}
    </View>
  );
}
