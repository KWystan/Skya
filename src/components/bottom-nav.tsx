/**
 * Floating 5-slot bottom navigation. Home / Calendar / Profile route to real
 * screens; the raised ＋ opens the add-task sheet; Alerts is a prototype
 * placeholder that surfaces a toast.
 */
import { Pressable, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '@/hooks/use-app-state';
import { C } from '@/utils/colors';
import { Gradient } from './gradient';
import { Icon, type IconName } from './icon';

export function BottomNav() {
  const { showToast, openSheet } = useAppState();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      className="absolute left-0 right-0 items-center z-40"
      style={{ bottom: 12 + insets.bottom }}
    >
      <View className="w-[92%] max-w-[400px] bg-white/95 rounded-[30px] shadow-xl border border-white h-[62px] flex-row items-center justify-around px-2">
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
      className={`w-11 h-11 rounded-full items-center justify-center active:scale-90 ${active ? 'bg-brand-200' : ''}`}
    >
      <Icon name={name} size={20} color={active ? C.brand900 : C.slate400} />
    </Pressable>
  );
}
