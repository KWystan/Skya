/**
 * Week view: a single 7-column row (Mon–Sun) anchored on the week containing
 * the selected date. Each column shows the weekday label, a DayCell and the
 * task count. Tapping a day selects it (stays in week view); the selected
 * day's details render below in the calendar screen.
 */
import { View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useAppState } from '@/hooks/use-app-state';
import { addDays, DOW, keyOf, mondayOf } from '@/utils/date';
import { DayCell } from './day-cell';

export function WeekGrid({ filter = 'all' }: { filter?: string }) {
  const { selected, selectedK, covering, selectDate } = useAppState();
  const ws = mondayOf(selected);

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

      <View className="flex-row">
        {Array.from({ length: 7 }, (_, i) => {
          const d = addDays(ws, i);
          const k = keyOf(d);
          const count = covering(k).length;
          const sel = k === selectedK;
          return (
            <View key={k} className="flex-1 flex-col items-center gap-1 py-1">
              <DayCell date={d} filter={filter} onPress={selectDate} />
              <Header className={`text-[10px] font-bold ${sel ? 'text-neutral-900' : 'text-slate-400'}`}>
                {count > 0 ? count : ''}
              </Header>
            </View>
          );
        })}
      </View>
    </View>
  );
}
