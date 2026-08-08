/**
 * Task "mark" picker — choose what the right-edge mark of a task row shows.
 * Two sections: **Progress** (pick the pie fill 6/6…1/6) and **Mood** (plain
 * borderless emojis). Tapping any option commits immediately.
 */
import { Modal, Pressable, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useAppState } from '@/hooks/use-app-state';
import { hexA } from '@/utils/theme';
import { PROGRESS_BY_PRIORITY, type Task, type TaskMark } from '@/utils/events';
import { ProgressPie } from './progress-pie';

/** Mood emoji choices for the `mood` mark. */
export const MARK_MOODS = ['😄', '🙂', '😐', '😕', '😢', '😤'];
/** Progress fill choices for the `pie` mark, 6/6 down to 1/6. */
const PROGRESS_LEVELS = [6, 5, 4, 3, 2, 1];

export interface MarkPatch {
  mark: TaskMark;
  mood?: string;
  progress?: number;
}

export function MarkPickerModal({
  visible,
  task,
  color,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  task: Task;
  color: string;
  onCancel(): void;
  onConfirm(patch: MarkPatch): void;
}) {
  const { theme } = useAppState();
  // The task's current fill, resolving the priority fallback so the open modal
  // highlights the segment count actually showing on the row.
  const currentFill = task.progress ?? PROGRESS_BY_PRIORITY[task.priority];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <View className="flex-1 items-center justify-center bg-black/40 px-6">
        <Pressable className="absolute inset-0" onPress={onCancel} accessibilityLabel="Close" />

        <View
          className="w-full max-w-sm rounded-3xl border shadow-sm px-5 py-4"
          style={{ backgroundColor: theme.card, borderColor: hexA(theme.border, 0.6) }}
        >
          <Header className="text-[17px] font-extrabold text-slate-800 text-center mb-4">Mark</Header>

          {/* Progress — pie fill level */}
            <Header
              className="text-[10px] font-extrabold uppercase tracking-widest mb-2"
            style={{ color: theme.textSoft }}
          >
            Progress
          </Header>
          <View className="flex-row justify-between">
            {PROGRESS_LEVELS.map((n) => {
              const on = task.mark !== 'mood' && currentFill === n;
              return (
                <Pressable
                  key={n}
                  onPress={() => onConfirm({ mark: 'pie', progress: n })}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${n} of 6 progress`}
                  className="items-center gap-1 active:opacity-70"
                >
                  <View
                    className="rounded-full p-1"
                    style={on ? { borderWidth: 2, borderColor: theme.primary } : undefined}
                  >
                    <ProgressPie color={color} filled={n} done={false} size={24} />
                  </View>
                  <Header
                    style={on ? { color: theme.textAccent } : undefined}
                    className={`text-[10px] font-bold ${on ? '' : 'text-slate-400'}`}
                  >
                    {n}/6
                  </Header>
                </Pressable>
              );
            })}
          </View>

          {/* Mood — plain emojis, no borders */}
            <Header
              className="text-[10px] font-extrabold uppercase tracking-widest mb-2 mt-5"
            style={{ color: theme.textSoft }}
          >
            Mood
          </Header>
          <View className="flex-row justify-between items-center">
            {MARK_MOODS.map((m) => {
              const on = task.mark === 'mood' && m === task.mood;
              return (
                <Pressable
                  key={m}
                  onPress={() => onConfirm({ mark: 'mood', mood: m })}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`Mood ${m}`}
                  className="items-center active:opacity-70"
                >
                  <Text className={`leading-none ${on ? 'text-[26px]' : 'text-[22px]'}`}>{m}</Text>
                  {on && (
                    <View
                      className="w-1.5 h-1.5 rounded-full mt-1"
                      style={{ backgroundColor: theme.primary }}
                    />
                  )}
                </Pressable>
              );
            })}
          </View>

          <View className="flex-row items-center justify-end mt-4">
            <Pressable onPress={onCancel} accessibilityRole="button" className="px-4 py-2 rounded-full active:opacity-70">
              <Text className="text-[13px] font-bold text-slate-400">Cancel</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
