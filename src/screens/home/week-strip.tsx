/**
 * Horizontally scrollable 7-day strip centred on the selected date's week.
 * The active day gets a soft translucent circle with a TODAY tag; inactive
 * days use muted neutral text. Up to three category dots sit below each date.
 */
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useAppState } from '@/hooks/use-app-state';
import { addDays, DOW, keyOf, mondayOf } from '@/utils/date';

export function WeekStrip() {
  const { selected, selectedK, dotsFor, selectDate, catStyle } = useAppState();
  const ws = mondayOf(selected);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="flex-1"
      contentContainerClassName="flex-row gap-1.5 py-1"
    >
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(ws, i);
        const k = keyOf(d);
        const sel = k === selectedK;
        const dots = dotsFor(k).slice(0, 3);
        return (
          <Pressable
            key={k}
            onPress={() => selectDate(k)}
            accessibilityRole="button"
            accessibilityLabel={keyOf(d)}
            accessibilityState={{ selected: sel }}
            className="flex-1 min-w-[44px] flex-col items-center gap-1 py-2 rounded-2xl active:scale-95"
          >
            {/* TODAY tag (or an equal-height spacer) keeps the row aligned. */}
            <View className="h-3.5 items-center justify-center">
              {sel && <Text className="text-[10px] font-bold text-neutral-800">TODAY</Text>}
            </View>
            <Text
              className={`text-[10px] uppercase ${sel ? 'font-bold text-neutral-900' : 'font-extrabold text-neutral-400'}`}
            >
              {DOW[i][0]}
            </Text>
            <View className={`w-10 h-10 items-center justify-center rounded-full ${sel ? 'bg-black/10' : ''}`}>
              <Text className={`text-[13px] ${sel ? 'font-bold text-neutral-900' : 'text-neutral-400'}`}>
                {d.getDate()}
              </Text>
            </View>
            <View className="flex-row gap-0.5 h-1">
              {dots.map((ev) => (
                <View key={ev.id} className={`w-1 h-1 rounded-full ${catStyle(ev.cat).dot}`} />
              ))}
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
