/**
 * Alerts screen: today's notification trail, derived from the same pure
 * rules as the OS scheduler (`computeAlerts`) so the in-app list always
 * matches what fires. Groups "Upcoming" (still to fire today) and "Earlier
 * today" (already delivered). Tapping a task alert opens its editor; other
 * alerts jump home to that date. A banner shows when OS permission is off.
 */
import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useAppState } from '@/hooks/use-app-state';
import { computeAlerts, fmtHM } from '@/utils/alerts';
import { getPermissionStatus } from '@/utils/notifications';
import { longWeekday, MONTHS } from '@/utils/date';
import { C } from '@/utils/colors';
import { Icon, type IconName } from '@/components/icon';

const KIND_META: Record<string, { icon: IconName; chip: string; iconColor: string }> = {
  task: { icon: 'clock', chip: 'bg-brand-50', iconColor: C.brand500 },
  note: { icon: 'repeat', chip: 'bg-violet-100', iconColor: '#A78BFA' },
  digest: { icon: 'sun', chip: 'bg-amber-100', iconColor: '#F59E0B' },
};

export function AlertsScreen() {
  const { tasks, notes, notifications, openEditTask, selectDate, theme } = useAppState();
  const [permission, setPermission] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');

  useEffect(() => {
    getPermissionStatus().then(setPermission);
  }, []);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const all = useMemo(
    () => computeAlerts(tasks, notes, notifications, today, 1, { includePast: true }),
    [tasks, notes, notifications, today],
  );

  const now = Date.now();
  const upcoming = all.filter((a) => a.at.getTime() > now);
  const earlier = all.filter((a) => a.at.getTime() <= now);

  const handlePress = (a: (typeof all)[number]) => {
    if (a.kind === 'task' && a.taskId) {
      const task = tasks.find((t) => t.id === a.taskId);
      if (task) {
        openEditTask(task);
        return;
      }
    }
    selectDate(a.dateK);
  };

  const renderItem = (a: (typeof all)[number]) => {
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

        {all.length === 0 ? (
          <View className="items-center py-14">
            <Text className="text-4xl mb-2">☁️</Text>
            <Text className="text-sm font-extrabold text-slate-600">All clear</Text>
            <Text className="text-xs font-semibold text-slate-400 mt-1">
              No reminders, nudges or digest scheduled for today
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

            {earlier.length > 0 && (
              <>
                <Header
                  className="text-[10px] font-extrabold uppercase tracking-widest mb-2"
                  style={{ color: theme.textSoft }}
                >
                  Earlier today
                </Header>
                <View className="gap-2">{earlier.map(renderItem)}</View>
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
