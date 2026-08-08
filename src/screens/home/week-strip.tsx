/**
 * Horizontally scrollable 7-day strip centred on the selected date's week.
 * The active day gets a soft translucent circle with a TODAY tag; inactive
 * days use muted neutral text. Up to three category dots sit below each date.
 */
import { Pressable, ScrollView, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useAppState } from '@/hooks/use-app-state';
import { addDays, DOW, keyOf, mondayOf } from '@/utils/date';
import { taskColorByIndex } from '@/utils/events';

export function WeekStrip() {
  const { selected, selectedK, todayK, dotsFor, selectDate } = useAppState();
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
            {/* TODAY tag (or an equal-height spacer) keeps the row aligned —
                only on the real today, not on whichever day is selected. */}
            <View className="h-3.5 items-center justify-center">
              {k === todayK && <Text className="text-[10px] font-bold text-neutral-800">TODAY</Text>}
            </View>
            <Text
              className={`text-[10px] uppercase ${sel ? 'font-bold text-neutral-900' : 'font-extrabold text-neutral-600'}`}
            >
              {DOW[i]}
            </Text>
            <View
              style={{
                width: 44,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 22,
                // overflow hidden forces the rounded clip on Android — toggling
                // the background color on selection can otherwise square the
                // corners.
                overflow: 'hidden',
                // Always-painted circle: selected day strongest, today lighter,
                // other days get no background.
                backgroundColor: sel
                  ? 'rgba(0,0,0,0.10)'
                  : k === todayK
                    ? 'rgba(0,0,0,0.05)'
                    : 'rgba(0,0,0,0)',
              }}
            >
              <Header className={`text-[16px] ${sel ? 'font-bold text-neutral-900' : 'text-neutral-700'}`}>
                {d.getDate()}
              </Header>
            </View>
            <View className="flex-row gap-0.5 h-1">
              {dots.map((ev, i) => (
                <View
                  key={ev.id}
                  className="w-1 h-1 rounded-full"
                  style={{ backgroundColor: taskColorByIndex(i) }}
                />
              ))}
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
