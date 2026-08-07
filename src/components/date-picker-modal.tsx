/**
 * Month-grid single-date picker (centered dialog). Prev/next month, a Today
 * shortcut and Cancel/OK commit the draft date as a `YYYY-MM-DD` key.
 */
import { Modal, Pressable, Text, View } from 'react-native';
import { useEffect, useMemo, useState } from 'react';
import { DOW, MONTHS, daysInMonth, keyOf, makeKey, parseKey } from '@/utils/date';
import { C } from '@/utils/colors';
import { Icon } from './icon';

export function DatePickerModal({
  visible,
  initial,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  /** `YYYY-MM-DD` key the picker starts at. */
  initial: string;
  onCancel(): void;
  onConfirm(k: string): void;
}) {
  const [viewY, setViewY] = useState(() => parseKey(initial).getFullYear());
  const [viewM, setViewM] = useState(() => parseKey(initial).getMonth());
  const [draft, setDraft] = useState(initial);

  // Reset the picker each time it opens, anchored to `initial`.
  useEffect(() => {
    if (!visible) return;
    const d = parseKey(initial);
    setViewY(d.getFullYear());
    setViewM(d.getMonth());
    setDraft(initial);
  }, [visible, initial]);

  const go = (delta: number) => {
    let y = viewY;
    let m = viewM + delta;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setViewY(y);
    setViewM(m);
  };

  const todayK = keyOf(new Date());

  /** `YYYY-MM-DD` keys for every visible cell; `null` cells pad the leading week. */
  const cells = useMemo(() => {
    const firstDow = (new Date(viewY, viewM, 1).getDay() + 6) % 7; // 0 = Mon
    const dim = daysInMonth(viewY, viewM);
    const total = Math.ceil((firstDow + dim) / 7) * 7;
    return Array.from({ length: total }, (_, i) => {
      const day = i - firstDow + 1;
      return day >= 1 && day <= dim ? makeKey(viewY, viewM, day) : null;
    });
  }, [viewY, viewM]);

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
          <Text className="text-[17px] font-extrabold text-slate-800 text-center mb-2">Pick a date</Text>

          {/* Month header */}
          <View className="flex-row items-center justify-between">
            <Pressable
              onPress={() => go(-1)}
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              className="w-9 h-9 rounded-full bg-brand-50 items-center justify-center active:scale-90"
            >
              <Icon name="chevron-left" size={16} color={C.brand900} />
            </Pressable>
            <Text className="text-[15px] font-extrabold text-slate-800">
              {MONTHS[viewM]} {viewY}
            </Text>
            <Pressable
              onPress={() => go(1)}
              accessibilityRole="button"
              accessibilityLabel="Next month"
              className="w-9 h-9 rounded-full bg-brand-50 items-center justify-center active:scale-90"
            >
              <Icon name="chevron-right" size={16} color={C.brand900} />
            </Pressable>
          </View>

          {/* DOW header */}
          <View className="flex-row mt-3">
            {DOW.map((d) => (
              <View key={d} className="w-[14.28%] items-center">
                <Text className="text-[10px] font-extrabold text-slate-400 uppercase">{d}</Text>
              </View>
            ))}
          </View>

          {/* Day grid */}
          <View className="flex-row flex-wrap mt-1">
            {cells.map((k, i) =>
              k === null ? (
                <View key={`blank-${i}`} className="w-[14.28%] aspect-square" />
              ) : (
                <View key={k} className="w-[14.28%] aspect-square px-0.5 py-0.5">
                  <Pressable
                    onPress={() => setDraft(k)}
                    accessibilityRole="button"
                    accessibilityLabel={k}
                    className={`flex-1 rounded-xl items-center justify-center ${
                      k === draft ? 'bg-brand-500' : k === todayK ? 'bg-brand-50' : ''
                    }`}
                  >
                    <Text
                      className={`text-[13px] font-bold ${
                        k === draft ? 'text-white' : k === todayK ? 'text-brand-900' : 'text-slate-600'
                      }`}
                    >
                      {Number(k.slice(-2))}
                    </Text>
                  </Pressable>
                </View>
              ),
            )}
          </View>

          {/* Actions */}
          <View className="flex-row items-center mt-4">
            <Pressable
              onPress={() => {
                setViewY(parseKey(todayK).getFullYear());
                setViewM(parseKey(todayK).getMonth());
                setDraft(todayK);
              }}
              accessibilityRole="button"
              className="flex-row items-center gap-1.5 bg-brand-50 rounded-full px-3.5 py-2 active:opacity-80"
            >
              <Icon name="star" size={13} color={C.brand900} />
              <Text className="text-[13px] font-bold text-brand-900">Today</Text>
            </Pressable>
            <View className="flex-1" />
            <Pressable
              onPress={onCancel}
              accessibilityRole="button"
              className="px-4 py-2 rounded-full active:opacity-70"
            >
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
