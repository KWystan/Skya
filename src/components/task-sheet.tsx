/**
 * "Add task" full-screen modal (RN Modal, slides up over the whole screen).
 * Title, category dropdown (base + user-created + "＋ Create New"), a start
 * date row opening the calendar picker, then flat rows for reminder, time,
 * repeat, priority, submitted through `addTask`. Editing lives on the
 * full-screen `/edit-task` page instead.
 */
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '@/hooks/use-app-state';
import { keyOf, longWeekday, MONTHS, parseKey } from '@/utils/date';
import {
  DEFAULT_DURATION,
  NO_REPEAT,
  PRIORITIES,
  PRIORITY_META,
  repeatLabelRule,
  type Priority,
  type RepeatRule,
} from '@/utils/events';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';
import { Gradient } from './gradient';
import { Icon } from './icon';
import { CategoryPicker } from './category-picker';
import { DurationInput } from './duration-input';
import { DatePickerModal } from './date-picker-modal';
import { TimePickerModal } from './time-picker-modal';
import { RepeatModal } from './repeat-modal';

/** Soft divider between flat form rows — matches the profile settings list. */
function Divider() {
  const { theme } = useAppState();
  return <View className="h-px" style={{ backgroundColor: hexA(theme.border, 0.3) }} />;
}

