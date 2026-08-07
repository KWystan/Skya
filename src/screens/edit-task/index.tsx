/**
 * "Edit task" full-screen page, styled after the Start Your Day planner's
 * plan step: header with back chevron + title/date/repeat badge, flat form
 * rows, and a footer with a delete link + gradient save. Replaces the old
 * bottom-sheet edit flow — the TaskSheet modal is now add-only.
 */
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '@/hooks/use-app-state';
import { addDays, keyOf, longWeekday, MONTHS, parseKey } from '@/utils/date';
import {
  NO_REPEAT,
  PRIORITIES,
  PRIORITY_META,
  repeatLabelRule,
  type Priority,
  type RepeatRule,
  type Task,
} from '@/utils/events';
import { C } from '@/utils/colors';
import { Gradient } from '@/components/gradient';
import { Icon } from '@/components/icon';
import { CategoryPicker } from '@/components/category-picker';
import { DatePickerModal } from '@/components/date-picker-modal';
import { TimePickerModal } from '@/components/time-picker-modal';
import { RepeatModal } from '@/components/repeat-modal';

/** Soft divider between flat form rows — matches the profile settings list. */
const DIVIDER = 'h-px bg-brand-200/30';

export function EditTaskScreen() {
  const { editingTask, closeSheet } = useAppState();
  const router = useRouter();
  const [hadTask, setHadTask] = useState(false);

  useEffect(() => {
    if (editingTask) setHadTask(true);
  }, [editingTask]);
  // Landing on this route without a task in state (deep link / stale mount)
  // → back home.
  useEffect(() => {
    if (!editingTask && !hadTask) router.replace('/');
  }, [editingTask, hadTask, router]);
  // Leaving the route (save, delete, or system/hardware back) clears the
  // in-flight edit target so a later remount can't surface a phantom task.
  // closeSheet is idempotent — safe alongside the explicit calls below.
  useEffect(() => () => closeSheet(), [closeSheet]);

  if (!editingTask) return null;

  return <EditForm task={editingTask} />;
}

function EditForm({ task }: { task: Task }) {
  const { editTask, deleteTask, showToast } = useAppState();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const savingRef = useRef(false);

  const [title, setTitle] = useState(task.title);
  const [cat, setCat] = useState(task.cat);
  const [start, setStart] = useState(parseKey(task.start));
  const [multiDay, setMultiDay] = useState(task.start !== task.end);
  const [end, setEnd] = useState(
    task.start !== task.end ? parseKey(task.end) : addDays(parseKey(task.start), 1),
  );
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [reminder, setReminder] = useState(task.reminder ?? false);
  const [time, setTime] = useState<string | null>(task.time ?? null);
  const [repeat, setRepeat] = useState<RepeatRule>(task.repeat ?? NO_REPEAT);
  const [showStart, setShowStart] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [showTime, setShowTime] = useState(false);
  const [showRepeat, setShowRepeat] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const submit = () => {
    // One-shot guard: two rapid taps would otherwise run editTask() twice
    // against the same closure and call router.back() twice. Only armed on
    // success so an empty title doesn't lock the button.
    if (savingRef.current) return;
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
    if (editTask(task.id, input)) {
      savingRef.current = true;
      router.back();
      showToast('Task updated ✓');
    }
  };

  const handleDelete = () => {
    deleteTask(task.id);
    router.back();
    showToast('Task removed 🗑');
  };

  return (
    <View className="flex-1">
      {/* Header: back, title + date, repeat badge */}
      <View className="flex-row items-center gap-3 px-4 pt-3 pb-2">
        <Pressable
          onPress={() => router.back()}
          className="w-9 h-9 items-center justify-center active:opacity-70"
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron-left" size={24} color={C.slate700} strokeWidth={2.6} />
        </Pressable>
        <View className="flex-1 min-w-0">
          <Text className="text-[18px] font-extrabold text-slate-800" numberOfLines={1}>
            Edit task
          </Text>
          <Text className="text-xs font-semibold text-slate-400">{formatDateLabel(keyOf(start))}</Text>
        </View>
        <View className="bg-brand-50 rounded-full px-3 py-1.5 max-w-[45%]">
          <Text className="text-xs font-extrabold text-brand-900" numberOfLines={1}>
            {repeatLabelRule(repeat)}
          </Text>
        </View>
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

        {/* ── More options drawer ── */}
        <Pressable
          onPress={() => setMoreOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: moreOpen }}
          className="flex-row items-center justify-between mt-5"
        >
          <Text className="text-[10px] font-extrabold uppercase tracking-widest text-brand-500">More options</Text>
          <View className={moreOpen ? 'rotate-180' : ''}>
            <Icon name="chevron-down" size={14} color={C.slate400} />
          </View>
        </Pressable>

        {moreOpen && (
          <View>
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
          </View>
        )}
      </ScrollView>

      {/* Footer: delete link + gradient save (mirrors the plan step's footer) */}
      <View className="px-4 pt-2 gap-2" style={{ paddingBottom: insets.bottom + 8 }}>
        <Pressable
          onPress={handleDelete}
          className="items-center py-2 active:opacity-70"
          accessibilityRole="button"
          accessibilityLabel="Delete task"
        >
          <Text className="text-[13px] font-bold text-rose-500">Delete task</Text>
        </Pressable>
        <Pressable
          onPress={submit}
          className="rounded-2xl overflow-hidden active:scale-[.98]"
          accessibilityRole="button"
          accessibilityLabel="Save changes"
        >
          <Gradient colors={[C.brand500, C.brand900]} className="py-3.5 items-center">
            <Text className="text-[15px] font-extrabold text-white">Save changes</Text>
          </Gradient>
        </Pressable>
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
    </View>
  );
}

/** "Tuesday, Feb 21" label for a `YYYY-MM-DD` key. */
function formatDateLabel(k: string): string {
  const d = parseKey(k);
  return `${longWeekday(d)}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}
