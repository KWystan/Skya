/**
 * Repeat options dialog — a 2-column grid of the recurrence modes. Picking
 * Custom opens the nested custom-repeat dialog (every-N + day circles), and
 * Selected dates opens a multi-select date grid; every other option commits a
 * rule immediately.
 */
import { Modal, Pressable, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';
import { REPEAT_OPTIONS, repeatLabelRule, type RepeatRule } from '@/utils/events';
import { CustomRepeatModal } from './custom-repeat-modal';
import { SpecificDatesModal } from './specific-dates-modal';

export function RepeatModal({
  visible,
  value,
  onCancel,
  onSelect,
}: {
  visible: boolean;
  value: RepeatRule;
  onCancel(): void;
  onSelect(rule: RepeatRule): void;
}) {
  const { theme } = useAppState();
  const [customOpen, setCustomOpen] = useState(false);
  const [datesOpen, setDatesOpen] = useState(false);

  const pick = (freq: (typeof REPEAT_OPTIONS)[number]['freq']) => {
    if (freq === 'custom') {
      setCustomOpen(true);
      return;
    }
    if (freq === 'dates') {
      setDatesOpen(true);
      return;
    }
    onSelect({ freq, every: 1, days: [], dates: [] });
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
          className="w-full max-w-sm rounded-3xl border shadow-sm px-5 py-4"
          style={{ backgroundColor: theme.card, borderColor: hexA(theme.border, 0.6) }}
        >
          <Header className="text-[17px] font-extrabold text-slate-800 text-center mb-1">Repeat</Header>
          {value.freq !== 'none' && (
            <Text className="text-[12px] font-bold text-center mb-2" style={{ color: theme.textSoft }}>
              {repeatLabelRule(value)}
            </Text>
          )}

          <View className="flex-row flex-wrap gap-2 mt-2">
            {REPEAT_OPTIONS.map((o) => {
              const on = value.freq === o.freq;
              return (
                <Pressable
                  key={o.freq}
                  onPress={() => pick(o.freq)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  className={`w-[48%] px-4 py-3 rounded-2xl ${on ? 'border-2' : 'bg-white border'}`}
                  style={on
                    ? { backgroundColor: theme.surface, borderColor: theme.primary }
                    : { borderColor: theme.border }}
                >
                  <Text
                    style={on ? { color: theme.textAccent } : undefined}
                    className={`text-[13px] font-bold ${on ? '' : 'text-slate-600'}`}
                  >
                    {o.label}
                  </Text>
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

      <CustomRepeatModal
        visible={customOpen}
        initial={value}
        onCancel={() => setCustomOpen(false)}
        onDone={(rule) => {
          setCustomOpen(false);
          onSelect(rule);
        }}
      />
      <SpecificDatesModal
        visible={datesOpen}
        initial={value.freq === 'dates' ? value.dates ?? [] : []}
        onCancel={() => setDatesOpen(false)}
        onDone={(dates) => {
          setDatesOpen(false);
          onSelect({ freq: 'dates', every: 1, days: [], dates });
        }}
      />
    </Modal>
  );
}