export function TaskSheet() {
  const { sheetOpen, selected, addTask, closeSheet, showToast, theme } = useAppState();
  const insets = useSafeAreaInsets();

  const [title, setTitle] = useState('');
  const [cat, setCat] = useState<string>('work');
  const [start, setStart] = useState(selected);
  const [priority, setPriority] = useState<Priority>('normal');
  const [showStart, setShowStart] = useState(false);
  const [reminder, setReminder] = useState(false);
  const [time, setTime] = useState<string | null>(null);
  const [showTime, setShowTime] = useState(false);
  const [duration, setDuration] = useState(DEFAULT_DURATION);
  const [repeat, setRepeat] = useState<RepeatRule>(NO_REPEAT);
  const [showRepeat, setShowRepeat] = useState(false);

  // Reset the form each time the sheet opens, anchored to the selected date.
  useEffect(() => {
    if (!sheetOpen) return;
    setTitle('');
    setCat('work');
    setStart(selected);
    setPriority('normal');
    setReminder(false);
    setTime(null);
    setDuration(DEFAULT_DURATION);
    setRepeat(NO_REPEAT);
    setShowStart(false);
    setShowTime(false);
    setShowRepeat(false);
  }, [sheetOpen, selected]);

  const submit = () => {
    if (!addTask({ title, cat, start: keyOf(start), end: keyOf(start), priority, time, duration, reminder, repeat })) {
      return;
    }
    closeSheet();
    showToast('Task added ✓');
  };

  return (
    <Modal
      visible={sheetOpen}
      animationType="slide"
      onRequestClose={closeSheet}
      statusBarTranslucent
    >
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <View className="flex-1" style={{ paddingTop: insets.top, backgroundColor: theme.card }}>
          {/* Header */}
          <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
            <Text className="text-[18px] font-extrabold text-slate-800">New task</Text>
            <Pressable
              onPress={closeSheet}
              accessibilityRole="button"
              accessibilityLabel="Close"
              className="w-9 h-9 items-center justify-center active:opacity-70"
            >
              <Icon name="close" size={22} color={C.slate400} strokeWidth={2.4} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerClassName="px-4 pb-6"
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="What needs to be done?"
                placeholderTextColor={C.slate400}
                maxLength={120}
                returnKeyType="done"
                accessibilityLabel="Task title"
                className="text-[17px] font-bold text-slate-800 px-1 py-3.5"
              />
              <Divider />

              {/* ── Category ── */}
              <CategoryPicker value={cat} onChange={setCat} />
              <Divider />

              {/* ── When ── */}
              <Text
                className="text-[10px] font-extrabold uppercase tracking-widest mt-5 mb-2"
                style={{ color: theme.textSoft }}
              >When</Text>
              <Pressable
                onPress={() => setShowStart(true)}
                accessibilityRole="button"
                accessibilityLabel="Pick the start date"
                className="flex-row items-center gap-3 py-3 active:opacity-80"
              >
                <View className="w-7 items-center justify-center">
                  <Icon name="calendar" size={17} color={C.slate400} />
                </View>
                <Text className="flex-1 text-[15px] font-medium text-slate-800">{formatDateLabel(keyOf(start))}</Text>
                <Icon name="chevron-down" size={15} color={C.slate400} />
              </Pressable>
              <Divider />

              {/* ── Reminder / time / repeat / priority ── */}
              <Divider />
              {/* Reminder */}
              <View className="flex-row items-center gap-3 py-3">
                <View className="w-7 items-center justify-center">
                  <Icon name="bell" size={17} color={C.slate400} />
                </View>
                <View className="flex-1 pr-1">
                  <Text className="text-[15px] font-medium text-slate-800">Reminder</Text>
                  <Text className="text-[12px] font-normal text-slate-400 mt-0.5">
                    {reminder ? 'Remind me on the day' : 'Off'}
                  </Text>
                </View>
                <Switch
                  value={reminder}
                  onValueChange={setReminder}
                  trackColor={{ false: theme.surface, true: theme.border }}
                  thumbColor={reminder ? theme.primary : C.white}
                />
              </View>

              <Divider />
              {/* Time */}
              <Pressable
                onPress={() => setShowTime(true)}
                accessibilityRole="button"
                accessibilityLabel="Set a time"
                className="flex-row items-center gap-3 py-3 active:opacity-80"
              >
                <View className="w-7 items-center justify-center">
                  <Icon name="clock" size={17} color={C.slate400} />
                </View>
                <Text className="flex-1 text-[15px] font-medium text-slate-800">Time</Text>
                <Text
                  style={time ? { color: theme.textAccent } : undefined}
                  className={`text-[13px] font-bold ${time ? '' : 'text-slate-400'}`}
                >
                  {time ?? 'Set'}
                </Text>
                <Icon name="chevron-right" size={15} color={C.slate300} />
              </Pressable>

              {time && (
                <>
                  <Divider />
                  {/* Duration — only meaningful once a start time exists. */}
                  <DurationInput value={duration} onChange={setDuration} />
                </>
              )}

              <Divider />
              {/* Repeat */}
              <Pressable
                onPress={() => setShowRepeat(true)}
                accessibilityRole="button"
                accessibilityLabel="Choose a repeat"
                className="flex-row items-center gap-3 py-3 active:opacity-80"
              >
                <View className="w-7 items-center justify-center">
                  <Icon name="repeat" size={17} color={C.slate400} />
                </View>
                <Text className="flex-1 text-[15px] font-medium text-slate-800">Repeat</Text>
                <Text
                  style={repeat.freq !== 'none' ? { color: theme.textAccent } : undefined}
                  className={`text-[13px] font-bold text-right ${repeat.freq !== 'none' ? '' : 'text-slate-400'}`}
                  numberOfLines={1}
                >
                  {repeatLabelRule(repeat)}
                </Text>
                <Icon name="chevron-right" size={15} color={C.slate300} />
              </Pressable>

              <Divider />
              {/* Priority */}
              <View className="py-3">
                <Text
                  className="text-[10px] font-extrabold uppercase tracking-widest mb-2"
                  style={{ color: theme.textSoft }}
                >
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
                        className="flex-row items-center gap-1 px-3 py-1.5 rounded-full"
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
              </View>

          </ScrollView>

          {/* Footer */}
          <View className="px-4 pt-2" style={{ paddingBottom: 12 + insets.bottom }}>
            <Pressable
              onPress={submit}
              accessibilityRole="button"
              accessibilityLabel="Add task"
              className="rounded-2xl overflow-hidden active:scale-[.98]"
            >
              <Gradient colors={theme.primaryGradient} className="py-3.5 items-center">
                <Text className="text-[15px] font-extrabold" style={{ color: theme.gradientText }}>
                  Add task
                </Text>
              </Gradient>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <DatePickerModal
        visible={showStart}
        initial={keyOf(start)}
        onCancel={() => setShowStart(false)}
        onConfirm={(k) => {
          setStart(parseKey(k));
          setShowStart(false);
        }}
      />
      <TimePickerModal
        visible={showTime}
        initial={time}
        onCancel={() => setShowTime(false)}
        onConfirm={(t) => {
          setTime(t);
          setShowTime(false);
        }}
      />
      <RepeatModal
        visible={showRepeat}
        value={repeat}
        onCancel={() => setShowRepeat(false)}
        onSelect={(rule) => {
          setRepeat(rule);
          setShowRepeat(false);
        }}
      />
    </Modal>
  );
}

/** "Tuesday, Feb 21" label for a `YYYY-MM-DD` key. */
function formatDateLabel(k: string): string {
  const d = parseKey(k);
  return `${longWeekday(d)}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}
