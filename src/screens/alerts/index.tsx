/**
 * Alerts screen: a "Priority tasks" section (High / Important tasks with
 * their dates — tapping opens the task detail modal, same as the home
 * screen, with Edit inside), then today's notification trail derived from
 * the same pure rules as the OS scheduler (`computeAlerts`). Groups
 * "Upcoming" and "Earlier today". A banner shows when OS permission is off.
 */
import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useAppState } from '@/hooks/use-app-state';
import { computeAlerts, fmtHM } from '@/utils/alerts';
import { getPermissionStatus } from '@/utils/notifications';
import { longWeekday, MONTHS } from '@/utils/date';
import { fmtRange, PRIORITY_META } from '@/utils/events';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';
import { Icon, type IconName } from '@/components/icon';

const KIND_META: Record<string, { icon: IconName; chip: string; iconColor: string }> = {
  task: { icon: 'clock', chip: 'bg-brand-50', iconColor: C.brand500 },
  note: { icon: 'repeat', chip: 'bg-violet-100', iconColor: '#A78BFA' },
  digest: { icon: 'sun', chip: 'bg-amber-100', iconColor: '#F59E0B' },
};

export function AlertsScreen() {
  const { tasks, notes, notifications, openEditTask, openDetail, selectDate, theme, catStyle } = useAppState();
  const [permission, setPermission] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');

  useEffect(() => {
    getPermissionStatus().then(setPermission);
  }, []);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  /** Undone High / Important tasks, soonest deadline first. */
  const priorityTasks = useMemo(
    () =>
      tasks
        .filter(
          (t) =>
            (t.priority === 'high' || t.priority === 'important') &&
            // Done is per-day — a task completed on its own start date is out.
            !t.doneOn.includes(t.start),
        )
        .sort((a, b) => (a.start < b.start ? -1 : 1)),
    [tasks],
  );

  /** Upcoming reminders only — task reminders + note nudges (no digest, no past). */
  const upcoming = useMemo(
    () =>
      computeAlerts(tasks, notes, notifications, today, 1)
        .filter((a) => a.kind !== 'digest')
        .filter((a) => a.at.getTime() > Date.now()),
    [tasks, notes, notifications, today],
  );

  const handlePress = (a: (typeof upcoming)[number]) => {
    if (a.kind === 'task' && a.taskId) {
      const task = tasks.find((t) => t.id === a.taskId);
      if (task) {
        openEditTask(task);
        return;
      }
    }
    selectDate(a.dateK);
  };

  const renderItem = (a: (typeof upcoming)[number]) => {
    const meta = KIND_META[a.kind] ?? KIND_META.task;
    return (
      <Pressable
        key={a.id}
        onPress={() => handlePress(a)}
        accessibilityRole="button"
        accessibilityLabel={a.title}
        className="rounded-2xl shadow-sm p-3 flex-row items-center gap-3 active:scale-[.98]"
        style={{ backgroundColor: theme.card }}
      >
        <View className={`w-9 h-9 rounded-xl items-center justify-center ${meta.chip}`}>
          <Icon name={meta.icon} size={17} color={meta.iconColor} strokeWidth={2.4} />
        </View>
        <View className="flex-1 min-w-0">
          <Text className="text-[14px] font-extrabold text-slate-800" numberOfLines={1}>
            {a.title}
          </Text>
          <Header className="text-[11px] font-bold text-slate-400 mt-0.5" numberOfLines={1}>
            {a.body}
          </Header>
        </View>
        <Text className="text-[12px] font-bold text-slate-500">{fmtHM(a.at)}</Text>
      </Pressable>
    );
  };

  return (
    <View className="flex-1">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="px-4 pb-[150px]">
        <Header className="text-[26px] font-extrabold text-slate-800 mt-4 mb-1">Alerts</Header>
        <Header className="text-[13px] font-semibold text-slate-400 mb-4">
          {longWeekday(today)}, {MONTHS[today.getMonth()]} {today.getDate()}
        </Header>

        {permission === 'denied' && (
          <Pressable
            onPress={() => Linking.openSettings()}
            accessibilityRole="button"
            className="rounded-2xl p-3 flex-row items-center gap-3 mb-4 active:opacity-80"
            style={{ backgroundColor: theme.surface }}
          >
            <Icon name="alert-triangle" size={16} color={C.amber500} strokeWidth={2.4} />
            <Text className="flex-1 text-[12px] font-bold text-slate-600">
              Notifications are off — reminders won't arrive. Tap to open Settings.
            </Text>
          </Pressable>
        )}

        {/* ── Priority tasks (High / Important) with their dates — tap to open
            the task detail modal (same as the home screen), edit lives inside. */}
        {priorityTasks.length > 0 && (
          <View className="mb-5">
            <View className="flex-row items-center gap-1.5 mb-2 mt-1">
              <Header
                className="text-[10px] font-extrabold uppercase tracking-widest"
                style={{ color: theme.textSoft }}
              >
                Priority tasks
              </Header>
              <View
                className="px-1.5 py-0.5 rounded-full"
                style={{ backgroundColor: hexA(theme.primary, 0.12) }}
              >
                <Text className="text-[10px] font-extrabold" style={{ color: theme.primary }}>
                  {priorityTasks.length}
                </Text>
              </View>
            </View>
            <View className="gap-2">
              {priorityTasks.map((t) => {
                const important = t.priority === 'important';
                const c = catStyle(t.cat);
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => openDetail(t)}
                    accessibilityRole="button"
                    accessibilityLabel={t.title}
                    className="rounded-2xl shadow-sm p-3 flex-row items-center gap-3 active:scale-[.98]"
                    style={{ backgroundColor: theme.card }}
                  >
                    <View
                      className={`w-9 h-9 rounded-xl items-center justify-center ${important ? 'bg-amber-100' : 'bg-rose-100'}`}
                    >
                      <Icon
                        name={PRIORITY_META[t.priority].icon}
                        size={17}
                        color={important ? '#F59E0B' : '#F43F5E'}
                        strokeWidth={2.4}
                      />
                    </View>
                    <View className="flex-1 min-w-0">
                      <Text className="text-[14px] font-extrabold text-slate-800" numberOfLines={1}>
                        {t.title}
                      </Text>
                      <View className="flex-row items-center gap-1.5 mt-0.5">
                        <Header className="text-[11px] font-bold text-slate-400" numberOfLines={1}>
                          {fmtRange(t)}
                        </Header>
                        <View className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: c.color }} />
                      </View>
                    </View>
                    <Text
                      className="text-[11px] font-extrabold"
                      style={{ color: important ? '#B45309' : '#BE123C' }}
                    >
                      {PRIORITY_META[t.priority].label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {priorityTasks.length === 0 && upcoming.length === 0 ? (
          <View className="items-center py-14">
            <Text className="text-4xl mb-2">🔔</Text>
            <Text className="text-sm font-extrabold text-slate-600">No reminders yet</Text>
            <Text className="text-xs font-semibold text-slate-400 mt-1 text-center leading-[18px]">
              Add a reminder to a task or a routine to see it here
            </Text>
          </View>
        ) : (
          <>
            {upcoming.length > 0 && (
              <>
                <Header
                  className="text-[10px] font-extrabold uppercase tracking-widest mb-2 mt-1"
                  style={{ color: theme.textSoft }}
                >
                  Upcoming
                </Header>
                <View className="gap-2 mb-5">{upcoming.map(renderItem)}</View>
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
