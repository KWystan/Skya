/**
 * Time picker dialog. Three ways to set the time that stay in sync:
 *  - a digital `HH:MM` TextInput for manual entry,
 *  - the analog clock face (drag hour / minute hands),
 *  - quick-select suggestion chips.
 * A segmented Hour/Minute control picks which hand the dial edits; AM/PM lives
 * on the side, since the clock dial is 12-hour. Commits a 24h `"HH:MM"` string.
 */
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useEffect, useState } from 'react';
import { C } from '@/utils/colors';
import { AnalogClock, type ClockTime } from './analog-clock';

const SUGGESTIONS = [
  { label: '8:00 AM', hour: 8, minute: 0 },
  { label: '12:00 PM', hour: 12, minute: 0 },
  { label: '3:00 PM', hour: 15, minute: 0 },
  { label: '6:00 PM', hour: 18, minute: 0 },
  { label: '9:00 PM', hour: 21, minute: 0 },
];

const pad = (n: number) => String(n).padStart(2, '0');

export function TimePickerModal({
  visible,
  initial,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  /** `"HH:MM"` 24h, or null for a sensible default. */
  initial: string | null;
  onCancel(): void;
  onConfirm(t: string): void;
}) {
  const [mode, setMode] = useState<'hour' | 'minute'>('hour');
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(0);

  // Reset the picker each time it opens, anchored to `initial`.
  useEffect(() => {
    if (!visible) return;
    const [h, m] = (initial ?? '09:00').split(':').map(Number);
    setMode('hour');
    setHour(Number.isFinite(h) && h >= 0 && h <= 23 ? h : 9);
    setMinute(Number.isFinite(m) && m >= 0 && m <= 59 ? m : 0);
  }, [visible, initial]);

  const setTime = ({ hour: h, minute: m }: ClockTime) => {
    setHour(h);
    setMinute(m);
  };

  /** Sync the analog clock from a manual 4-digit entry like `1345`. */
  const onText = (t: string) => {
    const raw = t.replace(/[^\d]/g, '').slice(0, 4);
    if (raw.length < 2) return;
    const h12 = Math.max(1, Math.min(12, Number(raw.slice(0, 2))));
    const m = raw.length >= 4 ? Math.min(59, Number(raw.slice(2, 4))) : minute;
    setHour((h12 % 12) + (hour >= 12 ? 12 : 0));
    setMinute(m);
  };

  const h12 = hour % 12 || 12;
  const ampm = hour < 12 ? 'AM' : 'PM';

  const toggleMeridian = () => {
    if (ampm === 'AM') setHour(hour + 12);
    else setHour(hour - 12);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <View className="flex-1 items-center justify-center bg-black/40 px-6">
          <Pressable className="absolute inset-0" onPress={onCancel} accessibilityLabel="Close" />

          <View className="w-full max-w-sm bg-white rounded-3xl border border-brand-200/60 shadow-sm px-5 py-4">
            <Text className="text-[17px] font-extrabold text-slate-800 text-center mb-3">Set a time</Text>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* Digital readout + AM/PM */}
              <View className="flex-row items-center justify-center gap-3">
                <TextInput
                  value={`${pad(h12)}:${pad(minute)}`}
                  onChangeText={onText}
                  keyboardType="number-pad"
                  maxLength={5}
                  selectTextOnFocus
                  className="bg-white border border-brand-200 rounded-2xl px-4 py-2 text-[26px] font-extrabold text-slate-800 text-center"
                />
                <View className="gap-1.5">
                  {(['AM', 'PM'] as const).map((m) => (
                    <Pressable
                      key={m}
                      onPress={toggleMeridian}
                      accessibilityRole="button"
                      accessibilityState={{ selected: ampm === m }}
                      className={`px-3.5 py-1.5 rounded-full ${
                        ampm === m ? 'bg-brand-500' : 'bg-brand-50'
                      }`}
                    >
                      <Text className={`text-[12px] font-extrabold ${ampm === m ? 'text-white' : 'text-brand-900'}`}>
                        {m}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Hour / Minute segment control */}
              <View className="flex-row bg-brand-50 rounded-full p-1 mt-3 self-center">
                {(['hour', 'minute'] as const).map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => setMode(m)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: mode === m }}
                    className={`px-5 py-1.5 rounded-full ${mode === m ? 'bg-white shadow-sm' : ''}`}
                  >
                    <Text className={`text-[13px] font-extrabold ${mode === m ? 'text-brand-900' : 'text-slate-400'}`}>
                      {m === 'hour' ? 'Hour' : 'Minute'}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View className="items-center my-2">
                <AnalogClock value={{ hour, minute }} mode={mode} onChange={setTime} />
              </View>

              {/* Quick suggestions */}
              <View className="flex-row flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => {
                  const on = hour === s.hour && minute === s.minute;
                  return (
                    <Pressable
                      key={s.label}
                      onPress={() => setTime({ hour: s.hour, minute: s.minute })}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      className={`px-3 py-1.5 rounded-full ${
                        on ? 'bg-brand-500' : 'bg-brand-50 border border-brand-200'
                      }`}
                    >
                      <Text className={`text-[12px] font-bold ${on ? 'text-white' : 'text-brand-900'}`}>
                        {s.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Actions */}
              <View className="flex-row items-center justify-end mt-4 pb-1">
                <Pressable onPress={onCancel} accessibilityRole="button" className="px-4 py-2 rounded-full active:opacity-70">
                  <Text className="text-[13px] font-bold text-slate-400">Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={() => onConfirm(`${pad(hour)}:${pad(minute)}`)}
                  accessibilityRole="button"
                  className="bg-brand-500 px-5 py-2 rounded-full shadow-sm active:opacity-80"
                >
                  <Text className="text-[13px] font-extrabold text-white">OK</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
