/**
 * Task list for the selected day. Renders plain content — the parent screen
 * provides the ScrollView. Rows toggle completion; recurring tasks cover the
 * day via their repeat rule and show their schedule instead of a date. Sorted
 * by time (scheduled tasks first, then untimed), then title.
 */
import { Pressable, Text, View } from 'react-native';
import { useMemo } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { timeLabel12 } from '@/utils/date';
import { isMulti, repeatLabelRule, spanDays } from '@/utils/events';
import { Checkbox } from '@/components/checkbox';

export function TaskList({
  filter,
  onToggle,
}: {
  filter: string;
  onToggle(id: string): void;
}) {
  const { selectedK, covering, catStyle, openEditTask } = useAppState();

  const items = useMemo(() => {
    const list = covering(selectedK).filter((ev) => filter === 'all' || ev.cat === filter);
    return list.sort((a, b) => {
      const ta = a.time ?? '99:99';
      const tb = b.time ?? '99:99';
      if (ta !== tb) return ta < tb ? -1 : 1;
      return a.title.localeCompare(b.title);
    });
  }, [covering, selectedK, filter]);

  if (items.length === 0) {
    return (
      <View className="items-center py-10">
        <Text className="text-4xl mb-2">☁️</Text>
        <Text className="text-sm font-extrabold text-slate-600">Nothing here yet</Text>
        <Text className="text-xs font-semibold text-slate-400 mt-1">
          Try another filter or add a task with ＋
        </Text>
      </View>
    );
  }

  return (
    <View className="gap-2 mt-2">
      {items.map((ev) => {
        const c = catStyle(ev.cat);
        const rec = ev.repeat && ev.repeat.freq !== 'none';
        return (
          <Pressable
            key={ev.id}
            onPress={() => openEditTask(ev)}
            accessibilityRole="button"
            className={`bg-white rounded-2xl shadow-sm p-3 flex-row gap-3 items-center mb-2 active:scale-[.98] ${
              ev.done ? 'opacity-60' : ''
            }`}
          >
            <Checkbox done={ev.done} onToggle={() => onToggle(ev.id)} />
            <View className="flex-1 min-w-0">
              <Text
                className={`text-[14px] font-extrabold text-slate-800 ${ev.done ? 'line-through text-slate-300' : ''}`}
                numberOfLines={1}
              >
                {ev.title}
              </Text>
              {rec || isMulti(ev) ? (
                <Text className="text-[11px] font-bold text-slate-400 mt-0.5" numberOfLines={1}>
                  {rec ? repeatLabelRule(ev.repeat!) : `${spanDays(ev)} days`}
                </Text>
              ) : null}
            </View>
            {ev.time ? (
              <Text className="text-[11px] font-bold text-brand-900 bg-brand-50 px-2 py-0.5 rounded-full">
                {timeLabel12(ev.time)}
              </Text>
            ) : null}
            <View className={`w-1 h-9 rounded-full ${c.bar}`} />
          </Pressable>
        );
      })}
    </View>
  );
}
