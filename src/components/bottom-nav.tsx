/**
 * Floating 5-slot bottom navigation. Home / Calendar / Profile route to real
 * screens; the raised ＋ opens the add-task modal; Alerts is a prototype
 * placeholder that surfaces a toast.
 */
import { Pressable, View } from 'react-native';
import { Text } from '@/components/text';
import { useMemo } from 'react';
import { usePathname, useRootNavigationState, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '@/hooks/use-app-state';
import { computeAlerts } from '@/utils/alerts';
import { keyOf } from '@/utils/date';
import { C } from '@/utils/colors';
import { Gradient } from './gradient';
import { Icon, type IconName } from './icon';

/**
 * Root-layout chrome. Rendered as a sibling of the `<Stack>`, i.e. inside the
 * NavigationContainer but before the first navigation state is ready — on a
 * cold start / Fast Refresh the context can be briefly missing, which would
 * make the navigation hooks in the inner component throw
 * ("Couldn't find a navigation context. Have you wrapped your app with
 * 'NavigationContainer'?"). Wait for `useRootNavigationState()` to populate
 * (the standard expo-router gate for navigation-aware chrome) so the hooks
 * only ever run once the navigator is mounted.
 */
export function BottomNav() {
  const rootNavigationState = useRootNavigationState();
  if (!rootNavigationState?.key) return null;
  return <BottomNavContent />;
}

function BottomNavContent() {
  const { openSheet, theme, tasks, notes, notifications } = useAppState();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  // Red dot when today still has alerts to fire. NOTE: every hook must run on
  // every render — this memo lives BEFORE the edit-task early return, or the
  // hook count would drop when navigating there ("Rendered fewer hooks…").
  const hasUpcoming = useMemo(() => {
    if (pathname === '/edit-task') return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return computeAlerts(tasks, notes, notifications, today, 1).length > 0;
  }, [tasks, notes, notifications, pathname]);

  // Urgent count: undone High/Important tasks whose start date is today or
  // earlier (overdue + today). Mirrors the Alerts screen's priority filter,
  // narrowed to "needs attention right now".
  const priorityCount = useMemo(() => {
    if (pathname === '/edit-task') return 0;
    const todayK = keyOf(new Date());
    return tasks.filter(
      (t) =>
        (t.priority === 'high' || t.priority === 'important') &&
        !t.doneOn.includes(t.start) &&
        t.start <= todayK,
    ).length;
  }, [tasks, pathname]);

  if (pathname === '/edit-task' || pathname === '/privacy' || pathname === '/terms' || pathname === '/login') return null;

  return (
    <View
      pointerEvents="box-none"
      className="absolute left-0 right-0 items-center z-40"
      style={{ bottom: 12 + insets.bottom }}
    >
      <View
        className="w-[92%] max-w-[400px] rounded-[30px] h-[72px] flex-row items-center justify-around px-3"
        style={{ backgroundColor: theme.card }}
      >
        <NavSlot
          active={pathname === '/'}
          onPress={() => router.push('/')}
          name="home"
          label="Home"
        />
        <NavSlot
          active={pathname === '/calendar'}
          onPress={() => router.push('/calendar')}
          name="calendar"
          label="Calendar"
        />

        <Pressable
          onPress={openSheet}
          accessibilityRole="button"
          accessibilityLabel="Add task"
          className="w-[58px] h-[58px] -mt-8 rounded-full active:scale-90"
          style={{
            shadowColor: theme.primary,
            shadowOpacity: 0.4,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 6 },
          }}
        >
          <Gradient
            colors={theme.primaryGradient}
            className="w-full h-full rounded-full items-center justify-center border-4 overflow-hidden"
            style={{ borderColor: theme.surface }}
          >
            <Icon name="plus" size={26} color={C.white} strokeWidth={2.6} />
          </Gradient>
        </Pressable>

        <NavSlot
          active={pathname === '/alerts'}
          onPress={() => router.push('/alerts')}
          name="bell"
          label="Alerts"
          badge={hasUpcoming && priorityCount === 0}
          count={priorityCount}
        />
        <NavSlot
          active={pathname === '/profile'}
          onPress={() => router.push('/profile')}
          name="user"
          label="Profile"
        />
      </View>
    </View>
  );
}

function NavSlot({
  active,
  onPress,
  name,
  label,
  badge,
  count,
}: {
  active: boolean;
  onPress(): void;
  name: IconName;
  label: string;
  badge?: boolean;
  /** Urgent count shown as a pill (overrides the dot). */
  count?: number;
}) {
  const { theme } = useAppState();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      className="flex-1 items-center justify-center gap-0.5 py-1 active:scale-90"
    >
      <View className="relative">
        <Icon name={name} size={22} color={active ? theme.primary : C.slate400} filled />
        {count ? (
          <View className="absolute -top-1.5 -right-3 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 border-2 border-white items-center justify-center">
            <Text className="text-[9px] font-extrabold text-white leading-none">
              {count > 9 ? '9+' : count}
            </Text>
          </View>
        ) : (
          badge && (
            <View className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-rose-500 border border-white" />
          )
        )}
      </View>
      <Text
        style={active ? { color: theme.textSoft } : undefined}
        className={`text-[12px] ${active ? '' : 'text-slate-400'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
