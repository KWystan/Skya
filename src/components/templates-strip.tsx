/**
 * "Templates" strip on the home dashboard: a horizontal row of reusable task
 * templates. Tapping a template opens the apply sheet; the trailing ＋ chip
 * opens the create sheet.
 */
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useAppState } from '@/hooks/use-app-state';
import { type TaskTemplate } from '@/utils/events';
import { C } from '@/utils/colors';
import { Icon } from './icon';
import { EventIcon } from './event-icon';

export function TemplatesStrip({
  onApply,
  onNew,
}: {
  onApply(t: TaskTemplate): void;
  onNew(): void;
}) {
  const { templates, catStyle } = useAppState();

  if (templates.length === 0) return null;

  return (
    <View className="mt-3">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2 px-1 items-center"
      >
        {templates.map((t) => {
          const c = catStyle(t.cat);
          return (
            <Pressable
              key={t.id}
              onPress={() => onApply(t)}
              accessibilityRole="button"
              accessibilityLabel={`Apply ${t.title}`}
              className="flex-row items-center gap-1.5 bg-white border border-brand-200/70 rounded-full pl-2.5 pr-3 py-1.5 active:scale-95 shadow-sm"
            >
              <EventIcon emoji={t.emoji} size={18} />
              <Text className="text-[12px] font-bold text-slate-700 max-w-[130px]" numberOfLines={1}>
                {t.title}
              </Text>
              <View className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
            </Pressable>
          );
        })}
        <Pressable
          onPress={onNew}
          accessibilityRole="button"
          accessibilityLabel="New template"
          className="w-8 h-8 rounded-full bg-white border border-brand-200 items-center justify-center active:scale-90 shadow-sm"
        >
          <Icon name="plus" size={15} color={C.brand900} strokeWidth={2.6} />
        </Pressable>
      </ScrollView>
    </View>
  );
}
