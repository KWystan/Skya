/**
 * Floating 5-slot bottom navigation. Home / Calendar / Profile route to real
 * screens; the raised ＋ opens the Start Your Day planner; Alerts is a prototype
 * placeholder that surfaces a toast.
 */
import { useEffect, useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { usePathname, useRootNavigationState, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '@/hooks/use-app-state';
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
  const { showToast, selectedK, openPlanner } = useAppState();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const pushingRef = useRef(false);

  useEffect(() => {
    if (pathname !== '/start-day') pushingRef.current = false;
  }, [pathname]);

  if (pathname === '/start-day' || pathname === '/edit-task') return null;

  return (
    <View
      pointerEvents="box-none"
      className="absolute left-0 right-0 items-center z-40"
      style={{ bottom: 12 + insets.bottom }}
    >
      <View className="w-[92%] max-w-[400px] bg-white/95 rounded-[30px] shadow-xl border border-white h-[72px] flex-row items-center justify-around px-3">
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
          onPress={() => {
            if (pushingRef.current) return;
            pushingRef.current = true;
            openPlanner(selectedK);
            router.push('/start-day');
          }}
          accessibilityRole="button"
          accessibilityLabel="Start your day"
          className="w-[58px] h-[58px] -mt-8 rounded-full active:scale-90"
          style={{
            shadowColor: C.brand500,
            shadowOpacity: 0.4,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 6 },
            elevation: 8,
          }}
        >
          <Gradient
            colors={[C.brand500, C.brand900]}
            className="w-full h-full rounded-full items-center justify-center border-4 border-brand-50 overflow-hidden"
          >
            <Icon name="plus" size={26} color={C.white} strokeWidth={2.6} />
          </Gradient>
        </Pressable>

        <NavSlot
          active={false}
          onPress={() => showToast('All clear — no notifications ☁️')}
          name="bell"
          label="Alerts"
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
}: {
  active: boolean;
  onPress(): void;
  name: IconName;
  label: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      className="flex-1 items-center justify-center gap-0.5 py-1 active:scale-90"
    >
      <Icon name={name} size={22} color={active ? C.brand500 : C.slate400} filled />
      <Text className={`text-[10px] font-bold ${active ? 'text-brand-500' : 'text-slate-400'}`}>{label}</Text>
    </Pressable>
  );
}
