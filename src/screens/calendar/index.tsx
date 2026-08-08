/**
 * Calendar screen: the fixed top row (view-aware selector + category filter +
 * Today) with the scrollable calendar below. Three view modes — Month
 * (default), Week and Year — all driven by the same date state (view month +
 * selected day), so switching views never resets the selection. The selected
 * day's details (date header + task list) render below in Month and Week
 * views. The category filter highlights one category's dots in every view.
 */
import { ScrollView, View } from 'react-native';
import { MonthSelector } from './month-selector';
import { CalendarGrid } from './calendar-grid';
import { WeekGrid } from './week-grid';
import { YearGrid } from './year-grid';
import { TaskList } from '@/screens/home/task-list';
import { Header } from '@/components/text';
import { useAppState } from '@/hooks/use-app-state';
import { longWeekday, MONTHS } from '@/utils/date';
import { useState } from 'react';

export function CalendarScreen() {
  const { selected, selectedK, covering, monthEvents, toggleTask, showToast, calendarView, setCalendarView } =
    useAppState();
  /** 'all' or a category id — filters the calendar dots + day details. */
  const [catFilter, setCatFilter] = useState('all');

  const dayCount = covering(selectedK).length;

  const handleToggle = (id: string) => {
    const base = id.split('#')[0]; // recurring copies carry a `#<date-key>` suffix
    const ev = monthEvents.find((e) => e.id.split('#')[0] === base);
    const next = !ev?.done;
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
