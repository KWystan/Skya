/**
 * Task list for the selected day. Renders plain content — the parent screen
 * provides the ScrollView. Rows toggle completion; recurring tasks cover the
 * day via their repeat rule and show their schedule instead of a date. Each
 * row: checkbox, title with a time · duration sub-line (or repeat/span for
 * untimed tasks), and a tappable mark on the right (6/6 progress pie, mood
 * emoji, or number — picker opens from the mark itself). Sorted by time
 * (scheduled tasks first, then untimed), then title.
 */
import { Pressable, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useEffect, useMemo, useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { timeLabel12 } from '@/utils/date';
import { durationLabel, isMulti, spanDays, taskColorByIndex, tickingLabel, type Priority } from '@/utils/events';
import { Checkbox } from '@/components/checkbox';
import { TaskMark } from '@/components/task-mark';
import { Icon } from '@/components/icon';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';

export function TaskList({
  filter,
  onToggle,
}: {
  filter: string;
  onToggle(id: string): void;
}) {
  const { selectedK, todayK, covering, openDetail, theme, runningTaskId, timerStartedAt } = useAppState();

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
      {items.map((ev, i) => {
        const done = ev.doneOn.includes(selectedK);
        // A task on a past day that was never checked off is "missed" — it
        // gets a rose highlight, but the checkbox stays tappable so the user
        // can still mark it done (completion is per-day).
        const missed = !done && selectedK < todayK;
        return (
        <Pressable
          key={ev.id}
          onPress={() => openDetail(ev)}
          accessibilityRole="button"
          className={`rounded-2xl shadow-sm p-3 flex-row gap-3 items-center mb-2 active:scale-[.98] ${
            done ? 'opacity-60' : ''
          }`}
          style={{
            backgroundColor: missed ? hexA('#F43F5E', 0.07) : theme.card,
            // Colored left edge (follows the rounded corners) + a soft glow
            // in the task's assigned color — rotated per row so adjacent
            // cards always show very different hues. Missed tasks switch to
            // a rose edge.
            borderLeftWidth: 4,
            borderLeftColor: missed ? '#F43F5E' : taskColorByIndex(i),
            shadowColor: missed ? '#F43F5E' : taskColorByIndex(i),
            shadowOpacity: 0.25,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 3 },
          }}
        >
          <Checkbox done={done} onToggle={() => onToggle(ev.id)} />
          <View className="flex-1 min-w-0">
            <Text
              className={`text-[14px] font-extrabold text-slate-800 ${done ? 'line-through text-slate-300' : ''}`}
              numberOfLines={1}
            >
              {ev.title}
            </Text>
            {(() => {
              // Live countdown while this task's timer runs and the task is
              // still unchecked/in progress.
              const running =
                !done &&
                !!ev.duration &&
                runningTaskId === ev.id.split('#')[0] &&
                timerStartedAt !== null;
              const priority = ev.priority === 'high' || ev.priority === 'important';
              if (!ev.time && !isMulti(ev) && !running && !ev.subs?.length && !priority && !missed) return null;
              return (
                <View className="flex-row items-center gap-1.5 mt-0.5">
                  {priority && <PriorityChip priority={ev.priority} />}
                  {missed && (
                    <View className="flex-row items-center gap-1 px-1.5 py-0.5 rounded-full bg-rose-100">
                      <Icon name="alert-triangle" size={8} color="#BE123C" strokeWidth={3} />
                      <Header className="text-[9px] font-bold" style={{ color: '#BE123C' }}>
                        MISSED
                      </Header>
                    </View>
                  )}
                  {ev.time ? (
                    <Header className="text-[11px] font-bold text-slate-400" numberOfLines={1}>
                      {timeLabel12(ev.time)}
                      {ev.duration ? ` · ${durationLabel(ev.duration)}` : ''}
                    </Header>
                  ) : isMulti(ev) ? (
                    <Header className="text-[11px] font-bold text-slate-400" numberOfLines={1}>
                      {`${spanDays(ev)} days`}
                    </Header>
                  ) : null}
                  {running && <CountdownPill duration={ev.duration!} startedAt={timerStartedAt!} />}
                  {!!ev.subs?.length && (
                    <View
                      className="flex-row items-center gap-1 px-1.5 py-0.5 rounded-full"
                      style={{ backgroundColor: theme.surface }}
                    >
                      <Icon name="list" size={9} color={C.slate500} strokeWidth={2.6} />
                      <Header className="text-[10px] font-bold" style={{ color: theme.textSoft }}>
                        {ev.subs.filter((s) => s.done).length}/{ev.subs.length}
                      </Header>
                    </View>
                  )}
                </View>
              );
            })()}
          </View>
          <TaskMark task={ev} />
        </Pressable>
        );
      })}
    </View>
  );
}

/** Priority label chip — only High (rose) and Important (amber). */
function PriorityChip({ priority }: { priority: Priority }) {
  const important = priority === 'important';
  const color = important ? '#B45309' : '#BE123C';
  return (
    <View
      className={`flex-row items-center gap-1 px-1.5 py-0.5 rounded-full ${important ? 'bg-amber-100' : 'bg-rose-100'}`}
    >
      <Icon name={important ? 'star' : 'alert-triangle'} size={8} color={color} strokeWidth={3} />
      <Header className="text-[9px] font-bold" style={{ color }}>
        {important ? 'IMPORTANT' : 'HIGH'}
      </Header>
    </View>
  );
}

/** Live countdown pill for a running task — ticks every second. */
function CountdownPill({ duration, startedAt }: { duration: number; startedAt: number }) {
  const { theme } = useAppState();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);
  void tick; // the interval above re-renders through this value

  const durSec = duration * 60;
  const remaining = Math.max(0, durSec - Math.floor((Date.now() - startedAt) / 1000));

  return (
    <View
      className="flex-row items-center gap-1 px-1.5 py-0.5 rounded-full"
      style={{ backgroundColor: hexA(theme.primary, 0.15) }}
    >
      <Icon name="clock" size={9} color={theme.primary} strokeWidth={2.6} />
      <Header className="text-[10px] font-bold" style={{ color: theme.textAccent }}>
        {tickingLabel(remaining)}
      </Header>
    </View>
  );
}
