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
  Text,
  TextInput,
  View,
} from 'react-native';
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
import { Gradient } from './gradient';
import { Icon } from './icon';
import { EventIcon } from './event-icon';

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
  const { addTemplate, showToast, categories, catStyle } = useAppState();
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
            className="bg-white rounded-t-[28px] px-5 shadow-2xl"
            style={{ paddingBottom: 16 + insets.bottom }}
          >
            <View className="items-center pt-3 pb-1">
              <View className="w-10 h-1 rounded-full bg-brand-200" />
            </View>
            <View className="flex-row items-center justify-between mt-3 mb-4">
              <Text className="text-[17px] font-extrabold text-slate-800">
                {tpl ? 'Edit template' : 'New template'}
              </Text>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close"
                className="w-8 h-8 rounded-full bg-brand-50 items-center justify-center active:scale-90"
              >
                <Icon name="close" size={15} color={C.brand900} strokeWidth={2.6} />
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
                className="bg-white border border-brand-200 rounded-2xl px-4 py-3.5 text-[15px] font-semibold text-slate-800"
              />

              <Text className="text-[11px] font-bold text-slate-400 uppercase tracking-wide mt-4 mb-2">
                Icon
              </Text>
              <View className="flex-row flex-wrap gap-1.5">
                {TEMPLATE_EMOJIS.map((e) => (
                  <Pressable
                    key={e}
                    onPress={() => setEmoji(e)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: emoji === e }}
                    className={`w-9 h-9 rounded-xl items-center justify-center active:scale-90 ${
                      emoji === e ? 'bg-white border-2 border-brand-500 shadow-sm' : 'bg-brand-50/60'
                    }`}
                  >
                    <EventIcon emoji={e} size={20} />
                  </Pressable>
                ))}
              </View>

              <Text className="text-[11px] font-bold text-slate-400 uppercase tracking-wide mt-4 mb-2">
                Category
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {categories.map((opt) => {
                  const c = catStyle(opt.id);
                  const on = cat === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => setCat(opt.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      className={`flex-row items-center gap-1.5 px-3.5 py-2 rounded-full ${
                        on ? `border-2 ${c.ring} bg-white` : 'border border-brand-200 bg-white'
                      }`}
                    >
                      <View className={`w-2 h-2 rounded-full ${c.dot}`} />
                      <Text className={`text-[13px] font-bold ${on ? 'text-slate-800' : 'text-slate-500'}`}>
                        {c.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text className="text-[11px] font-bold text-slate-400 uppercase tracking-wide mt-4 mb-2">
                Priority
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {PRIORITIES.map((id) => {
                  const on = priority === id;
                  return (
                    <Pressable
                      key={id}
                      onPress={() => setPriority(id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      className={`flex-row items-center gap-1 px-3.5 py-2 rounded-full ${
                        on ? 'border-2 border-brand-500 bg-white' : 'border border-brand-200 bg-white'
                      }`}
                    >
                      <Icon name={PRIORITY_META[id].icon} size={12} color={C.slate600} strokeWidth={2.4} />
                      <Text className={`text-[13px] font-bold ${on ? 'text-brand-900' : 'text-slate-500'}`}>
                        {PRIORITY_META[id].label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View className="flex-row items-center mt-4">
                <Text className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                  Time · optional
                </Text>
                <TextInput
                  value={time}
                  onChangeText={(t) => setTime(t.replace(/[^\d:]/g, '').slice(0, 5))}
                  placeholder="09:30"
                  placeholderTextColor={C.slate400}
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                  className="ml-auto bg-white border border-brand-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 w-20 text-right"
                />
              </View>

              <Pressable
                onPress={save}
                accessibilityRole="button"
                accessibilityLabel="Save template"
                className="mt-5 rounded-2xl overflow-hidden active:opacity-90"
              >
                <Gradient colors={[C.brand500, C.brand900]} className="py-3.5 rounded-2xl items-center shadow-md">
                  <Text className="text-white text-[15px] font-extrabold">Save template</Text>
                </Gradient>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
