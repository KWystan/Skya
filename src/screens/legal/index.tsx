/**
 * Legal document reader: full-screen page with a back chevron, the doc title
 * and "last updated" line, then the sections as headers + paragraphs. A
 * full-bleed real-clouds image sits behind the text with light (or dark, in
 * dark mode) readability scrims so the copy stays legible on the clouds.
 */
import { Image, Pressable, ScrollView, View, useColorScheme } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Header, Text } from '@/components/text';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '@/hooks/use-app-state';
import { BACKGROUND_PRESETS } from '@/utils/background-presets';
import { C } from '@/utils/colors';
import { Icon } from '@/components/icon';
import { type LegalDoc } from './content';

/** The bundled "Clouds" preset — the backdrop behind the legal text. */
const CLOUDY_BG = BACKGROUND_PRESETS.find((p) => p.id === 'preset:1')!.source;

export function LegalScreen({ doc }: { doc: LegalDoc }) {
  const { theme } = useAppState();
  const scheme = useColorScheme();
  const dark = scheme === 'dark';
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const scrim = dark ? 'rgba(15,23,42,' : 'rgba(255,255,255,';

  return (
    <View className="flex-1" style={{ backgroundColor: theme.bg }}>
      {/* Real-clouds backdrop */}
      <Image source={CLOUDY_BG} resizeMode="cover" className="absolute inset-0 w-full h-full" />

      {/* Readability scrims over the clouds */}
      <View
        className="absolute inset-0"
        style={{ backgroundColor: dark ? 'rgba(15,23,42,0.55)' : 'rgba(255,255,255,0.55)' }}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[`${scrim}0.95)`, `${scrim}0)`]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        className="absolute top-0 left-0 right-0 h-[120px]"
      />
      <LinearGradient
        pointerEvents="none"
        colors={[`${scrim}0)`, `${scrim}0.95)`]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        className="absolute bottom-0 left-0 right-0 h-[120px]"
      />

      {/* Header: back chevron + title */}
      <View className="flex-row items-center px-4 pt-3 pb-2" style={{ paddingTop: insets.top + 12 }}>
        <Pressable
          onPress={() => router.back()}
          className="w-9 h-9 items-center justify-center active:opacity-70"
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron-left" size={24} color={dark ? C.slate200 : C.slate700} strokeWidth={2.6} />
        </Pressable>
        <Header
          className="flex-1 text-[18px] font-extrabold px-2"
          numberOfLines={1}
          style={{ color: dark ? '#F1F5F9' : '#0F172A' }}
        >
          {doc.title}
        </Header>
      </View>

      <ScrollView
        contentContainerClassName="px-4 pb-10"
        showsVerticalScrollIndicator={false}
      >
        <Text
          className="text-xs font-semibold mt-1 mb-4"
          style={{ color: dark ? '#94A3B8' : '#475569' }}
        >
          {doc.updated}
        </Text>

        {doc.sections.map((s) => (
          <View key={s.heading} className="mb-4">
            <Header
              className="text-[11px] font-extrabold uppercase tracking-widest mb-1.5"
              style={{ color: theme.textSoft }}
            >
              {s.heading}
            </Header>
            {s.paragraphs.map((p, i) => (
              <Text
                key={i}
                className="text-[13px] font-medium leading-[20px] mb-1.5"
                style={{ color: dark ? '#E2E8F0' : '#334155' }}
              >
                {p}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
