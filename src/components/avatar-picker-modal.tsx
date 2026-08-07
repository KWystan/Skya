/**
 * Avatar picker dialog. A grid of emoji avatars rendered on the branded
 * gradient circle; the first tile (the name's initial) is the fallback that
 * shows whenever no emoji is chosen. Cancel / OK commit the draft avatar.
 */
import { Modal, Pressable, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import { C } from '@/utils/colors';
import { AVATAR_OPTIONS } from '@/utils/settings';
import { Gradient } from './gradient';

export function AvatarPickerModal({
  visible,
  name,
  current,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  /** Display name used to render the initial-letter fallback tile. */
  name: string;
  /** Currently selected avatar emoji ('' = initial fallback). */
  current: string;
  onCancel(): void;
  onConfirm(avatar: string): void;
}) {
  const [draft, setDraft] = useState(current);

  // Reset the picker each time it opens, anchored to the current avatar.
  useEffect(() => {
    if (visible) setDraft(current);
  }, [visible, current]);

  const initial = (name.trim()[0] ?? '?').toUpperCase();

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
          <Text className="text-[17px] font-extrabold text-slate-800 text-center mb-3">Pick an avatar</Text>

          <View className="flex-row flex-wrap justify-center gap-3">
            {AVATAR_OPTIONS.map((a) => {
              const on = a === draft;
              return (
                <Pressable
                  key={a === '' ? 'initial' : a}
                  onPress={() => setDraft(a)}
                  accessibilityRole="button"
                  accessibilityLabel={a === '' ? 'Initial letter' : `Avatar ${a}`}
                  accessibilityState={{ selected: on }}
                  className={`w-14 h-14 rounded-full items-center justify-center border-2 ${
                    on ? 'border-brand-900' : 'border-transparent'
                  }`}
                >
                  <Gradient
                    colors={[C.brand500, C.brand900]}
                    className="w-12 h-12 rounded-full items-center justify-center"
                  >
                    {a === '' ? (
                      <Text className="text-white text-xl font-extrabold">{initial}</Text>
                    ) : (
                      <Text className="text-white text-xl">{a}</Text>
                    )}
                  </Gradient>
                </Pressable>
              );
            })}
          </View>

          <View className="flex-row items-center justify-end mt-4 pb-1">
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
