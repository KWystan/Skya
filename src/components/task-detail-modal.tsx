/**
 * Task detail modal — opened by tapping a task anywhere (list, schedule,
 * agenda). Shows the task's name, category, time and duration, a live timer
 * (Start/Stop) that accumulates a per-task lifetime total, a special-note
 * input persisted to SQLite, and an "Edit task" button that routes to the
 * full edit page. Closing the modal mid-timer saves the elapsed time.
 */
import { Modal, Pressable, TextInput as RNTextInput, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useEffect, useMemo, useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { timeLabel12 } from '@/utils/date';
import { DEFAULT_DURATION, durationLabel, repeatLabelRule, tickingLabel, type Task } from '@/utils/events';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';
import { Icon } from './icon';
import { Checkbox } from './checkbox';

export function TaskDetailModal({ task, onClose }: { task: Task | null; onClose(): void }) {
  const { tasks, catStyle, openEditTask, updateTaskNote, showToast, theme, runningTaskId, timerStartedAt, timerTimedOut, startTimer, stopTimer, addSubtask, toggleSubtask, deleteSubtask } =
    useAppState();
  /** Re-renders every second while a countdown runs, to keep the readout live. */
  const [nowTick, setNowTick] = useState(0);
  const [note, setNote] = useState('');
  const [subDraft, setSubDraft] = useState('');

  /** Countdown target — the task's duration in seconds (0 = no timer). */
  const durSec = (task?.duration ?? 0) * 60;
  const timed = durSec > 0;

  // Live copy of the canonical task so the total-time row reflects updates
  // (timer stops, note saves) without remounting the timer state.
  const live = useMemo(() => {
    if (!task) return null;
    const base = tasks.find((t) => t.id === task.id.split('#')[0]);
    return base ?? task;
  }, [task, tasks]);

  // Tick while THIS task's countdown runs (the session lives in AppState, so
  // it keeps running while the modal is closed; reopening shows it live).
  const running =
    runningTaskId !== null && timerStartedAt !== null && runningTaskId === task?.id.split('#')[0];
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNowTick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [running]);

  // Seed the note each time the modal opens (timer state is NOT reset — the
  // countdown survives closing the modal).
  useEffect(() => {
    setNote(task?.note ?? '');
  }, [task?.id]);

  if (!task || !live) return null;

  const c = catStyle(task.cat);
  const elapsed = running
    ? Math.min(Math.floor((Date.now() - timerStartedAt) / 1000), durSec)
    : 0;
  const remaining = Math.max(0, durSec - elapsed);

  const toggleTimer = () => {
    if (!running) {
      startTimer(task.id);
      showToast(`Started: ${task.title} ⏱`);
      return;
    }
    stopTimer();
    showToast('Finish task ✓');
  };

  const edit = () => {
    // Navigate first, then close the modal — avoids a same-tick unmount race
    // with the route push on some Android versions.
    openEditTask(task);
    onClose();
  };

  const add = () => {
    if (addSubtask(task.id, subDraft)) setSubDraft('');
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 items-center justify-center bg-black/40 px-6">
        <Pressable className="absolute inset-0" onPress={onClose} accessibilityLabel="Close" />

        <View
          className="w-full max-w-sm rounded-3xl border shadow-sm px-5 py-4"
          style={{ backgroundColor: theme.card, borderColor: hexA(theme.border, 0.6) }}
        >
          {/* Header: title + close */}
          <View className="flex-row items-start justify-between gap-2">
            <Header className="flex-1 text-[19px] font-extrabold text-slate-800 leading-snug" numberOfLines={2}>
              {task.title}
            </Header>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
              className="w-8 h-8 rounded-full items-center justify-center active:opacity-70"
              style={{ backgroundColor: theme.surface }}
            >
              <Icon name="close" size={15} color={C.slate500} strokeWidth={2.4} />
            </Pressable>
          </View>

          {/* Info rows: category · time · duration · repeat */}
          <View className="flex-row flex-wrap gap-x-4 gap-y-1.5 mt-3">
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
              <Text className="text-xs font-bold text-slate-600">{c.label}</Text>
            </View>
            {task.time && (
              <View className="flex-row items-center gap-1">
                <Icon name="clock" size={12} color={C.slate400} strokeWidth={2.4} />
                <Text className="text-xs font-bold text-slate-600">{timeLabel12(task.time)}</Text>
              </View>
            )}
            {timed && (
              <View className="flex-row items-center gap-1">
                <Icon name="layers" size={12} color={C.slate400} strokeWidth={2.4} />
                <Text className="text-xs font-bold text-slate-600">{durationLabel(task.duration ?? DEFAULT_DURATION)}</Text>
              </View>
            )}
            {task.repeat && task.repeat.freq !== 'none' && (
              <View className="flex-row items-center gap-1">
                <Icon name="repeat" size={12} color={C.slate400} strokeWidth={2.4} />
                <Text className="text-xs font-bold text-slate-600">{repeatLabelRule(task.repeat)}</Text>
              </View>
            )}
          </View>

          {/* Center: stopwatch countdown of the task's duration → 0. */}
          {timed && (
            <View className="mt-5 items-center">
              {/* Stopwatch face */}
              <View
                className="w-36 h-36 rounded-full items-center justify-center border-4"
                style={{
                  borderColor: running ? theme.primary : timerTimedOut ? '#10B981' : hexA(theme.primary, 0.45),
                  backgroundColor: running
                    ? hexA(theme.primary, 0.12)
                    : timerTimedOut
                      ? 'rgba(16,185,129,0.10)'
                      : theme.surface,
                }}
              >
                <Text
                  className="text-[34px] font-extrabold text-slate-800 leading-none"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {tickingLabel(remaining)}
                </Text>
                <Header
                  className="text-[9px] font-extrabold uppercase tracking-widest mt-1.5"
                  style={{ color: timerTimedOut ? '#059669' : theme.textSoft }}
                >
                  {running ? 'running' : timerTimedOut ? "time's up" : 'countdown'}
                </Header>
              </View>

              {/* Start / Stop / Restart */}
              <Pressable
                onPress={toggleTimer}
                accessibilityRole="button"
                accessibilityLabel={running ? 'Stop the timer' : timerTimedOut ? 'Restart the timer' : 'Start the timer'}
                className="mt-5 w-full py-3.5 rounded-full items-center active:scale-[.98]"
                style={{
                  backgroundColor: running ? theme.surface : theme.primary,
                  borderWidth: running ? 1 : 0,
                  borderColor: theme.border,
                }}
              >
                <Text
                  className="text-[15px] font-extrabold"
                  style={{ color: running ? theme.textAccent : theme.onPrimary }}
                >
                  {running ? 'Stop' : timerTimedOut ? 'Restart' : 'Start'}
                </Text>
              </Pressable>
            </View>
          )}

          {/* Subtasks — checklist with add/toggle/delete. */}
          <View className="mt-4">
            <View className="flex-row items-center justify-between mb-1">
              <Header className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                Subtasks
              </Header>
              {live.subs && live.subs.length > 0 && (
                <Header className="text-[10px] font-extrabold text-slate-400">
                  {live.subs.filter((s) => s.done).length}/{live.subs.length}
                </Header>
              )}
            </View>

            {live.subs && live.subs.length > 0 && (
              <View className="gap-1 mb-2">
                {live.subs.map((s) => (
                  <View key={s.id} className="flex-row items-center gap-2 py-0.5">
                    <Checkbox
                      done={s.done}
                      onToggle={() => toggleSubtask(task.id, s.id)}
                    />
                    <Text
                      className={`flex-1 text-[13px] font-bold ${s.done ? 'line-through text-slate-400' : 'text-slate-800'}`}
                      numberOfLines={2}
                    >
                      {s.title}
                    </Text>
                    <Pressable
                      onPress={() => deleteSubtask(task.id, s.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Delete subtask "${s.title}"`}
                      className="w-7 h-7 items-center justify-center active:opacity-70"
                    >
                      <Icon name="trash" size={13} color={C.slate400} strokeWidth={2.2} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            <View className="flex-row items-center gap-2">
              <RNTextInput
                value={subDraft}
                onChangeText={setSubDraft}
                onSubmitEditing={add}
                returnKeyType="done"
                maxLength={120}
                placeholder="Add a subtask…"
                placeholderTextColor={C.slate400}
                accessibilityLabel="New subtask title"
                className="flex-1 rounded-xl px-3 py-2 text-[13px] font-bold text-slate-800"
                style={{ backgroundColor: theme.surface }}
              />
              <Pressable
                onPress={add}
                accessibilityRole="button"
                accessibilityLabel="Add subtask"
                className="w-9 h-9 rounded-full items-center justify-center active:scale-90"
                style={{ backgroundColor: theme.primary }}
              >
                <Icon name="plus" size={17} color={theme.onPrimary} strokeWidth={2.8} />
              </Pressable>
            </View>
          </View>

          {/* Special note */}
          <View className="mt-4">
            <Header className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-1">
              Special note
            </Header>
            <RNTextInput
              value={note}
              onChangeText={(t) => {
                setNote(t);
                updateTaskNote(task.id, t);
              }}
              placeholder="Add a special note…"
              placeholderTextColor={C.slate400}
              multiline
              maxLength={300}
              accessibilityLabel="Special note"
              className="rounded-2xl px-3.5 py-3 text-[13px] font-bold text-slate-800 min-h-[64px]"
              style={{ backgroundColor: theme.surface, textAlignVertical: 'top' }}
            />
          </View>

          {/* Footer: edit task */}
          <Pressable
            onPress={edit}
            accessibilityRole="button"
            accessibilityLabel="Edit task"
            className="mt-4 w-full py-2.5 rounded-full items-center active:scale-[.98] border"
            style={{ borderColor: theme.border }}
          >
            <Text className="text-[13px] font-extrabold" style={{ color: theme.textAccent }}>
              Edit task
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
