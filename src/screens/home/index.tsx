/**
 * Home dashboard: today-focused. One scroll hosts the templates strip, then
 * the selected day's tasks with its category filter. A List / Schedule toggle
 * switches between the checkable task list and the day timeline. The template
 * apply/editor sheets are screen-local state.
 */
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useMemo, useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { longWeekday, MONTHS } from '@/utils/date';
import { type TaskTemplate } from '@/utils/events';
import { C } from '@/utils/colors';
import { Icon } from '@/components/icon';
import { TemplatesStrip } from '@/components/templates-strip';
import { HomeEmptyState } from '@/components/home-empty-state';
import { TemplateSheet } from '@/components/template-sheet';
import { TemplateApplySheet } from '@/components/template-apply-sheet';
import { WeekStrip } from './week-strip';
import { TaskList } from './task-list';
import { DaySchedule } from './day-schedule';

export function HomeScreen() {
  const { selected, selectedK, todayK, monthEvents, toggleTask, showToast, categories, taskCount } = useAppState();

  const [applyFor, setApplyFor] = useState<TaskTemplate | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTpl, setEditorTpl] = useState<TaskTemplate | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  /** Task viewer mode: checkable list or day timeline. */
  const [view, setView] = useState<'list' | 'schedule'>('list');

  const openNew = () => {
    setEditorTpl(null);
    setEditorOpen(true);
  };
  const openEdit = (t: TaskTemplate) => {
    setApplyFor(null);
    setEditorTpl(t);
    setEditorOpen(true);
  };

  /** Base + custom categories with the "All Tasks" entry on top. */
  const filters = useMemo(
    () => [
      { id: 'all', label: 'All Tasks', dot: 'bg-brand-500' },
      ...categories.map((c) => ({ id: c.id, label: c.label, dot: c.dot })),
    ],
    [categories],
  );

  const active = filters.find((f) => f.id === filter) ?? filters[0];
  /** Fresh user: no tasks at all → show the empty-state illustration instead of the sections. */
  const isEmpty = taskCount === 0;

  const handleToggle = (id: string) => {
    const base = id.split('#')[0]; // recurring copies carry a `#<date-key>` suffix
    const ev = monthEvents.find((e) => e.id.split('#')[0] === base);
    const next = !ev?.done;
    toggleTask(base);
    showToast(next ? 'Nice — task done ✓' : 'Back on the list');
  };

  return (
    <View className="flex-1">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="px-4 pb-[150px]">
        {/* Month label above the week bar — follows the selected day. */}
        <Text className="text-center text-[17px] font-extrabold text-slate-800 mt-4 mb-2">
          {MONTHS[selected.getMonth()]} {selected.getFullYear()}
        </Text>

        <WeekStrip />

        {/* Today header — big label + view toggle, then date + task filter. */}
        <View className="relative z-30 mt-4 mb-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-[26px] font-extrabold text-slate-800">
              {selectedK === todayK ? 'Today' : longWeekday(selected)}
            </Text>
            <View className="flex-row rounded-full bg-white border border-brand-200/60 p-0.5">
              {(['list', 'schedule'] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setView(m)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: view === m }}
                  className={`px-3 py-1 rounded-full ${view === m ? 'bg-brand-500' : ''}`}
                >
                  <Text className={`text-[12px] font-extrabold ${view === m ? 'text-white' : 'text-slate-500'}`}>
                    {m === 'list' ? 'List' : 'Schedule'}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <View className="flex-row items-center justify-between">
            <Text className="text-[13px] font-semibold text-slate-400">
              {MONTHS[selected.getMonth()]} {selected.getDate()}, {selected.getFullYear()}
            </Text>
            <Pressable
              onPress={() => setFilterOpen((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel="Filter tasks"
              className="flex-row items-center gap-1 py-2 active:opacity-70"
            >
              <Text className="text-[13px] font-extrabold text-brand-900">{active.label}</Text>
              <Icon name="chevron-down" size={13} color={C.brand500} strokeWidth={3} />
            </Pressable>
          </View>

          {filterOpen && (
            <>
              <Pressable
                onPress={() => setFilterOpen(false)}
                className="absolute -top-40 -left-40 w-[9999px] h-[9999px]"
              />
              <View className="absolute right-0 top-16 w-[200px] bg-white rounded-2xl shadow-xl p-1.5 z-40">
                {filters.map((f) => {
                  const on = f.id === filter;
                  return (
                    <Pressable
                      key={f.id}
                      onPress={() => {
                        setFilter(f.id);
                        setFilterOpen(false);
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      className={`flex-row items-center gap-2.5 px-3 py-2.5 rounded-xl active:scale-[.97] ${
                        on ? 'bg-brand-50' : ''
                      }`}
                    >
                      <View className={`w-2.5 h-2.5 rounded-full ${f.dot}`} />
                      <Text className={`text-[13px] font-bold ${on ? 'text-brand-900' : 'text-slate-600'}`}>
                        {f.label}
                      </Text>
                      {on && (
                        <View className="ml-auto">
                          <Icon name="check" size={14} color={C.brand500} strokeWidth={3} />
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </View>

        {isEmpty ? (
          <HomeEmptyState />
        ) : (
          <>
            <TemplatesStrip onApply={setApplyFor} onNew={openNew} />

            {view === 'list' ? (
              <TaskList filter={filter} onToggle={handleToggle} />
            ) : (
              <DaySchedule filter={filter} />
            )}
          </>
        )}
      </ScrollView>

      <TemplateApplySheet
        visible={applyFor !== null}
        tpl={applyFor}
        onEdit={openEdit}
        onClose={() => setApplyFor(null)}
      />
      <TemplateSheet
        visible={editorOpen}
        tpl={editorTpl}
        onClose={() => setEditorOpen(false)}
      />
    </View>
  );
}
