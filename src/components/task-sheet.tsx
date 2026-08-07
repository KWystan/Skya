/**
 * "Add / edit task" bottom sheet (RN Modal, slide-up). Title, category chips
 * (base + user-created + "＋ Create New"), start/end date rows opening the
 * calendar picker, a collapsible "More options" drawer (reminder, time, repeat,
 * priority), submitted through `addTask` / `editTask`. Editing an existing task
 * pre-fills the form and offers delete.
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
import { DatePickerModal } from './date-picker-modal';
import { TimePickerModal } from './time-picker-modal';
import { RepeatModal } from './repeat-modal';

export function TaskSheet() {
  const { sheetOpen, editingTask, selected, categories, catStyle, addTask, editTask, deleteTask, addCategory, closeSheet, showToast } =
    useAppState();
  const insets = useSafeAreaInsets();

  const [title, setTitle] = useState('');
  const [cat, setCat] = useState<string>('work');
  const [start, setStart] = useState(selected);
  const [end, setEnd] = useState(addDays(selected, 1));
  const [multiDay, setMultiDay] = useState(false);
  const [priority, setPriority] = useState<Priority>('normal');
  const [showStart, setShowStart] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [reminder, setReminder] = useState(false);
  const [time, setTime] = useState<string | null>(null);
  const [showTime, setShowTime] = useState(false);
  const [repeat, setRepeat] = useState<RepeatRule>(NO_REPEAT);
  const [showRepeat, setShowRepeat] = useState(false);
  const [creatingCat, setCreatingCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  // Reset the form each time the sheet opens, anchored to the selected date
  // (or pre-filled when an existing task is being edited).
  useEffect(() => {
    if (!sheetOpen) return;
    if (editingTask) {
      const s = parseKey(editingTask.start);
      const multi = editingTask.start !== editingTask.end;
      setTitle(editingTask.title);
      setCat(editingTask.cat);
      setStart(s);
      setMultiDay(multi);
      setEnd(multi ? parseKey(editingTask.end) : addDays(s, 1));
      setPriority(editingTask.priority);
      setReminder(editingTask.reminder ?? false);
      setTime(editingTask.time ?? null);
      setRepeat(editingTask.repeat ?? NO_REPEAT);
    } else {
      setTitle('');
      setCat('work');
      setStart(selected);
      setEnd(addDays(selected, 1));
      setMultiDay(false);
      setPriority('normal');
      setReminder(false);
      setTime(null);
      setRepeat(NO_REPEAT);
    }
    setShowStart(false);
    setShowEnd(false);
    setShowTime(false);
    setShowRepeat(false);
    setMoreOpen(false);
    setCreatingCat(false);
    setNewCatName('');
  }, [sheetOpen, editingTask, selected]);

  const createCategory = () => {
    const id = addCategory(newCatName);
    if (id) {
      setCat(id);
      setCreatingCat(false);
      setNewCatName('');
    }
  };

  const submit = () => {
    const input = {
      title,
      cat,
      start: keyOf(start),
      end: multiDay ? keyOf(end) : keyOf(start),
      priority,
      time,
      reminder,
      repeat,
    };
    const ok = editingTask ? editTask(editingTask.id, input) : addTask(input);
    if (ok) {
      closeSheet();
      showToast(editingTask ? 'Task updated ✓' : 'Task added ✓');
    }
  };

  return (
    <Modal
      visible={sheetOpen}
      transparent
      animationType="slide"
      onRequestClose={closeSheet}
      statusBarTranslucent
    >
      <View className="flex-1 justify-end bg-black/40">
        <Pressable className="absolute inset-0" onPress={closeSheet} accessibilityLabel="Close" />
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
                {editingTask ? 'Edit task' : 'New task'}
              </Text>
              <View className="flex-row items-center gap-2">
                {editingTask && (
                  <Pressable
                    onPress={() => {
                      deleteTask(editingTask.id);
                      closeSheet();
                      showToast('Task removed 🗑');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Delete task"
                    className="w-8 h-8 rounded-full bg-rose-50 items-center justify-center active:scale-90"
                  >
                    <Icon name="trash" size={15} color="#E11D48" strokeWidth={2.4} />
                  </Pressable>
                )}
                <Pressable
                  onPress={closeSheet}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  className="w-8 h-8 rounded-full bg-brand-50 items-center justify-center active:scale-90"
                >
                  <Icon name="close" size={15} color={C.brand900} strokeWidth={2.6} />
                </Pressable>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="What needs to be done?"
                placeholderTextColor={C.slate400}
                maxLength={120}
                returnKeyType="done"
                className="bg-white border border-brand-200 rounded-2xl px-4 py-3.5 text-[15px] font-semibold text-slate-800"
              />

              {/* ── Category ── */}
              <Text className="text-[11px] font-bold text-slate-400 uppercase tracking-wide mt-4 mb-2">Category</Text>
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

                {creatingCat ? (
                  <View className="flex-row items-center gap-1.5 pl-1.5">
                    <TextInput
                      value={newCatName}
                      onChangeText={setNewCatName}
                      onSubmitEditing={createCategory}
                      placeholder="Category name"
                      placeholderTextColor={C.slate400}
                      maxLength={120}
                      autoFocus
                      returnKeyType="done"
                      className="bg-white border-2 border-brand-500 rounded-full px-3.5 py-1.5 text-[13px] font-bold text-slate-800 w-32"
                    />
                    <Pressable
                      onPress={createCategory}
                      accessibilityRole="button"
                      accessibilityLabel="Add category"
                      className="w-7 h-7 rounded-full bg-brand-500 items-center justify-center active:scale-90"
                    >
                      <Icon name="check" size={13} color="#FFFFFF" strokeWidth={3} />
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => setCreatingCat(true)}
                    accessibilityRole="button"
                    className="flex-row items-center gap-1.5 px-3.5 py-2 rounded-full border border-dashed border-brand-500 bg-brand-50/50"
                  >
                    <Icon name="plus" size={13} color={C.brand900} strokeWidth={2.6} />
                    <Text className="text-[13px] font-bold text-brand-900">Create new</Text>
                  </Pressable>
                )}
              </View>

              {/* ── When ── */}
              <Text className="text-[11px] font-bold text-slate-400 uppercase tracking-wide mt-4 mb-2">When</Text>
              <Pressable
                onPress={() => setShowStart(true)}
                accessibilityRole="button"
                accessibilityLabel="Pick the start date"
                className="flex-row items-center justify-between bg-white border border-brand-200 rounded-2xl px-4 py-3 active:opacity-80"
              >
                <View className="flex-row items-center gap-2.5">
                  <View className="w-8 h-8 rounded-xl bg-brand-50 items-center justify-center">
                    <Icon name="calendar" size={15} color={C.brand900} />
                  </View>
                  <Text className="text-[14px] font-bold text-slate-800">{formatDateLabel(keyOf(start))}</Text>
                </View>
                <Icon name="chevron-down" size={15} color={C.slate400} />
              </Pressable>

              <Pressable
                onPress={() => setMultiDay((v) => !v)}
                accessibilityRole="switch"
                accessibilityState={{ checked: multiDay }}
                className="flex-row items-center justify-between mt-2 bg-brand-50 rounded-2xl px-4 py-3"
              >
                <View className="flex-row items-center gap-2">
                  <Icon name="calendar" size={15} color={C.brand900} />
                  <Text className="text-[13px] font-bold text-brand-900">Spans multiple days</Text>
                </View>
                <Switch
                  value={multiDay}
                  onValueChange={setMultiDay}
                  trackColor={{ false: C.brand50, true: C.brand200 }}
                  thumbColor={multiDay ? C.brand500 : C.white}
                />
              </Pressable>

              {multiDay && (
                <Pressable
                  onPress={() => setShowEnd(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Pick the end date"
                  className="flex-row items-center justify-between mt-2 bg-white border border-brand-200 rounded-2xl px-4 py-3 active:opacity-80"
                >
                  <View className="flex-row items-center gap-2.5">
                    <View className="w-8 h-8 rounded-xl bg-brand-50 items-center justify-center">
                      <Icon name="calendar" size={15} color={C.brand900} />
                    </View>
                    <Text className="text-[14px] font-bold text-slate-800">{formatDateLabel(keyOf(end))}</Text>
                  </View>
                  <Icon name="chevron-down" size={15} color={C.slate400} />
                </Pressable>
              )}

              {/* ── More options drawer ── */}
              <Pressable
                onPress={() => setMoreOpen((v) => !v)}
                accessibilityRole="button"
                accessibilityState={{ expanded: moreOpen }}
                className="flex-row items-center justify-between mt-4"
              >
                <Text className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">More options</Text>
                <View className={moreOpen ? 'rotate-180' : ''}>
                  <Icon name="chevron-down" size={14} color={C.slate400} />
                </View>
              </Pressable>

              {moreOpen && (
                <View className="gap-2 mt-2">
                  {/* Reminder */}
                  <View className="flex-row items-center justify-between bg-brand-50 rounded-2xl px-4 py-3">
                    <View className="flex-row items-center gap-2.5">
                      <View className="w-8 h-8 rounded-xl bg-white items-center justify-center">
                        <Icon name="bell" size={15} color={C.brand900} />
                      </View>
                      <View>
                        <Text className="text-[13px] font-bold text-slate-800">Reminder</Text>
                        <Text className="text-[11px] font-semibold text-slate-400">
                          {reminder ? 'Remind me on the day' : 'Off'}
                        </Text>
                      </View>
                    </View>
                    <Switch
                      value={reminder}
                      onValueChange={setReminder}
                      trackColor={{ false: C.brand50, true: C.brand200 }}
                      thumbColor={reminder ? C.brand500 : C.white}
                    />
                  </View>

                  {/* Time */}
                  <Pressable
                    onPress={() => setShowTime(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Set a time"
                    className="flex-row items-center justify-between bg-brand-50 rounded-2xl px-4 py-3 active:opacity-80"
                  >
                    <View className="flex-row items-center gap-2.5">
                      <View className="w-8 h-8 rounded-xl bg-white items-center justify-center">
                        <Icon name="clock" size={15} color={C.brand900} />
                      </View>
                      <Text className="text-[13px] font-bold text-slate-800">Time</Text>
                    </View>
                    <View className="flex-row items-center gap-1.5">
                      <Text className={`text-[13px] font-bold ${time ? 'text-brand-900' : 'text-slate-400'}`}>
                        {time ?? 'Set'}
                      </Text>
                      <Icon name="chevron-right" size={14} color={C.slate400} />
                    </View>
                  </Pressable>

                  {/* Repeat */}
                  <Pressable
                    onPress={() => setShowRepeat(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Choose a repeat"
                    className="flex-row items-center justify-between bg-brand-50 rounded-2xl px-4 py-3 active:opacity-80"
                  >
                    <View className="flex-row items-center gap-2.5">
                      <View className="w-8 h-8 rounded-xl bg-white items-center justify-center">
                        <Icon name="repeat" size={15} color={C.brand900} />
                      </View>
                      <Text className="text-[13px] font-bold text-slate-800">Repeat</Text>
                    </View>
                    <View className="flex-row items-center gap-1.5 flex-1 justify-end">
                      <Text
                        className={`text-[13px] font-bold text-right ${repeat.freq !== 'none' ? 'text-brand-900' : 'text-slate-400'}`}
                        numberOfLines={1}
                      >
                        {repeatLabelRule(repeat)}
                      </Text>
                      <Icon name="chevron-right" size={14} color={C.slate400} />
                    </View>
                  </Pressable>

                  {/* Priority */}
                  <View className="bg-brand-50 rounded-2xl px-4 py-3">
                    <Text className="text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-2">Priority</Text>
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
                  </View>
                </View>
              )}

              <Pressable
                onPress={submit}
                accessibilityRole="button"
                accessibilityLabel={editingTask ? 'Save task' : 'Add task'}
                className="mt-5 rounded-2xl overflow-hidden active:opacity-90"
              >
                <Gradient colors={[C.brand500, C.brand900]} className="py-3.5 rounded-2xl items-center shadow-md">
                  <Text className="text-white text-[15px] font-extrabold">
                    {editingTask ? 'Save changes' : 'Add task'}
                  </Text>
                </Gradient>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>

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
