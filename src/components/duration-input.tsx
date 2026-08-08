/**
 * Duration selector for the add-task sheet and edit-task page: preset chips
 * (15m/30m/1h/1.5h/2h), a −/+ stepper, and a directly editable value — tap the
 * readout to type any specific duration as minutes (`90`) or `h:mm` (`1:30`).
 * The caller renders it only when a time is set, so a bare task never shows a
 * meaningless duration row.
 */
import { Pressable, Text, TextInput, View } from 'react-native';
import { useState } from 'react';
import {
  clampDuration,
  DURATION_PRESETS,
  DURATION_STEP,
  durationChipLabel,
  durationLabel,
} from '@/utils/events';
import { useAppState } from '@/hooks/use-app-state';
import { C } from '@/utils/colors';
import { Icon } from './icon';

/** Parse a typed duration: plain number = minutes, `h:mm` = hours:minutes. */
const parseDuration = (text: string): number | null => {
  const t = text.trim();
  if (!t) return null;
  if (t.includes(':')) {
    const [h, m] = t.split(':').map(Number);
    if (Number.isFinite(h) && Number.isFinite(m) && h >= 0 && m >= 0) return h * 60 + m;
    return null;
  }
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

export function DurationInput({ value, onChange }: { value: number; onChange: (min: number) => void }) {
  const { theme } = useAppState();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const startEditing = () => {
    setDraft(String(value));
    setEditing(true);
  };
  const commitDraft = () => {
    const parsed = parseDuration(draft);
    if (parsed !== null) onChange(clampDuration(Math.round(parsed)));
    setEditing(false);
  };
  /** Step from the committed value, or from an in-flight typed draft. */
  const step = (dir: number) => {
    const base = editing ? (parseDuration(draft) ?? value) : value;
    onChange(clampDuration(Math.round(base) + dir * DURATION_STEP));
    setEditing(false);
  };

  return (
    <View className="py-3">
      <Text
        className="text-[10px] font-extrabold uppercase tracking-widest mb-2"
        style={{ color: theme.textSoft }}
      >Duration</Text>
      <View className="flex-row items-center gap-3">
        <View className="flex-1 flex-row flex-wrap gap-2">
          {DURATION_PRESETS.map((d) => {
            const on = value === d;
            return (
              <Pressable
                key={d}
                onPress={() => onChange(d)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                className="px-3 py-1.5 rounded-full"
                style={{ backgroundColor: on ? theme.primary : theme.surface }}
              >
                <Text
                  style={on ? { color: theme.onPrimary } : undefined}
                  className={`text-[13px] font-bold ${on ? '' : 'text-slate-500'}`}
                >
                  {durationChipLabel(d)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View className="flex-row items-center gap-1 border rounded-full px-1" style={{ borderColor: theme.border }}>
          <Pressable
            onPress={() => step(-1)}
            accessibilityRole="button"
            accessibilityLabel="Decrease duration"
            className="w-8 h-8 items-center justify-center active:opacity-70"
          >
            <Icon name="minus" size={14} color={C.slate600} strokeWidth={3} />
          </Pressable>
          {editing ? (
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onBlur={commitDraft}
              onSubmitEditing={commitDraft}
              autoFocus
              selectTextOnFocus
              keyboardType="numbers-and-punctuation"
              maxLength={5}
              accessibilityLabel="Duration in minutes or hours:minutes"
              className="text-[12px] font-extrabold text-slate-800 min-w-[44px] text-center py-1"
            />
          ) : (
            <Pressable
              onPress={startEditing}
              accessibilityRole="button"
              accessibilityLabel={`Edit duration, currently ${durationLabel(value)}`}
              className="flex-row items-center gap-0.5 active:opacity-70"
            >
              <Text
                className="text-[12px] font-extrabold text-slate-800 min-w-[38px] text-center"
                accessibilityLiveRegion="polite"
              >
                {durationLabel(value)}
              </Text>
              <Icon name="edit" size={11} color={C.slate400} strokeWidth={2.4} />
            </Pressable>
          )}
          <Pressable
            onPress={() => step(1)}
            accessibilityRole="button"
            accessibilityLabel="Increase duration"
            className="w-8 h-8 items-center justify-center active:opacity-70"
          >
            <Icon name="plus" size={14} color={C.slate600} strokeWidth={3} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
