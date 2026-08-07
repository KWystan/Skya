/**
 * Month task list for the visible month, grouped by start date and filtered by
 * category. Renders plain content — the parent screen provides the ScrollView.
 * Rows toggle completion; the group header shows the start weekday. Recurring
 * tasks are deduped to one row (their per-day occurrences share a base id) and
 * show their repeat schedule instead of "All day".
 */
import { Text, View } from 'react-native';
import { useMemo } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { MONTHS, parseKey, shortWeekday } from '@/utils/date';
import { fmtRange, isMulti, repeatLabelRule, spanDays } from '@/utils/events';
import { C } from '@/utils/colors';
import { Checkbox } from '@/components/checkbox';
import { Icon } from '@/components/icon';

/** Base id for an event — strips the `#<date-key>` suffix of recurring copies. */
const baseId = (id: string): string => id.split('#')[0];

export function TaskList({
  filter,
  onToggle,
}: {
  filter: string;
  onToggle(id: string): void;
}) {
  const { monthEvents, catStyle } = useAppState();

  const groups = useMemo(() => {
    const list = monthEvents
      .filter((ev) => filter === 'all' || ev.cat === filter)
      .sort((a, b) => (a.start === b.start ? (a.end < b.end ? -1 : 1) : a.start < b.start ? -1 : 1));

    // Keep one row per recurring task (first occurrence in the month), and
    // rewrite its id back to the base so toggling updates the real task.
    const seen = new Set<string>();
    const dedup: typeof list = [];
    for (const ev of list) {
      const b = baseId(ev.id);
      if (seen.has(b)) continue;
      seen.add(b);
      dedup.push(ev.id === b ? ev : { ...ev, id: b });
    }

    const map = new Map<string, typeof dedup>();
    for (const ev of dedup) {
      const arr = map.get(ev.start);
      if (arr) arr.push(ev);
      else map.set(ev.start, [ev]);
    }
    return map;
  }, [monthEvents, filter]);

  const count = [...groups.values()].reduce((n, arr) => n + arr.length, 0);

  if (count === 0) {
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
    <>
      {[...groups.entries()].map(([k, evs]) => {
        const d = parseKey(k);
        return (
          <View key={k}>
            <View className="flex-row items-center gap-2 mt-4 mb-2">
              <View className="w-1.5 h-1.5 rounded-full bg-brand-500" />
              <Text className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                {shortWeekday(d)} · {MONTHS[d.getMonth()]} {d.getDate()}
              </Text>
              <View className="flex-1 h-px bg-brand-200/40" />
            </View>
            {evs.map((ev) => {
              const c = catStyle(ev.cat);
              const rec = ev.repeat && ev.repeat.freq !== 'none';
              return (
                <View
                  key={ev.id}
                  className={`bg-white rounded-2xl border border-brand-200/60 shadow-sm p-3 flex-row gap-3 items-center mb-2 ${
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
                    <View className="flex-row items-center gap-2 mt-1 flex-wrap">
                      <View className={`flex-row items-center gap-1 px-2 py-0.5 rounded-full ${c.chip}`}>
                        <Icon name={c.icon} size={10} color={C.slate600} strokeWidth={2.4} />
                        <Text className="text-[10px] font-extrabold">{c.label}</Text>
                      </View>
                      {rec ? (
                        <View className="flex-row items-center gap-1">
                          <Icon name="repeat" size={10} color={C.slate400} strokeWidth={2.6} />
                          <Text className="text-[11px] font-bold text-slate-400" numberOfLines={1}>
                            {repeatLabelRule(ev.repeat!)}
                          </Text>
                        </View>
                      ) : (
                        <Text className="text-[11px] font-bold text-slate-400">
                          {isMulti(ev) ? `${fmtRange(ev)} · ${spanDays(ev)}d` : 'All day'}
                        </Text>
                      )}
                      {ev.priority === 'high' && (
                        <View className="flex-row items-center gap-0.5">
                          <Icon name="alert-triangle" size={10} color={C.amber500} strokeWidth={2.4} />
                          <Text className="text-[10px] font-extrabold text-amber-500">High</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <View className={`w-1 h-9 rounded-full ${c.bar}`} />
                </View>
              );
            })}
          </View>
        );
      })}
    </>
  );
}
