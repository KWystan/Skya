/**
 * Home dashboard: today-focused. One scroll hosts the templates strip, then
 * the selected day's tasks with its category filter. A List / Schedule toggle
 * switches between the checkable task list and the day timeline. The template
 * apply/editor sheets are screen-local state.
 */
import { Pressable, ScrollView, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useMemo, useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { longWeekday, MONTHS } from '@/utils/date';
import { type TaskTemplate } from '@/utils/events';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';
import { Icon, type IconName } from '@/components/icon';
import { TemplatesStrip } from '@/components/templates-strip';
import { TemplateSheet } from '@/components/template-sheet';
import { TemplateApplySheet } from '@/components/template-apply-sheet';
import { WeekStrip } from './week-strip';
import { TaskList } from './task-list';
import { DaySchedule } from './day-schedule';

export function HomeScreen() {
  const { selected, selectedK, todayK, covering, monthEvents, toggleTask, showToast, categories, theme } =
    useAppState();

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
  const filters = useMemo<Array<{ id: string; label: string; dot: string; icon: IconName }>>(
    () => [
      { id: 'all', label: 'All Tasks', dot: 'bg-brand-500', icon: 'layers' },
      ...categories.map((c) => ({ id: c.id, label: c.label, dot: c.dot, icon: c.icon })),
    ],
    [categories],
  );

  const active = filters.find((f) => f.id === filter) ?? filters[0];

  /** Unchecked tasks on a past day — highlighted as missed below the title. */
  const missedCount = useMemo(
    () => (selectedK < todayK ? covering(selectedK).filter((t) => !t.doneOn.includes(selectedK)).length : 0),
    [selectedK, todayK, covering],
  );

  const handleToggle = (id: string) => {
    const base = id.split('#')[0]; // recurring copies carry a `#<date-key>` suffix
    const ev = monthEvents.find((e) => e.id.split('#')[0] === base);
    const next = !ev?.doneOn.includes(selectedK);
    toggleTask(base);
    showToast(next ? 'Nice — task done ✓' : 'Back on the list');
  };

  return (
    <View className="flex-1">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="px-4 pb-[150px]">
        {/* Month label above the week bar — follows the selected day. */}
        <Header className="text-center text-[17px] font-extrabold text-slate-800 mt-4 mb-2">
          {MONTHS[selected.getMonth()]} {selected.getFullYear()}
        </Header>

        <WeekStrip />

        {/* Today header — title with compact filter + view toggle on one row. */}
        <View className="relative z-30 mt-4 mb-3">
          <View className="flex-row items-center justify-between">
            <Header className="text-[26px] font-extrabold text-slate-800">
              {selectedK === todayK ? 'Today' : longWeekday(selected)}
            </Header>
            <View className="flex-row items-center gap-1.5">
              <Pressable
                onPress={() => setFilterOpen((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel="Filter tasks"
                className="h-8 px-2 flex-row items-center gap-1 rounded-full active:opacity-70"
                style={{ backgroundColor: hexA(theme.card, 0.85) }}
              >
                <Icon name={active.icon} size={13} color={C.slate800} strokeWidth={2.4} />
                <Icon name="chevron-down" size={10} color={C.slate800} strokeWidth={3} />
              </Pressable>
              <View
                className="flex-row p-0.5 rounded-full"
                style={{ backgroundColor: hexA(theme.card, 0.85) }}
              >
                {(['list', 'schedule'] as const).map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => setView(m)}
                    accessibilityRole="button"
                    accessibilityLabel={m === 'list' ? 'List view' : 'Schedule view'}
                    accessibilityState={{ selected: view === m }}
                    className="w-7 h-7 rounded-full items-center justify-center active:scale-95"
                    style={view === m ? { backgroundColor: theme.primary } : undefined}
                  >
                    <Icon
                      name={m === 'list' ? 'list' : 'clock'}
                      size={13}
                      color={view === m ? theme.onPrimary : C.slate600}
                      strokeWidth={2.4}
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
          <Header
            className={`text-[13px] font-semibold ${missedCount > 0 ? 'text-rose-500 font-extrabold' : 'text-slate-400'}`}
          >
            {MONTHS[selected.getMonth()]} {selected.getDate()}, {selected.getFullYear()}
            {missedCount > 0 ? ` · ${missedCount} missed` : ''}
          </Header>

          {filterOpen && (
            <>
              <Pressable
                onPress={() => setFilterOpen(false)}
                className="absolute -top-40 -left-40 w-[9999px] h-[9999px]"
              />
              <View
                className="absolute right-0 top-14 w-[200px] rounded-2xl shadow-xl p-1.5 z-40"
                style={{ backgroundColor: theme.card }}
              >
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
                      className="flex-row items-center gap-2.5 px-3 py-2.5 rounded-xl active:scale-[.97]"
                      style={on ? { backgroundColor: theme.surface } : undefined}
                    >
                      <View
                        className="w-6 h-6 rounded-lg items-center justify-center"
                        style={on ? { backgroundColor: theme.surface } : undefined}
                      >
                        <Icon
                          name={f.icon}
                          size={13}
                          color={on ? theme.textAccent : C.slate500}
                          strokeWidth={2.4}
                        />
                      </View>
                      <Text
                        style={on ? { color: theme.textAccent } : undefined}
                        className={`text-[13px] font-bold ${on ? '' : 'text-slate-600'}`}
                      >
                        {f.label}
                      </Text>
                      {on && (
                        <View className="ml-auto">
                          <Icon name="check" size={14} color={theme.primary} strokeWidth={3} />
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </View>

        <TemplatesStrip onApply={setApplyFor} onNew={openNew} />

        {view === 'list' ? (
          <TaskList filter={filter} onToggle={handleToggle} />
        ) : (
          <DaySchedule filter={filter} />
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
