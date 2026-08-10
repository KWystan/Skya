/**
 * The tappable right-edge "mark" of a task row. Shows the task's mark — the
 * 6-segment progress pie by default, or a picked mood emoji — and opens the
 * mark picker on tap. Sits inside the row's edit Pressable: the inner
 * Pressable claims the touch, so tapping the mark never opens the editor.
 */
import { Pressable } from 'react-native';
import { Text } from '@/components/text';
import { useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { PROGRESS_BY_PRIORITY, type Task } from '@/utils/events';
import { ProgressPie } from './progress-pie';
import { MarkPickerModal, type MarkPatch } from './mark-picker-modal';

export function TaskMark({ task }: { task: Task }) {
  const { updateTaskMark, catStyle, selectedK } = useAppState();
  const [open, setOpen] = useState(false);
  const c = catStyle(task.cat);

  const commit = (patch: MarkPatch) => {
    updateTaskMark(task.id, patch);
    setOpen(false);
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Choose task mark"
        className="items-center justify-center"
      >
        {task.mark === 'mood' && task.mood ? (
          <Text className="text-[18px] leading-tight">{task.mood}</Text>
        ) : (
          <ProgressPie
            color={c.color}
            filled={task.progress ?? PROGRESS_BY_PRIORITY[task.priority]}
            done={task.doneOn.includes(selectedK)}
          />
        )}
      </Pressable>
      <MarkPickerModal
        visible={open}
        task={task}
        color={c.color}
        onCancel={() => setOpen(false)}
        onConfirm={commit}
      />
    </>
  );
}
