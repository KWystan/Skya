/**
 * "New / edit template" bottom sheet (RN Modal, slide-up). Full customization
 * of a reusable task template: title, emoji, category, priority and an
 * optional time. Editing an existing template pre-fills the form and upserts.
 */
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { FONT_HEADER, Header, Text, TextInput } from '@/components/text';
import { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '@/hooks/use-app-state';
import {
  PRIORITIES,
  PRIORITY_META,
  TEMPLATE_EMOJIS,
  type Priority,
  type TaskTemplate,
} from '@/utils/events';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';
import { Gradient } from './gradient';
import { Icon } from './icon';
import { EventIcon } from './event-icon';
import { CategoryPicker } from './category-picker';

export function TemplateSheet({
  visible,
  tpl,
  onClose,
}: {
  visible: boolean;
  /** `null` = creating a new template. */
  tpl: TaskTemplate | null;
  onClose(): void;
}) {
  const { addTemplate, showToast, theme } = useAppState();
  const insets = useSafeAreaInsets();

  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState(TEMPLATE_EMOJIS[0]);
  const [cat, setCat] = useState<string>('work');
  const [priority, setPriority] = useState<Priority>('normal');
  const [time, setTime] = useState('');

  // Reset / pre-fill the form each time the sheet opens.
  useEffect(() => {
    if (!visible) return;
    setTitle(tpl?.title ?? '');
    setEmoji(tpl?.emoji ?? TEMPLATE_EMOJIS[0]);
    setCat(tpl?.cat ?? 'work');
    setPriority(tpl?.priority ?? 'normal');
    setTime(tpl?.time ?? '');
  }, [visible, tpl]);

  const save = () => {
    const trimmed = time.trim();
    const ok = addTemplate({
      id: tpl?.id,
      title,
      emoji,
      cat,
      priority,
      time: /^\d{1,2}:\d{2}$/.test(trimmed) ? trimmed : null,
    });
    if (ok) {
      onClose();
      showToast(tpl ? 'Template updated ✓' : 'Template saved ✓');
    }
  };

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
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View
            className="rounded-t-[28px] px-5 shadow-2xl"
            style={{ backgroundColor: theme.card, paddingBottom: 16 + insets.bottom }}
          >
            <View className="items-center pt-3 pb-1">
              <View className="w-10 h-1 rounded-full" style={{ backgroundColor: theme.border }} />
            </View>
            <View className="flex-row items-center justify-between mt-3 mb-4">
              <Header className="text-[17px] font-extrabold text-slate-800">
                {tpl ? 'Edit template' : 'New template'}
              </Header>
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
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Gym workout"
                placeholderTextColor={C.slate400}
                maxLength={120}
                returnKeyType="done"
                accessibilityLabel="Template title"
                className="text-[17px] font-bold text-slate-800 px-1 py-3.5"
              />
              <View className="h-px" style={{ backgroundColor: hexA(theme.border, 0.3) }} />

                <Header
                  className="text-[10px] font-extrabold uppercase tracking-widest mt-5 mb-2"
                style={{ color: theme.textSoft }}
              >
                Icon
              </Header>
              <View className="flex-row flex-wrap gap-1.5">
                {TEMPLATE_EMOJIS.map((e) => (
                  <Pressable
                    key={e}
                    onPress={() => setEmoji(e)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: emoji === e }}
                    className="w-9 h-9 rounded-xl items-center justify-center active:scale-90"
                    style={{
                      backgroundColor: emoji === e ? theme.primary : hexA(theme.surface, 0.4),
                    }}
                  >
                    <EventIcon emoji={e} size={20} />
                  </Pressable>
                ))}
              </View>

              <CategoryPicker value={cat} onChange={setCat} />
              <View className="h-px" style={{ backgroundColor: hexA(theme.border, 0.3) }} />

                <Header
                  className="text-[10px] font-extrabold uppercase tracking-widest mt-5 mb-2"
                style={{ color: theme.textSoft }}
              >
                Priority
              </Header>
              <View className="flex-row flex-wrap gap-2">
                {PRIORITIES.map((id) => {
                  const on = priority === id;
                  return (
                    <Pressable
                      key={id}
                      onPress={() => setPriority(id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      className="flex-row items-center gap-1 px-3.5 py-2 rounded-full"
                      style={{ backgroundColor: on ? theme.primary : theme.surface }}
                    >
                      <Icon name={PRIORITY_META[id].icon} size={12} color={on ? theme.onPrimary : C.slate600} strokeWidth={2.4} />
                      <Text
                        style={on ? { color: theme.onPrimary } : undefined}
                        className={`text-[13px] font-bold ${on ? '' : 'text-slate-500'}`}
                      >
                        {PRIORITY_META[id].label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View className="flex-row items-center mt-4">
                  <Header
                    className="text-[10px] font-extrabold uppercase tracking-widest"
                  style={{ color: theme.textSoft }}
                >
                  Time · optional
                </Header>
                <TextInput
                  value={time}
                  onChangeText={(t) => setTime(t.replace(/[^\d:]/g, '').slice(0, 5))}
                  placeholder="09:30"
                  placeholderTextColor={C.slate400}
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                  className="ml-auto text-xs font-bold p-0 w-16 text-right"
                  style={{ color: theme.textAccent, fontFamily: FONT_HEADER }}
                />
              </View>

              <Pressable
                onPress={save}
                accessibilityRole="button"
                accessibilityLabel="Save template"
                className="mt-5 rounded-2xl overflow-hidden active:opacity-90"
              >
                <Gradient colors={theme.primaryGradient} className="py-3.5 rounded-2xl items-center shadow-md">
                  <Text className="text-[15px] font-extrabold" style={{ color: theme.gradientText }}>
                    Save template
                  </Text>
                </Gradient>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
