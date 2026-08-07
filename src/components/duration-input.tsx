/**
 * Duration selector for the add-task sheet and edit-task page: preset chips
 * (15m/30m/1h/1.5h/2h) plus a −/+ stepper. The caller renders it only when a
 * time is set, so a bare task never shows a meaningless duration row.
 */
import { Pressable, Text, View } from 'react-native';
import {
  clampDuration,
  DURATION_PRESETS,
  DURATION_STEP,
  durationChipLabel,
  durationLabel,
} from '@/utils/events';
import { C } from '@/utils/colors';
import { Icon } from './icon';

export function DurationInput({ value, onChange }: { value: number; onChange: (min: number) => void }) {
  return (
    <View className="py-3">
      <Text className="text-[10px] font-extrabold uppercase tracking-widest text-brand-500 mb-2">Duration</Text>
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
                className={`px-3 py-1.5 rounded-full ${on ? 'bg-brand-500' : 'bg-brand-50'}`}
              >
                <Text className={`text-[13px] font-bold ${on ? 'text-white' : 'text-slate-500'}`}>
                  {durationChipLabel(d)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View className="flex-row items-center gap-1 border border-brand-200 rounded-full px-1">
          <Pressable
            onPress={() => onChange(clampDuration(value - DURATION_STEP))}
            accessibilityRole="button"
            accessibilityLabel="Decrease duration"
            className="w-8 h-8 items-center justify-center active:opacity-70"
          >
            <Icon name="minus" size={14} color={C.slate600} strokeWidth={3} />
          </Pressable>
          <Text className="text-[12px] font-extrabold text-slate-800 min-w-[38px] text-center">
            {durationLabel(value)}
          </Text>
          <Pressable
            onPress={() => onChange(clampDuration(value + DURATION_STEP))}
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
