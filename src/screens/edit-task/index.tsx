/**
 * "Edit task" full-screen page: header with back chevron, title/date, and three
 * quick actions (mark done / duplicate / delete) wired straight into the CRUD
 * functions, flat form rows, and a single gradient save in the footer.
 * Replaces the old bottom-sheet edit flow — the TaskSheet modal is now add-only.
 */
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { Header, Text, TextInput } from '@/components/text';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '@/hooks/use-app-state';
import { keyOf, longWeekday, MONTHS, parseKey, timeLabel12 } from '@/utils/date';
import {
  DEFAULT_DURATION,
  NO_REPEAT,
  PRIORITIES,
  PRIORITY_META,
  repeatLabelRule,
  type Priority,
  type RepeatRule,
  type Task,
} from '@/utils/events';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';
import { Gradient } from '@/components/gradient';
import { Icon } from '@/components/icon';
import { CategoryPicker } from '@/components/category-picker';
import { DurationInput } from '@/components/duration-input';
import { DatePickerModal } from '@/components/date-picker-modal';
import { TimePickerModal } from '@/components/time-picker-modal';
import { RepeatModal } from '@/components/repeat-modal';

/** Soft divider between flat form rows — matches the profile settings list. */
function Divider() {
  const { theme } = useAppState();
  return <View className="h-px" style={{ backgroundColor: hexA(theme.border, 0.3) }} />;
}

export function EditTaskScreen() {
  const { tasks, closeSheet } = useAppState();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [hadTask, setHadTask] = useState(false);

  // The target task comes from the ROUTE PARAM (`/edit-task?id=…`), resolved
  // against live state — no cross-tick shared-state race on mount. Falling
  // back to nothing when the param is missing (deep link / stale mount).
  const task = useMemo(() => {
    if (typeof id !== 'string') return null;
    return tasks.find((t) => t.id === id) ?? null;
  }, [id, tasks]);

  useEffect(() => {
    if (task) setHadTask(true);
  }, [task]);
  // Landing on this route without a task (deep link / stale mount) → back home.
  useEffect(() => {
    if (!task && !hadTask) router.replace('/');
  }, [task, hadTask, router]);
  // Leaving the route (save, delete, or system/hardware back) clears the
  // in-flight edit target so a later remount can't surface a phantom task.
  // closeSheet is idempotent — safe alongside the explicit calls below.
  useEffect(() => () => closeSheet(), [closeSheet]);

  if (!task) return null;

  return <EditForm task={task} />;
}

