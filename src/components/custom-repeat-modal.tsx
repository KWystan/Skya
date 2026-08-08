/**
 * Custom recurrence dialog: a "repeat every" stepper plus multi-select
 * day-of-week circles (shown Sunday-first like the spec). Commits a
 * `freq: 'custom'` rule with the chosen interval and days.
 */
import { Modal, Pressable, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useEffect, useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';
import { Icon } from './icon';
import type { RepeatRule } from '@/utils/events';

/** Display order — Sunday first, like the spec's `S M T W T F S`. */
const DISPLAY_DOW: { dow: number; label: string }[] = [
  { dow: 6, label: 'S' },
  { dow: 0, label: 'M' },
  { dow: 1, label: 'T' },
  { dow: 2, label: 'W' },
  { dow: 3, label: 'T' },
  { dow: 4, label: 'F' },
  { dow: 5, label: 'S' },
];

const MIN_EVERY = 1;
const MAX_EVERY = 30;

export function CustomRepeatModal({
  visible,
  initial,
  onCancel,
  onDone,
}: {
  visible: boolean;
  initial: RepeatRule;
  onCancel(): void;
  onDone(rule: RepeatRule): void;
}) {
  const { theme } = useAppState();
  const [every, setEvery] = useState(1);
  const [days, setDays] = useState<number[]>([]);

  useEffect(() => {
    if (!visible) return;
    setEvery(Math.min(MAX_EVERY, Math.max(MIN_EVERY, initial.every || 1)));
    setDays(initial.freq === 'custom' ? [...initial.days] : []);
  }, [visible, initial]);

  const toggleDay = (dow: number) => {
    setDays((prev) => (prev.includes(dow) ? prev.filter((d) => d !== dow) : [...prev, dow]));
  };

  const done = () => {
    if (days.length === 0) return;
    onDone({ freq: 'custom', every, days: [...days], dates: [] });
  };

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
          className="w-full max-w-sm rounded-3xl border shadow-sm px-5 py-5"
          style={{ backgroundColor: theme.card, borderColor: hexA(theme.border, 0.6) }}
        >
          <Header className="text-[17px] font-extrabold text-slate-800 text-center mb-4">Custom repeat</Header>

          {/* Repeat every N */}
          <View className="flex-row items-center justify-center gap-5">
            <Pressable
              onPress={() => setEvery((e) => Math.max(MIN_EVERY, e - 1))}
              accessibilityRole="button"
              accessibilityLabel="Decrease interval"
              className="w-10 h-10 rounded-full items-center justify-center active:scale-90"
              style={{ backgroundColor: theme.surface }}
            >
              <Icon name="minus" size={16} color={theme.textAccent} strokeWidth={3} />
            </Pressable>
            <View className="items-center w-24">
              <Header className="text-[28px] font-extrabold text-slate-800">{every}</Header>
              <Text className="text-[11px] font-bold text-slate-400">Repeat every day</Text>
            </View>
            <Pressable
              onPress={() => setEvery((e) => Math.min(MAX_EVERY, e + 1))}
              accessibilityRole="button"
              accessibilityLabel="Increase interval"
              className="w-10 h-10 rounded-full items-center justify-center active:scale-90"
              style={{ backgroundColor: theme.surface }}
            >
              <Icon name="plus" size={16} color={theme.textAccent} strokeWidth={3} />
            </Pressable>
          </View>

          {/* Day-of-week circles */}
          <Text className="text-[11px] font-bold text-slate-400 uppercase tracking-wide text-center mt-5 mb-3">
            Repeat on
          </Text>
          <View className="flex-row justify-between">
            {DISPLAY_DOW.map(({ dow, label }) => {
              const on = days.includes(dow);
              return (
                <Pressable
                  key={`${dow}-${label}`}
                  onPress={() => toggleDay(dow)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  className={`w-10 h-10 rounded-full items-center justify-center ${on ? '' : 'border'}`}
                  style={on
                    ? { backgroundColor: theme.primary }
                    : { backgroundColor: theme.surface, borderColor: theme.border }}
                >
                  <Text
                    style={on ? { color: theme.onPrimary } : undefined}
                    className={`text-[14px] font-extrabold ${on ? '' : 'text-slate-600'}`}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {days.length === 0 && (
            <Text className="text-[11px] font-semibold text-amber-500 text-center mt-2">
              Pick at least one day
            </Text>
          )}

          {/* Actions */}
          <View className="flex-row items-center justify-end mt-5">
            <Pressable onPress={onCancel} accessibilityRole="button" className="px-4 py-2 rounded-full active:opacity-70">
              <Text className="text-[13px] font-bold text-slate-400">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={done}
              accessibilityRole="button"
              className={`px-5 py-2 rounded-full shadow-sm active:opacity-80 ${
                days.length === 0 ? 'opacity-40' : ''
              }`}
              style={{ backgroundColor: theme.primary }}
            >
              <Text className="text-[13px] font-extrabold" style={{ color: theme.onPrimary }}>
                Done
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
