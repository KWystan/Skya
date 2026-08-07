/**
 * Month / year selector row: month label that opens the picker popover, prev /
 * next month arrows, the profile status badge (when one is set) and a Today
 * chip. The popover reuses the "giant absolute backdrop" pattern so a tap
 * anywhere outside closes it.
 */
import { Pressable, Text, View } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useAppState } from '@/hooks/use-app-state';
import { MONTHS } from '@/utils/date';
import { STATUS_OPTIONS } from '@/utils/settings';
import { C } from '@/utils/colors';
import { Gradient } from '@/components/gradient';
import { Icon } from '@/components/icon';

export function MonthSelector() {
  const { viewY, viewM, changeMonth, jumpToday, setViewMonth, profile } = useAppState();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [popYear, setPopYear] = useState(viewY);
  const today = new Date();
  /** The chosen status badge, or null when unset — an empty status hides the pill. */
  const status = profile.status ? STATUS_OPTIONS.find((s) => s.id === profile.status) : null;

  const togglePop = () => {
    if (!open) setPopYear(viewY);
    setOpen((v) => !v);
  };

  return (
    <View className="relative z-30">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={togglePop}
            accessibilityRole="button"
            accessibilityLabel="Pick month"
            className="flex-row items-center gap-1.5 active:scale-95"
          >
            <Text className="text-[19px] font-extrabold text-slate-800">
              {MONTHS[viewM]}, {viewY}
            </Text>
            <Icon name="chevron-down" size={14} color={C.brand500} strokeWidth={3} />
          </Pressable>
          <NavArrow onPress={() => changeMonth(-1)} label="Previous month" glyph="‹" />
          <NavArrow onPress={() => changeMonth(1)} label="Next month" glyph="›" />
        </View>

        <View className="flex-row items-center gap-2">
          {status && (
            <Pressable
              onPress={() => router.push('/profile')}
              accessibilityRole="button"
              accessibilityLabel="Set status"
              className="flex-row items-center gap-1.5 bg-white border border-brand-200 px-3 py-2 rounded-full active:scale-95 shadow-sm"
            >
              <View className={`w-2 h-2 rounded-full ${status.dot}`} />
              <Text className="text-xs font-extrabold text-slate-600">{status.label}</Text>
            </Pressable>
          )}
          <Pressable
            onPress={jumpToday}
            accessibilityRole="button"
            className="text-xs font-extrabold text-brand-900 bg-brand-50 px-3.5 py-2 rounded-full active:scale-95 shadow-sm"
          >
            <Text className="text-xs font-extrabold text-brand-900">Today</Text>
          </Pressable>
        </View>
      </View>

      {open && (
        <>
          {/* Giant invisible backdrop: intercepts any tap outside the popover. */}
          <Pressable
            onPress={() => setOpen(false)}
            className="absolute -top-64 -left-64 w-[9999px] h-[9999px]"
          />
          <View className="absolute left-0 top-10 w-[264px] bg-white rounded-3xl shadow-xl border border-brand-200 p-4 z-40">
            <View className="flex-row items-center justify-between mb-3">
              <Pressable
                onPress={() => setPopYear((y) => y - 1)}
                accessibilityRole="button"
                accessibilityLabel="Previous year"
                className="w-8 h-8 rounded-full bg-brand-50 items-center justify-center active:scale-90"
              >
                <Text className="text-brand-900 font-bold text-base">‹</Text>
              </Pressable>
              <Text className="text-[15px] font-extrabold text-slate-800">{popYear}</Text>
              <Pressable
                onPress={() => setPopYear((y) => y + 1)}
                accessibilityRole="button"
                accessibilityLabel="Next year"
                className="w-8 h-8 rounded-full bg-brand-50 items-center justify-center active:scale-90"
              >
                <Text className="text-brand-900 font-bold text-base">›</Text>
              </Pressable>
            </View>

            <View className="flex-row flex-wrap">
              {MONTHS.map((m, i) => {
                const cur = popYear === viewY && i === viewM;
                return (
                  <View key={m} className="w-1/4 p-[3px]">
                    <Pressable
                      onPress={() => {
                        setViewMonth(popYear, i);
                        setOpen(false);
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: cur }}
                      className="rounded-xl overflow-hidden"
                    >
                      {cur ? (
                        <Gradient colors={[C.brand500, C.brand900]} className="py-2 items-center">
                          <Text className="text-white text-xs font-extrabold">{m}</Text>
                        </Gradient>
                      ) : (
                        <View className="py-2 items-center rounded-xl bg-brand-50/70">
                          <Text className="text-slate-600 text-xs font-extrabold">{m}</Text>
                        </View>
                      )}
                    </Pressable>
                  </View>
                );
              })}
            </View>

            <Pressable
              onPress={() => {
                jumpToday();
                setOpen(false);
              }}
              accessibilityRole="button"
              className="mt-3 w-full py-2 rounded-xl bg-brand-50 items-center active:scale-95"
            >
              <Text className="text-brand-900 text-xs font-extrabold">
                Jump to today · {MONTHS[today.getMonth()]} {today.getFullYear()}
              </Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

function NavArrow({ onPress, label, glyph }: { onPress(): void; label: string; glyph: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="w-8 h-8 rounded-full bg-white border border-brand-200 items-center justify-center shadow-sm active:scale-90"
    >
      <Text className="text-slate-500 font-bold text-base leading-none">{glyph}</Text>
    </Pressable>
  );
}
