/**
 * Round "done" toggle shared by the activity list, agenda and daily notes.
 * `enabled={false}` renders a muted border (e.g. a routine that isn't active
 * on the selected day).
 */
import { Pressable } from 'react-native';
import { useAppState } from '@/hooks/use-app-state';
import { C } from '@/utils/colors';
import { Icon } from './icon';

interface CheckboxProps {
  done: boolean;
  onToggle(): void;
  enabled?: boolean;
}

export function Checkbox({ done, onToggle, enabled = true }: CheckboxProps) {
  const { theme } = useAppState();
  const border = done
    ? 'bg-emerald-400 border-emerald-400'
    : enabled
      ? ''
      : 'border-slate-200';
  return (
    <Pressable
      onPress={onToggle}
      hitSlop={8}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      style={!done && enabled ? { borderColor: theme.border } : undefined}
      className={`w-6 h-6 shrink-0 rounded-full border-2 items-center justify-center active:scale-90 ${border}`}
    >
      <Icon name="check" size={12} color={done ? C.white : 'transparent'} strokeWidth={3.5} />
    </Pressable>
  );
}
