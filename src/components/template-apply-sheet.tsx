/**
 * "Apply template" bottom sheet (RN Modal): pick where the template becomes
 * real — one specific day (→ a task) or a repeating pattern (→ a recurring
 * entry). Also hosts Edit + Delete for the template itself.
 */
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '@/hooks/use-app-state';
import { PRIORITY_META, type Note, type TaskTemplate } from '@/utils/events';
import { DOW, MONTHS, longWeekday } from '@/utils/date';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';
import { Gradient } from './gradient';
import { Icon } from './icon';
import { EventIcon } from './event-icon';

type Target = 'day' | Note['repeat'];

const TARGETS: { id: Target; label: string; hint: string }[] = [
  { id: 'day', label: 'This day', hint: 'one-off task' },
  { id: 'daily', label: 'Daily', hint: 'every day' },
  { id: 'weekdays', label: 'Wk-days', hint: 'Mon–Fri' },
  { id: 'weekends', label: 'Wk-ends', hint: 'Sat–Sun' },
  { id: 'custom', label: 'Custom', hint: 'pick days' },
];

export function TemplateApplySheet({
  visible,
  tpl,
  onEdit,
  onClose,
}: {
  visible: boolean;
  tpl: TaskTemplate | null;
  onEdit(t: TaskTemplate): void;
  onClose(): void;
}) {
  const { selected, selectedK, applyTemplateToDay, applyTemplateAsNote, deleteTemplate, showToast, catStyle, theme } =
    useAppState();
  const insets = useSafeAreaInsets();

  const [target, setTarget] = useState<Target>('day');
  const [days, setDays] = useState<number[]>([]);

  // Reset each time a template is opened (custom days default to the selected day).
  useEffect(() => {
    if (!visible) return;
    setTarget('day');
    setDays([(selected.getDay() + 6) % 7]);
  }, [visible, tpl?.id, selected]);

  if (!tpl) return null;

  const c = catStyle(tpl.cat);

  const apply = () => {
    const ok =
      target === 'day'
        ? applyTemplateToDay(tpl.id, selectedK)
        : applyTemplateAsNote(tpl.id, target, days);
    if (ok) {
      onClose();
      showToast(target === 'day' ? 'Template applied ✓' : '↻ Recurring task added');
    }
  };

  const toggleDay = (i: number) =>
    setDays((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View className="flex-1 justify-end bg-black/40">
        <Pressable className="absolute inset-0" onPress={onClose} accessibilityLabel="Close" />
        <View className="rounded-t-[28px] px-5 shadow-2xl" style={{ backgroundColor: theme.card, paddingBottom: 16 + insets.bottom }}>
          <View className="items-center pt-3 pb-1">
            <View className="w-10 h-1 rounded-full" style={{ backgroundColor: theme.border }} />
          </View>
          <View className="flex-row items-center justify-between mt-3 mb-4">
            <Header className="text-[17px] font-extrabold text-slate-800">Apply template</Header>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
              className="w-8 h-8 rounded-full items-center justify-center active:scale-90"
              style={{ backgroundColor: theme.surface }}
            >
              <Icon name="close" size={15} color={theme.textAccent} strokeWidth={2.6} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Template summary */}
            <View
              className="flex-row items-center gap-3 border rounded-2xl px-3 py-2.5"
              style={{ backgroundColor: hexA(theme.surface, 0.7), borderColor: theme.border }}
            >
              <View className={`w-10 h-10 rounded-xl items-center justify-center ${c.chip}`}>
                <EventIcon emoji={tpl.emoji} size={22} />
              </View>
              <View className="flex-1 min-w-0">
                <Text className="text-[15px] font-extrabold text-slate-800" numberOfLines={1}>
                  {tpl.title}
                </Text>
                <View className="flex-row items-center gap-1.5 mt-0.5 flex-wrap">
                  <View className={`flex-row items-center gap-1 px-2 py-0.5 rounded-full ${c.chip}`}>
                    <Icon name={c.icon} size={10} color={C.slate600} strokeWidth={2.4} />
                    <Text className="text-[10px] font-extrabold">{c.label}</Text>
                  </View>
                  <View className="flex-row items-center gap-0.5">
                    <Icon name={PRIORITY_META[tpl.priority].icon} size={10} color={C.slate400} strokeWidth={2.4} />
                    <Text className="text-[10px] font-extrabold text-slate-400">
                      {PRIORITY_META[tpl.priority].label}
                    </Text>
                  </View>
                  {tpl.time ? (
                    <View className="flex-row items-center gap-0.5">
                      <Icon name="clock" size={10} color={C.slate400} strokeWidth={2.4} />
                      <Header className="text-[10px] font-extrabold text-slate-400">{tpl.time}</Header>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>

              <Header
                className="text-[10px] font-extrabold uppercase tracking-widest mt-5 mb-2"
              style={{ color: theme.textSoft }}
            >
              Apply to
            </Header>
            <View className="flex-row flex-wrap gap-2">
              {TARGETS.map((t) => {
                const on = target === t.id;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => setTarget(t.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    className="px-3.5 py-2 rounded-full"
                    style={{ backgroundColor: on ? theme.primary : theme.surface }}
                  >
                    <Text
                      style={on ? { color: theme.onPrimary } : undefined}
                      className={`text-[13px] font-bold ${on ? '' : 'text-slate-500'}`}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text className="text-[11px] font-semibold text-slate-400 mt-1.5">
              {target === 'day'
                ? `Creates a task for ${longWeekday(selected)}, ${MONTHS[selected.getMonth()]} ${selected.getDate()}`
                : target === 'custom'
                  ? 'Pick the weekdays it repeats on'
                  : `Repeats on ${TARGETS.find((t) => t.id === target)?.hint}`}
            </Text>

            {target === 'custom' && (
              <View className="flex-row gap-1 mt-2.5">
                {DOW.map((d, i) => {
                  const on = days.includes(i);
                  return (
                    <Pressable
                      key={d}
                      onPress={() => toggleDay(i)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      className="flex-1 py-1.5 rounded-lg items-center active:scale-90"
                      style={
                        on
                          ? {
                              backgroundColor: theme.primary,
                              shadowColor: '#000',
                              shadowOpacity: 0.08,
                              shadowRadius: 2,
                              shadowOffset: { width: 0, height: 1 },
                            }
                          : { backgroundColor: hexA(theme.surface, 0.6) }
                      }
                    >
                      <Text
                        style={on ? { color: theme.onPrimary } : undefined}
                        className={`text-[10px] font-extrabold ${on ? '' : 'text-slate-400'}`}
                      >
                        {d[0]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <View className="flex-row items-center justify-between mt-5">
              <Pressable
                onPress={() => onEdit(tpl)}
                accessibilityRole="button"
                className="flex-row items-center gap-1.5 px-3 py-2 active:opacity-70"
              >
                <Icon name="edit" size={13} color={theme.textAccent} strokeWidth={2.4} />
                <Text className="text-[13px] font-extrabold" style={{ color: theme.textAccent }}>Edit</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  deleteTemplate(tpl.id);
                  onClose();
                  showToast('Template deleted 🗑');
                }}
                accessibilityRole="button"
                className="flex-row items-center gap-1.5 px-3 py-2 active:opacity-70"
              >
                <Icon name="trash" size={13} color={C.slate500} strokeWidth={2.2} />
                <Text className="text-[13px] font-extrabold text-slate-500">Delete</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={apply}
              accessibilityRole="button"
              accessibilityLabel="Apply template"
              className="rounded-2xl overflow-hidden active:opacity-90"
            >
              <Gradient colors={theme.primaryGradient} className="py-3.5 rounded-2xl items-center shadow-md">
                <Text className="text-[15px] font-extrabold" style={{ color: theme.gradientText }}>
                  Apply
                </Text>
              </Gradient>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
