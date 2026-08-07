/**
 * Status picker dialog for the calendar-header badge. Lists the preset statuses
 * (plus "None" to hide the badge); the chosen id is stored verbatim in
 * `profile.status`. Cancel / OK commit the draft.
 */
import { Modal, Pressable, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import { STATUS_OPTIONS } from '@/utils/settings';
import { C } from '@/utils/colors';
import { Icon } from './icon';

export function StatusPickerModal({
  visible,
  current,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  /** Currently selected status id ('' = badge hidden). */
  current: string;
  onCancel(): void;
  onConfirm(status: string): void;
}) {
  const [draft, setDraft] = useState(current);

  // Reset the picker each time it opens, anchored to the current status.
  useEffect(() => {
    if (visible) setDraft(current);
  }, [visible, current]);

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

        <View className="w-full max-w-sm bg-white rounded-3xl border border-brand-200/60 shadow-sm px-5 py-4">
          <Text className="text-[17px] font-extrabold text-slate-800 text-center mb-3">Set a status</Text>

          <View className="gap-1">
            {STATUS_OPTIONS.map((s) => {
              const on = s.id === draft;
              return (
                <Pressable
                  key={s.id || 'none'}
                  onPress={() => setDraft(s.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  className={`flex-row items-center gap-2.5 px-3 py-2.5 rounded-xl active:scale-[.97] ${
                    on ? 'bg-brand-50' : ''
                  }`}
                >
                  <View className={`w-2.5 h-2.5 rounded-full ${s.dot}`} />
                  <Text className={`text-[14px] font-bold ${on ? 'text-brand-900' : 'text-slate-600'}`}>
                    {s.label}
                  </Text>
                  {on && (
                    <View className="ml-auto">
                      <Icon name="check" size={14} color={C.brand500} strokeWidth={3} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>

          <View className="flex-row items-center justify-end mt-3 pb-1">
            <Pressable onPress={onCancel} accessibilityRole="button" className="px-4 py-2 rounded-full active:opacity-70">
              <Text className="text-[13px] font-bold text-slate-400">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => onConfirm(draft)}
              accessibilityRole="button"
              className="bg-brand-500 px-5 py-2 rounded-full shadow-sm active:opacity-80"
            >
              <Text className="text-[13px] font-extrabold text-white">OK</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
