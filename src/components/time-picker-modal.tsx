/**
 * Time picker dialog. Three ways to set the time that stay in sync:
 *  - separate hour / minute TextInputs for manual entry,
 *  - the analog clock face (both hands draggable — grab the one to adjust),
 *  - quick-select suggestion chips.
 * AM/PM lives on the side, since the clock dial is 12-hour. Commits a 24h
 * `"HH:MM"` string.
 */
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { FONT_HEADER, Header, Text, TextInput } from '@/components/text';
import { useEffect, useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';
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
  const { theme } = useAppState();
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(0);
  // Raw field text, kept separate from the canonical time so typing never
  // fights a reformatted value (and no select-on-focus native call).
  const [hourText, setHourText] = useState('09');
  const [minuteText, setMinuteText] = useState('00');

  // Reset the picker each time it opens, anchored to `initial`.
  useEffect(() => {
    if (!visible) return;
    const [h, m] = (initial ?? '09:00').split(':').map(Number);
    const hh = Number.isFinite(h) && h >= 0 && h <= 23 ? h : 9;
    const mm = Number.isFinite(m) && m >= 0 && m <= 59 ? m : 0;
    setHour(hh);
    setMinute(mm);
    setHourText(pad(hh % 12 || 12));
    setMinuteText(pad(mm));
  }, [visible, initial]);

  /** Clock / suggestion changes update both the canonical time and the field text. */
  const setTime = ({ hour: h, minute: m }: ClockTime) => {
    setHour(h);
    setMinute(m);
    setHourText(pad(h % 12 || 12));
    setMinuteText(pad(m));
  };

  /** Parse + clamp the field text back into the canonical time (on blur / OK). */
  const commitText = (): ClockTime => {
    const hv = Number(hourText);
    const h12 = Number.isFinite(hv) && hv >= 1 && hv <= 12 ? hv : 12;
    const mv = Number(minuteText);
    const m = Number.isFinite(mv) ? Math.min(59, Math.max(0, mv)) : 0;
    const h = (h12 % 12) + (hour >= 12 ? 12 : 0);
    setHour(h);
    setMinute(m);
    setHourText(pad(h12));
    setMinuteText(pad(m));
    return { hour: h, minute: m };
  };

  const ampm = hour < 12 ? 'AM' : 'PM';

  /** Select the tapped meridian — each button sets its own, never toggles. */
  const setMeridian = (m: 'AM' | 'PM') => {
    if (m === ampm) return;
    setHour(m === 'PM' ? hour + 12 : hour - 12);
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

          <View
            className="w-full max-w-sm rounded-3xl border shadow-sm px-5 py-4"
            style={{ backgroundColor: theme.card, borderColor: hexA(theme.border, 0.6) }}
          >
            <Header className="text-[17px] font-extrabold text-slate-800 text-center mb-3">Set a time</Header>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* Digital readout + AM/PM */}
              <View className="flex-row items-center justify-center gap-4">
                <View
                  className="flex-row items-center bg-white rounded-2xl border shadow-sm px-3 py-1.5"
                  style={{ borderColor: hexA(theme.border, 0.6) }}
                >
                  <TextInput
                    value={hourText}
                    onChangeText={(t) => setHourText(t.replace(/[^\d]/g, '').slice(0, 2))}
                    keyboardType="number-pad"
                    maxLength={2}
                    accessibilityLabel="Hour"
                    className="w-12 text-[28px] font-extrabold text-slate-800 text-center p-0"
                    style={{ fontFamily: FONT_HEADER }}
                  />
                  <Header className="text-[28px] font-extrabold text-slate-300">:</Header>
                  <TextInput
                    value={minuteText}
                    onChangeText={(t) => setMinuteText(t.replace(/[^\d]/g, '').slice(0, 2))}
                    keyboardType="number-pad"
                    maxLength={2}
                    accessibilityLabel="Minute"
                    className="w-12 text-[28px] font-extrabold text-slate-800 text-center p-0"
                    style={{ fontFamily: FONT_HEADER }}
                  />
                </View>

                {/* AM / PM */}
                <View className="flex-row rounded-full p-1 gap-1" style={{ backgroundColor: theme.surface }}>
                  {(['AM', 'PM'] as const).map((m) => (
                    <Pressable
                      key={m}
                      onPress={() => setMeridian(m)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: ampm === m }}
                      className="px-3.5 py-2 rounded-full"
                      style={ampm === m ? { backgroundColor: theme.primary } : undefined}
                    >
                      <Text
                        style={ampm === m ? { color: theme.onPrimary } : { color: theme.textAccent }}
                        className="text-[12px] font-extrabold"
                      >
                        {m}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View className="items-center my-2">
                <AnalogClock value={{ hour, minute }} onChange={setTime} />
                <Text className="text-[11px] font-medium text-slate-400 mt-1">
                  Drag the hour or minute hand · or type a time
                </Text>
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
                      className={`px-3 py-1.5 rounded-full ${on ? '' : 'border'}`}
                      style={on
                        ? { backgroundColor: theme.primary }
                        : { backgroundColor: theme.surface, borderColor: theme.border }}
                    >
                      <Header
                        style={on ? { color: theme.onPrimary } : { color: theme.textAccent }}
                        className="text-[12px] font-bold"
                      >
                        {s.label}
                      </Header>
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
                  onPress={() => {
                    const { hour: h, minute: m } = commitText();
                    onConfirm(`${pad(h)}:${pad(m)}`);
                  }}
                  accessibilityRole="button"
                  className="px-5 py-2 rounded-full shadow-sm active:opacity-80"
                  style={{ backgroundColor: theme.primary }}
                >
                  <Text className="text-[13px] font-extrabold" style={{ color: theme.onPrimary }}>
                    OK
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
