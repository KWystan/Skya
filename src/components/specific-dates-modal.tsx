/**
 * Multi-select date grid for the "Selected dates" repeat rule. Same month-grid
 * chrome as the single-date picker, but every day tap toggles it in the set and
 * Done commits the sorted `YYYY-MM-DD` keys.
 */
import { Modal, Pressable, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useEffect, useMemo, useState } from 'react';
import { DOW, MONTHS, daysInMonth, keyOf, makeKey, parseKey } from '@/utils/date';
import { useAppState } from '@/hooks/use-app-state';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';
import { Icon } from './icon';

export function SpecificDatesModal({
  visible,
  initial,
  onCancel,
  onDone,
}: {
  visible: boolean;
  /** `YYYY-MM-DD` keys already selected. */
  initial: string[];
  onCancel(): void;
  onDone(dates: string[]): void;
}) {
  const { theme } = useAppState();
  const [viewY, setViewY] = useState(() => new Date().getFullYear());
  const [viewM, setViewM] = useState(() => new Date().getMonth());
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // Reset each time it opens, anchored to today (or the earliest picked date).
  useEffect(() => {
    if (!visible) return;
    setSelected(new Set(initial));
    const anchor = initial.length > 0 ? parseKey(initial.slice().sort()[0]) : new Date();
    setViewY(anchor.getFullYear());
    setViewM(anchor.getMonth());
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

  const toggle = (k: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  };

  const done = () => {
    if (selected.size === 0) return;
    onDone([...selected].sort());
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
          <Header className="text-[17px] font-extrabold text-slate-800 text-center mb-2">Select dates</Header>

          {/* Month header */}
          <View className="flex-row items-center justify-between">
            <Pressable
              onPress={() => go(-1)}
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              className="w-9 h-9 rounded-full items-center justify-center active:scale-90"
              style={{ backgroundColor: theme.surface }}
            >
              <Icon name="chevron-left" size={16} color={theme.textAccent} />
            </Pressable>
            <Header className="text-[15px] font-extrabold text-slate-800">
              {MONTHS[viewM]} {viewY}
            </Header>
            <Pressable
              onPress={() => go(1)}
              accessibilityRole="button"
              accessibilityLabel="Next month"
              className="w-9 h-9 rounded-full items-center justify-center active:scale-90"
              style={{ backgroundColor: theme.surface }}
            >
              <Icon name="chevron-right" size={16} color={theme.textAccent} />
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

          {/* Day grid — each tap toggles a date in the set */}
          <View className="flex-row flex-wrap mt-1">
            {cells.map((k, i) =>
              k === null ? (
                <View key={`blank-${i}`} className="w-[14.28%] aspect-square" />
              ) : (
                <View key={k} className="w-[14.28%] aspect-square px-0.5 py-0.5">
                  <Pressable
                    onPress={() => toggle(k)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: selected.has(k) }}
                    accessibilityLabel={k}
                    className="flex-1 rounded-xl items-center justify-center"
                    style={{
                      backgroundColor: selected.has(k)
                        ? theme.primary
                        : k === todayK
                          ? theme.surface
                          : undefined,
                    }}
                  >
                    <Header
                      style={
                        selected.has(k)
                          ? { color: theme.onPrimary }
                          : k === todayK
                            ? { color: theme.textAccent }
                            : undefined
                      }
                      className={`text-[13px] font-bold ${selected.has(k) || k === todayK ? '' : 'text-slate-600'}`}
                    >
                      {Number(k.slice(-2))}
                    </Header>
                  </Pressable>
                </View>
              ),
            )}
          </View>

          <Text
            className={`text-[11px] font-bold text-center mt-3 ${selected.size === 0 ? 'text-amber-500' : ''}`}
            style={selected.size === 0 ? undefined : { color: theme.textSoft }}
          >
            {selected.size === 0 ? 'Pick at least one date' : `${selected.size} selected`}
          </Text>

          {/* Actions */}
          <View className="flex-row items-center mt-2">
            {selected.size > 0 && (
              <Pressable
                onPress={() => setSelected(new Set())}
                accessibilityRole="button"
                className="px-3 py-2 rounded-full active:opacity-70"
              >
                <Text className="text-[13px] font-bold text-rose-500">Clear</Text>
              </Pressable>
            )}
            <View className="flex-1" />
            <Pressable
              onPress={onCancel}
              accessibilityRole="button"
              className="px-4 py-2 rounded-full active:opacity-70"
            >
              <Text className="text-[13px] font-bold text-slate-400">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={done}
              accessibilityRole="button"
              className={`px-5 py-2 rounded-full shadow-sm active:opacity-80 ${
                selected.size === 0 ? 'opacity-40' : ''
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
