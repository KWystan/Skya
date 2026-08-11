/**
 * Root layout: NativeWind stylesheet, then the providers and app chrome shared
 * by every route — a flat sky-blue background with decorative clouds, the
 * navigation stack, and the floating bottom nav plus the global sheet and
 * toast overlays.
 */
import '../../global.css';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Image, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppStateProvider, useAppState } from '@/hooks/use-app-state';
import { AuthProvider } from '@/hooks/use-auth';
import { NotificationsSync } from '@/hooks/use-notifications';
import { SyncProvider } from '@/hooks/use-sync';
import { BottomNav } from '@/components/bottom-nav';
import { TaskSheet } from '@/components/task-sheet';
import { TaskDetailModal } from '@/components/task-detail-modal';
import { Toast } from '@/components/toast';
import { FONT_HEADER } from '@/components/text';
import { backgroundSource } from '@/utils/background-presets';

/** Static size/position/opacity for the four decorative blobs (color is themed). */
const BLOB_CLASSES = [
  'absolute -top-24 -left-20 w-80 h-80 rounded-full opacity-25',
  'absolute top-1/3 -right-24 w-96 h-96 rounded-full opacity-20',
  'absolute -bottom-28 -left-16 w-[28rem] h-[28rem] rounded-full opacity-20',
  'absolute top-8 right-8 w-36 h-36 rounded-full opacity-30',
] as const;

export default function RootLayout() {
  // Load the app-wide typeface plus the alternative faces once at startup;
  // the native splash stays up until the first frame so there's no
  // system-font flash. FONT_HEADER & FONT_CONTENT (text.tsx) both point at
  // LaughStock, so one registration covers headers and body text.
  const [fontsLoaded] = useFonts({
    [FONT_HEADER]: require('../../assets/fonts/laughstock.otf'),
    RoundedRobin: require('../../assets/fonts/rounded-robin.solid.otf'),
    MochiBoom: require('../../assets/fonts/mochi-boom-demo.regular.ttf'),
    PlayfulSanta: require('../../assets/fonts/playful-santa.otf'),
  });
  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <AppStateProvider>
        <AuthProvider>
          <ThemedCanvas />
        </AuthProvider>
      </AppStateProvider>
    </SafeAreaProvider>
  );
}

/**
 * Canvas + chrome. Reads the active theme from app state — MUST be a child of
 * <AppStateProvider> (RootLayout's own body can't call useAppState), so the
 * themed background reaches every route edge-to-edge behind the transparent
 * Stack.
 *
 * A custom background photo (settings) replaces the flat color + blobs: the
 * image fills the canvas with a light scrim on top so text and cards stay
 * readable on any photo.
 */
function ThemedCanvas() {
  const { theme, background } = useAppState();
  const scheme = useColorScheme();
  const bgSource = backgroundSource(background);
  return (
    <View className="flex-1" style={{ backgroundColor: theme.bg }}>
      {/* Translucent status bar: the canvas (and any background photo) draws
          full-bleed behind it; AppChrome pads content down by the inset. */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} translucent backgroundColor="transparent" />

      {bgSource ? (
        <>
          <View pointerEvents="none" className="absolute inset-0">
            <Image source={bgSource} resizeMode="cover" className="w-full h-full" />
          </View>
          {/* Readability scrims — only at the top (status bar / headers) and
              bottom (bottom nav); the center of the photo stays clear. */}
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(255,255,255,0.9)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            className="absolute top-0 left-0 right-0 h-[140px]"
          />
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.9)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            className="absolute bottom-0 left-0 right-0 h-[180px]"
          />
        </>
      ) : (
        /* Organic blobs (soft pastels at low opacity, tinted per theme). */
        <View pointerEvents="none" className="absolute inset-0 -z-10">
          {theme.blobs.map((color, i) => (
            <View key={i} className={BLOB_CLASSES[i]} style={{ backgroundColor: color }} />
          ))}
        </View>
      )}

      <AppChrome />
    </View>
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
  const { detailTask, closeDetail } = useAppState();
  return (
    <View className="relative flex-1" style={{ paddingTop: insets.top }}>
      <SyncProvider>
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
        <TaskDetailModal task={detailTask} onClose={closeDetail} />
        <Toast />
        <NotificationsSync />
      </SyncProvider>
    </View>
  );
}