function EditForm({ task }: { task: Task }) {
  const { editTask, deleteTask, toggleTask, addTask, showToast, theme } = useAppState();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const savingRef = useRef(false);

  const [title, setTitle] = useState(task.title);
  const [cat, setCat] = useState(task.cat);
  const [start, setStart] = useState(parseKey(task.start));
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [reminder, setReminder] = useState(task.reminder ?? false);
  const [time, setTime] = useState<string | null>(task.time ?? null);
  const [duration, setDuration] = useState(task.duration ?? DEFAULT_DURATION);
  const [repeat, setRepeat] = useState<RepeatRule>(task.repeat ?? NO_REPEAT);
  // Local mirror of done (for the task's own date) so the header check stays
  // live after a toggle (the provider's task object doesn't re-render from
  // toggleTask). Completion is per-day — the day is the task's start date.
  const [done, setDone] = useState(task.doneOn.includes(task.start));
  const [showStart, setShowStart] = useState(false);
  const [showTime, setShowTime] = useState(false);
  const [showRepeat, setShowRepeat] = useState(false);

  const submit = () => {
    // One-shot guard: two rapid taps would otherwise run editTask() twice
    // against the same closure and call router.back() twice. Only armed on
    // success so an empty title doesn't lock the button.
    if (savingRef.current) return;
    const input = {
      title,
      cat,
      start: keyOf(start),
      end: keyOf(start),
      priority,
      time,
      duration,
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

  const handleToggleDone = () => {
    toggleTask(task.id, task.start);
    setDone((d) => !d);
    showToast(done ? 'Marked not done' : 'Marked done ✓');
  };

  const handleDuplicate = () => {
    // A fresh copy of the current form values — addTask navigates the view to
    // the copy's date, which is the same date here, so nothing jumps.
    if (
      addTask({
        title,
        cat,
        start: keyOf(start),
        end: keyOf(start),
        priority,
        time,
        duration,
        reminder,
        repeat,
      })
    ) {
      showToast('Task duplicated ✓');
    }
  };

  return (
    <View className="flex-1" style={{ backgroundColor: theme.card }}>
      {/* Header: back, title + date, quick actions (done / duplicate / delete)
          — flat on the full card background, like the add-task sheet. */}
      <View className="flex-row items-center px-4 pt-2 pb-2">
        <Pressable
          onPress={() => router.back()}
          className="w-9 h-9 items-center justify-center active:opacity-70"
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron-left" size={24} color={C.slate700} strokeWidth={2.6} />
        </Pressable>
        <View className="flex-1 min-w-0 px-2">
          <Header className="text-[18px] font-extrabold text-slate-800" numberOfLines={1}>
            Edit task
          </Header>
          <Header className="text-xs font-semibold text-slate-400">{formatDateLabel(keyOf(start))}</Header>
        </View>
        <Pressable
          onPress={handleToggleDone}
          className="w-9 h-9 items-center justify-center active:opacity-70"
          accessibilityRole="button"
          accessibilityLabel={done ? 'Mark task as not done' : 'Mark task as done'}
        >
          <Icon name="check" size={20} color={done ? C.brand500 : C.slate400} strokeWidth={2.4} filled={done} />
        </Pressable>
        <Pressable
          onPress={handleDuplicate}
          className="w-9 h-9 items-center justify-center active:opacity-70"
          accessibilityRole="button"
          accessibilityLabel="Duplicate task"
        >
          <Icon name="copy" size={19} color={C.slate600} strokeWidth={2.2} />
        </Pressable>
        <Pressable
          onPress={handleDelete}
          className="w-9 h-9 items-center justify-center active:opacity-70"
          accessibilityRole="button"
          accessibilityLabel="Delete task"
        >
          <Icon name="trash" size={19} color={C.rose500} strokeWidth={2.2} />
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
            className="text-[19px] font-bold text-slate-800 px-1 py-6"
        />
        <Divider />

        {/* ── Category ── */}
        <CategoryPicker value={cat} onChange={setCat} />
        <Divider />

        {/* ── When ── */}
        <Header
          className="text-[10px] font-extrabold uppercase tracking-widest mt-5 mb-2"
          style={{ color: theme.textSoft }}
        >When</Header>
        <Pressable
          onPress={() => setShowStart(true)}
          accessibilityRole="button"
          accessibilityLabel="Pick the start date"
          className="flex-row items-center gap-3 py-3 active:opacity-80"
        >
          <View className="w-7 items-center justify-center">
            <Icon name="calendar" size={17} color={C.slate400} />
          </View>
          <Text className="flex-1 text-[16px] font-medium text-slate-800">{formatDateLabel(keyOf(start))}</Text>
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
            <Text className="text-[16px] font-medium text-slate-800">Reminder</Text>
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
          <Text className="flex-1 text-[16px] font-medium text-slate-800">Time</Text>
          <Header
            style={time ? { color: theme.textAccent } : undefined}
            className={`text-[14px] font-bold ${time ? '' : 'text-slate-400'}`}
          >
            {time ? timeLabel12(time) : 'Set'}
          </Header>
          <Icon name="chevron-right" size={15} color={C.slate300} />
        </Pressable>

        <Divider />
        {/* Duration — always available, time or not. */}
        <DurationInput value={duration} onChange={setDuration} />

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
          <Text className="flex-1 text-[16px] font-medium text-slate-800">Repeat</Text>
          <Text
            style={repeat.freq !== 'none' ? { color: theme.textAccent } : undefined}
            className={`text-[14px] font-bold text-right ${repeat.freq !== 'none' ? '' : 'text-slate-400'}`}
            numberOfLines={1}
          >
            {repeatLabelRule(repeat)}
          </Text>
          <Icon name="chevron-right" size={15} color={C.slate300} />
        </Pressable>

        <Divider />
        {/* Priority */}
        <View className="py-3">
            <Header
              className="text-[10px] font-extrabold uppercase tracking-widest mb-2"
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

      {/* Footer: gradient save (delete lives in the header now) */}
      <View className="px-4 pt-2" style={{ paddingBottom: insets.bottom + 8 }}>
        <Pressable
          onPress={submit}
          className="rounded-2xl overflow-hidden active:scale-[.98]"
          accessibilityRole="button"
          accessibilityLabel="Save changes"
        >
          <Gradient colors={theme.primaryGradient} className="py-3.5 items-center">
            <Text className="text-[15px] font-extrabold" style={{ color: theme.gradientText }}>
              Save changes
            </Text>
          </Gradient>
        </Pressable>
      </View>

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
    </View>
  );
}

/** "Tuesday, Feb 21" label for a `YYYY-MM-DD` key. */
function formatDateLabel(k: string): string {
  const d = parseKey(k);
  return `${longWeekday(d)}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}
