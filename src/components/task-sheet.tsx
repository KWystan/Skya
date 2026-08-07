/**
 * "Add task" full-screen modal (RN Modal, slides up over the whole screen).
 * Title, category dropdown (base + user-created + "＋ Create New"), start/end
 * date rows opening the calendar picker, then flat rows for reminder, time,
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
import { addDays, keyOf, longWeekday, MONTHS, parseKey } from '@/utils/date';
import { NO_REPEAT, PRIORITIES, PRIORITY_META, repeatLabelRule, type Priority, type RepeatRule } from '@/utils/events';
import { C } from '@/utils/colors';
import { Gradient } from './gradient';
import { Icon } from './icon';
import { CategoryPicker } from './category-picker';
import { DatePickerModal } from './date-picker-modal';
import { TimePickerModal } from './time-picker-modal';
import { RepeatModal } from './repeat-modal';

/** Soft divider between flat form rows — matches the profile settings list. */
const DIVIDER = 'h-px bg-brand-200/30';

export function TaskSheet() {
  const { sheetOpen, selected, addTask, closeSheet, showToast } = useAppState();
  const insets = useSafeAreaInsets();

  const [title, setTitle] = useState('');
  const [cat, setCat] = useState<string>('work');
  const [start, setStart] = useState(selected);
  const [end, setEnd] = useState(addDays(selected, 1));
  const [multiDay, setMultiDay] = useState(false);
  const [priority, setPriority] = useState<Priority>('normal');
  const [showStart, setShowStart] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [reminder, setReminder] = useState(false);
  const [time, setTime] = useState<string | null>(null);
  const [showTime, setShowTime] = useState(false);
  const [repeat, setRepeat] = useState<RepeatRule>(NO_REPEAT);
  const [showRepeat, setShowRepeat] = useState(false);

  // Reset the form each time the sheet opens, anchored to the selected date.
  useEffect(() => {
    if (!sheetOpen) return;
    setTitle('');
    setCat('work');
    setStart(selected);
    setEnd(addDays(selected, 1));
    setMultiDay(false);
    setPriority('normal');
    setReminder(false);
    setTime(null);
    setRepeat(NO_REPEAT);
    setShowStart(false);
    setShowEnd(false);
    setShowTime(false);
    setShowRepeat(false);
  }, [sheetOpen, selected]);

  const submit = () => {
    if (!addTask({ title, cat, start: keyOf(start), end: multiDay ? keyOf(end) : keyOf(start), priority, time, reminder, repeat })) {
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
        <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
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
              <View className={DIVIDER} />

              {/* ── Category ── */}
              <CategoryPicker value={cat} onChange={setCat} />
              <View className={DIVIDER} />

              {/* ── When ── */}
              <Text className="text-[10px] font-extrabold uppercase tracking-widest text-brand-500 mt-5 mb-2">When</Text>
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
              <View className={DIVIDER} />

              <Pressable
                onPress={() => setMultiDay((v) => !v)}
                accessibilityRole="switch"
                accessibilityState={{ checked: multiDay }}
                className="flex-row items-center gap-3 py-3"
              >
                <View className="w-7 items-center justify-center">
                  <Icon name="calendar" size={17} color={C.slate400} />
                </View>
                <View className="flex-1 pr-1">
                  <Text className="text-[15px] font-medium text-slate-800">Spans multiple days</Text>
                </View>
                <Switch
                  value={multiDay}
                  onValueChange={setMultiDay}
                  trackColor={{ false: C.brand50, true: C.brand200 }}
                  thumbColor={multiDay ? C.brand500 : C.white}
                />
              </Pressable>

              {multiDay && (
                <>
                  <View className={DIVIDER} />
                  <Pressable
                    onPress={() => setShowEnd(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Pick the end date"
                    className="flex-row items-center gap-3 py-3 active:opacity-80"
                  >
                    <View className="w-7 items-center justify-center">
                      <Icon name="calendar" size={17} color={C.slate400} />
                    </View>
                    <Text className="flex-1 text-[15px] font-medium text-slate-800">{formatDateLabel(keyOf(end))}</Text>
                    <Icon name="chevron-down" size={15} color={C.slate400} />
                  </Pressable>
                </>
              )}

              {/* ── Reminder / time / repeat / priority ── */}
              <View className={DIVIDER} />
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
                  trackColor={{ false: C.brand50, true: C.brand200 }}
                  thumbColor={reminder ? C.brand500 : C.white}
                />
              </View>

              <View className={DIVIDER} />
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
                <Text className={`text-[13px] font-bold ${time ? 'text-brand-900' : 'text-slate-400'}`}>
                  {time ?? 'Set'}
                </Text>
                <Icon name="chevron-right" size={15} color={C.slate300} />
              </Pressable>

              <View className={DIVIDER} />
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
                  className={`text-[13px] font-bold text-right ${repeat.freq !== 'none' ? 'text-brand-900' : 'text-slate-400'}`}
                  numberOfLines={1}
                >
                  {repeatLabelRule(repeat)}
                </Text>
                <Icon name="chevron-right" size={15} color={C.slate300} />
              </Pressable>

              <View className={DIVIDER} />
              {/* Priority */}
              <View className="py-3">
                <Text className="text-[10px] font-extrabold uppercase tracking-widest text-brand-500 mb-2">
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
                        className={`flex-row items-center gap-1 px-3 py-1.5 rounded-full ${
                          on ? 'bg-brand-500' : 'bg-brand-50'
                        }`}
                      >
                        <Icon name={PRIORITY_META[id].icon} size={12} color={on ? C.white : C.slate600} strokeWidth={2.4} />
                        <Text className={`text-[13px] font-bold ${on ? 'text-white' : 'text-slate-500'}`}>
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
              <Gradient colors={[C.brand500, C.brand900]} className="py-3.5 items-center">
                <Text className="text-white text-[15px] font-extrabold">Add task</Text>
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
          const d = parseKey(k);
          setStart(d);
          if (multiDay && d > end) setEnd(d);
          setShowStart(false);
        }}
      />
      <DatePickerModal
        visible={showEnd}
        initial={keyOf(end)}
        onCancel={() => setShowEnd(false)}
        onConfirm={(k) => {
          const d = parseKey(k);
          setEnd(d < start ? start : d);
          setShowEnd(false);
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
