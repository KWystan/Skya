/**
 * Legal document reader: full-screen page with a back chevron, the doc title
 * and "last updated" line, then the sections as headers + paragraphs.
 */
import { Pressable, ScrollView, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '@/hooks/use-app-state';
import { C } from '@/utils/colors';
import { Icon } from '@/components/icon';
import { type LegalDoc } from './content';

export function LegalScreen({ doc }: { doc: LegalDoc }) {
  const { theme } = useAppState();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1">
      {/* Header: back chevron + title */}
      <View className="flex-row items-center px-4 pt-3 pb-2" style={{ paddingTop: insets.top + 12 }}>
        <Pressable
          onPress={() => router.back()}
          className="w-9 h-9 items-center justify-center active:opacity-70"
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron-left" size={24} color={C.slate700} strokeWidth={2.6} />
        </Pressable>
        <Header className="flex-1 text-[18px] font-extrabold text-slate-800 px-2" numberOfLines={1}>
          {doc.title}
        </Header>
      </View>

      <ScrollView
        contentContainerClassName="px-4 pb-10"
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-xs font-semibold text-slate-400 mt-1 mb-4">{doc.updated}</Text>

        {doc.sections.map((s) => (
          <View key={s.heading} className="mb-4">
            <Header
              className="text-[11px] font-extrabold uppercase tracking-widest mb-1.5"
              style={{ color: theme.textSoft }}
            >
              {s.heading}
            </Header>
            {s.paragraphs.map((p, i) => (
              <Text key={i} className="text-[13px] font-medium text-slate-600 leading-[20px] mb-1.5">
                {p}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
