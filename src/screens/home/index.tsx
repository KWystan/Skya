/**
 * Home dashboard: week-focused. One scroll hosts the week-long bar, the
 * templates strip, the selected day's agenda and daily notes, then the month
 * task list with its category filter (relocated from the old Activity tab).
 * The template apply/editor sheets are screen-local state.
 */
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useMemo, useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { MONTHS } from '@/utils/date';
import { type TaskTemplate } from '@/utils/events';
import { C } from '@/utils/colors';
import { Icon } from '@/components/icon';
import { TemplatesStrip } from '@/components/templates-strip';
import { HomeEmptyState } from '@/components/home-empty-state';
import { TemplateSheet } from '@/components/template-sheet';
import { TemplateApplySheet } from '@/components/template-apply-sheet';
import { WeekStrip } from './week-strip';
import { Agenda } from './agenda';
import { DailyNotes } from './daily-notes';
import { TaskList } from './task-list';

export function HomeScreen() {
  const { selected, monthEvents, toggleTask, showToast, viewM, categories, taskCount } = useAppState();

  const [applyFor, setApplyFor] = useState<TaskTemplate | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTpl, setEditorTpl] = useState<TaskTemplate | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [filterOpen, setFilterOpen] = useState(false);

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

  const count = useMemo(
    () => monthEvents.filter((ev) => filter === 'all' || ev.cat === filter).length,
    [monthEvents, filter],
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
      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="pb-[150px]">
        {/* Centered month label above the week bar — follows the selected day. */}
        <Text className="text-center text-[17px] font-extrabold text-slate-800 mt-4 mb-2">
          {MONTHS[selected.getMonth()]} {selected.getFullYear()}
        </Text>

        <WeekStrip />

        {isEmpty ? (
          <HomeEmptyState />
        ) : (
          <>
            <TemplatesStrip onApply={setApplyFor} onNew={openNew} />
            <Agenda />
            <DailyNotes />

            {/* Month task list with category filter */}
            <View className="relative z-30 mt-4">
              <View className="flex-row items-center justify-between mb-1">
                <Pressable
                  onPress={() => setFilterOpen((v) => !v)}
                  accessibilityRole="button"
                  accessibilityLabel="Filter tasks"
                  className="flex-row items-center gap-1.5 bg-white border border-brand-200 shadow-sm rounded-full pl-3.5 pr-2.5 py-2 active:scale-95"
                >
                  <View className={`w-2 h-2 rounded-full ${active.dot}`} />
                  <Text className="text-[13px] font-extrabold text-slate-700">{active.label}</Text>
                  <Icon name="chevron-down" size={12} color={C.slate400} strokeWidth={3} />
                </Pressable>
                <Text className="text-xs font-bold text-slate-400">
                  {count} task{count === 1 ? '' : 's'} · {MONTHS[viewM]}
                </Text>
              </View>

              {filterOpen && (
                <>
                  <Pressable
                    onPress={() => setFilterOpen(false)}
                    className="absolute -top-40 -left-40 w-[9999px] h-[9999px]"
                  />
                  <View className="absolute left-0 top-10 w-[200px] bg-white rounded-2xl shadow-xl border border-brand-200 p-1.5 z-40">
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

            <TaskList filter={filter} onToggle={handleToggle} />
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
