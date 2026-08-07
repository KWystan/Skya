/**
 * Root layout: NativeWind stylesheet, then the providers and app chrome shared
 * by every route — a flat sky-blue background with decorative clouds, the
 * navigation stack, and the floating bottom nav plus the global sheet and
 * toast overlays.
 */
import '../../global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppStateProvider } from '@/hooks/use-app-state';
import { BottomNav } from '@/components/bottom-nav';
import { TaskSheet } from '@/components/task-sheet';
import { Toast } from '@/components/toast';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppStateProvider>
        <View className="flex-1 bg-[#FAF6F3]">
          <StatusBar style="dark" />

          {/* Organic warm blobs (pink / peach / lavender at low opacity). */}
          <View pointerEvents="none" className="absolute inset-0 -z-10">
            <View className="absolute -top-24 -left-20 w-80 h-80 rounded-full opacity-25 bg-[#FCE7F3]" />
            <View className="absolute top-1/3 -right-24 w-96 h-96 rounded-full opacity-20 bg-[#FFF7ED]" />
            <View className="absolute -bottom-28 -left-16 w-[28rem] h-[28rem] rounded-full opacity-20 bg-[#EDE9FE]" />
            <View className="absolute top-8 right-8 w-36 h-36 rounded-full opacity-30 bg-[#FFE4E6]" />
          </View>

          <AppChrome />
        </View>
      </AppStateProvider>
    </SafeAreaProvider>
  );
}

/**
 * Chrome content container. On Android edge-to-edge the app draws behind the
 * status bar, so the top safe-area inset goes on this container as padding
 * while the background and clouds stay full-bleed behind it.
 *
 * This container is intentionally full-width with NO horizontal padding — the
 * warm background lives on the layout root View above and must reach the screen
 * edges. Screens own their own `px-4` (in their root / scroll content), and the
 * Stack's `contentStyle` is transparent so the navigation container can't paint
 * its own white background over the canvas.
 *
 * MUST be a child of <SafeAreaProvider>. RootLayout renders the provider, so
 * calling useSafeAreaInsets() in RootLayout's own body would be OUTSIDE the
 * provider (RNSC returns zero / throws "No safe area value available") —
 * that's why the hook lives in this extracted component.
 */
function AppChrome() {
  const insets = useSafeAreaInsets();
  return (
    <View className="relative flex-1" style={{ paddingTop: insets.top }}>
      <View className="flex-1">
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: { backgroundColor: 'transparent' },
          }}
        />
      </View>
      <BottomNav />
      <TaskSheet />
      <Toast />
    </View>
  );
}
