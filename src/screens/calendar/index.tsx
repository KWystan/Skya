/**
 * Calendar screen: the fixed top row (view-aware selector + category filter +
 * Today) with the scrollable calendar below. Three view modes — Month
 * (default), Week and Year — all driven by the same date state (view month +
 * selected day), so switching views never resets the selection. The selected
 * day's details (date header + task list) render below in Month and Week
 * views. The category filter highlights one category's dots in every view.
 */
import { ScrollView, Pressable, View } from 'react-native';
import { MonthSelector } from './month-selector';
import { CalendarGrid } from './calendar-grid';
import { WeekGrid } from './week-grid';
import { YearGrid } from './year-grid';
import { TaskList } from '@/screens/home/task-list';
import { Header, Text } from '@/components/text';
import { useAppState } from '@/hooks/use-app-state';
import { longWeekday, MONTHS, parseKey, timeLabel12 } from '@/utils/date';
import { PRIORITY_META } from '@/utils/events';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';
import { Icon } from '@/components/icon';
import { useState } from 'react';

export function CalendarScreen() {
  const { selected, selectedK, covering, monthEvents, toggleTask, showToast, calendarView, setCalendarView, theme } =
    useAppState();
  /** 'all' or a category id — filters the calendar dots + day details. */
  const [catFilter, setCatFilter] = useState('all');
  /** Which summary tile is expanded ('day' | 'month' | 'priority' | null). */
  const [expanded, setExpanded] = useState<null | 'day' | 'month' | 'priority'>(null);

  const dayCount = covering(selectedK).length;
  // Schedule summary (all views, ignores the category filter):
  const dayTasks = covering(selectedK);
  const dayDone = dayTasks.filter((ev) => ev.doneOn.includes(selectedK)).length;
  const monthTotal = monthEvents.length;
  const monthDone = monthEvents.filter((ev) => ev.doneOn.includes(ev.start)).length;
  const prioTasks = monthEvents.filter(
    (ev) => ev.priority === 'high' || ev.priority === 'important',
  );

  const toggleExpand = (k: 'day' | 'month' | 'priority') =>
    setExpanded((prev) => (prev === k ? null : k));

  const handleToggle = (id: string) => {
    const base = id.split('#')[0]; // recurring copies carry a `#<date-key>` suffix
    const ev = monthEvents.find((e) => e.id.split('#')[0] === base);
    const next = !ev?.doneOn.includes(selectedK);
    toggleTask(base);
    showToast(next ? 'Nice — task done ✓' : 'Back on the list');
  };

  return (
    <View className="flex-1 px-4">
      <MonthSelector
        filter={catFilter}
        onFilterChange={setCatFilter}
        view={calendarView}
        onViewChange={setCalendarView}
      />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="pb-[150px]">
        <View className="mt-4">
          {calendarView === 'year' ? (
            <YearGrid filter={catFilter} onOpenMonth={() => setCalendarView('month')} />
          ) : calendarView === 'week' ? (
            <WeekGrid filter={catFilter} />
          ) : (
            <CalendarGrid filter={catFilter} />
          )}
        </View>

        {/* Schedule summary — expandable stat tiles. */}
        <View className="mt-4 flex-row gap-2">
          <StatTile
            label="Day"
            value={dayTasks.length > 0 ? `${dayDone}/${dayTasks.length}` : '—'}
            sub={dayTasks.length > 0 ? 'done' : 'no tasks'}
            accent={dayTasks.length > 0 && dayDone === dayTasks.length ? C.emerald400 : theme.primary}
            open={expanded === 'day'}
            onPress={() => toggleExpand('day')}
          />
          <StatTile
            label="Month"
            value={`${monthDone}/${monthTotal}`}
            sub="done"
            accent={monthTotal > 0 && monthDone === monthTotal ? C.emerald400 : theme.primary}
          />
          <StatTile
            label="Priority"
            value={prioTasks.length}
            sub="high / important"
            accent={prioTasks.length > 0 ? '#F59E0B' : theme.primary}
            open={expanded === 'priority'}
            onPress={() => toggleExpand('priority')}
          />
        </View>

        {/* Expanded tile content */}
        {expanded === 'day' && dayTasks.length > 0 && (
          <SummaryList
            rows={dayTasks.map((ev) => ({
              key: ev.id,
              title: ev.title,
              done: ev.doneOn.includes(selectedK),
              meta: ev.time ? timeLabel12(ev.time) : undefined,
            }))}
          />
        )}
        {expanded === 'priority' && prioTasks.length > 0 && (
          <SummaryList
            rows={prioTasks.map((ev) => ({
              key: ev.id,
              title: ev.title,
              done: ev.doneOn.includes(ev.start),
              meta: `${PRIORITY_META[ev.priority].label} · ${MONTHS[parseKey(ev.start).getMonth()]} ${parseKey(ev.start).getDate()}`,
            }))}
          />
        )}

        {/* Selected day's details — Month and Week views (Year is already dense). */}
        {calendarView !== 'year' && (
          <View className="mt-6">
            <View className="flex-row items-baseline justify-between mb-1">
              <Header className="text-[18px] font-extrabold text-slate-800">
                {longWeekday(selected)}, {MONTHS[selected.getMonth()]} {selected.getDate()}
              </Header>
              <Header className="text-[12px] font-bold text-slate-400">
                {dayCount === 0 ? 'No tasks' : `${dayCount} task${dayCount === 1 ? '' : 's'}`}
              </Header>
            </View>
            <TaskList filter={catFilter} onToggle={handleToggle} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

/** One stat tile in the schedule summary — tappable (optional) to expand. */
function StatTile({
  label,
  value,
  sub,
  accent,
  open,
  onPress,
}: {
  label: string;
  value: string | number;
  sub: string;
  accent: string;
  /** When omitted the tile is static (not expandable). */
  open?: boolean;
  onPress?(): void;
}) {
  const { theme } = useAppState();
  const body = (
    <>
      <View className="flex-row items-center justify-between">
        <Text className="text-[9px] font-extrabold uppercase tracking-widest" style={{ color: theme.textSoft }}>
          {label}
        </Text>
        {onPress && (
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size={10} color={C.slate400} strokeWidth={2.6} />
        )}
      </View>
      <Text className="text-[18px] font-extrabold text-slate-800 mt-0.5" style={{ color: accent }}>
        {value}
      </Text>
      <Text className="text-[9px] font-bold text-slate-400 mt-0.5">{sub}</Text>
    </>
  );
  const style = {
    backgroundColor: theme.card,
    borderColor: open ? accent : hexA(theme.border, 0.4),
    borderWidth: open ? 1.5 : 1,
  } as const;
  if (!onPress) {
    return (
      <View className="flex-1 rounded-2xl px-3 py-2.5 border" style={style}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      className="flex-1 rounded-2xl px-3 py-2.5 border active:scale-[.98]"
      style={style}
    >
      {body}
    </Pressable>
  );
}

/** Compact expandable list under a stat tile. */
function SummaryList({ rows }: { rows: { key: string; title: string; done: boolean; meta?: string }[] }) {
  const { theme } = useAppState();
  return (
    <View
      className="mt-2 rounded-2xl border overflow-hidden"
      style={{ backgroundColor: theme.card, borderColor: hexA(theme.border, 0.4) }}
    >
      {rows.map((r, i) => (
        <View
          key={r.key}
          className="flex-row items-center gap-2 px-3 py-2"
          style={i > 0 ? { borderTopWidth: 1, borderTopColor: hexA(theme.border, 0.25) } : undefined}
        >
          <Icon name="check" size={12} color={r.done ? C.emerald400 : C.slate300} strokeWidth={3} />
          <Text
            className={`flex-1 text-[13px] font-bold ${r.done ? 'line-through text-slate-400' : 'text-slate-800'}`}
            numberOfLines={1}
          >
            {r.title}
          </Text>
          {r.meta && <Header className="text-[10px] font-bold text-slate-400">{r.meta}</Header>}
        </View>
      ))}
    </View>
  );
}
