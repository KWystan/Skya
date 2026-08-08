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
import { hexA } from '@/utils/theme';
import { Gradient } from '@/components/gradient';
import { Icon } from '@/components/icon';

export function MonthSelector() {
  const { viewY, viewM, changeMonth, jumpToday, setViewMonth, profile, theme } = useAppState();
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
              className="flex-row items-center gap-1.5 bg-white border px-3 py-2 rounded-full active:scale-95 shadow-sm"
              style={{ borderColor: theme.border }}
            >
              <View className={`w-2 h-2 rounded-full ${status.dot}`} />
              <Text className="text-xs font-extrabold text-slate-600">{status.label}</Text>
            </Pressable>
          )}
          <Pressable
            onPress={jumpToday}
            accessibilityRole="button"
            className="px-3.5 py-2 rounded-full active:scale-95 shadow-sm"
            style={{ backgroundColor: theme.surface }}
          >
            <Text className="text-xs font-extrabold" style={{ color: theme.textAccent }}>Today</Text>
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
          <View
            className="absolute left-0 top-10 w-[264px] rounded-3xl shadow-xl border p-4 z-40"
            style={{ backgroundColor: theme.card, borderColor: theme.border }}
          >
            <View className="flex-row items-center justify-between mb-3">
              <Pressable
                onPress={() => setPopYear((y) => y - 1)}
                accessibilityRole="button"
                accessibilityLabel="Previous year"
                className="w-8 h-8 rounded-full items-center justify-center active:scale-90"
                style={{ backgroundColor: theme.surface }}
              >
                <Text className="font-bold text-base" style={{ color: theme.textAccent }}>‹</Text>
              </Pressable>
              <Text className="text-[15px] font-extrabold text-slate-800">{popYear}</Text>
              <Pressable
                onPress={() => setPopYear((y) => y + 1)}
                accessibilityRole="button"
                accessibilityLabel="Next year"
                className="w-8 h-8 rounded-full items-center justify-center active:scale-90"
                style={{ backgroundColor: theme.surface }}
              >
                <Text className="font-bold text-base" style={{ color: theme.textAccent }}>›</Text>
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
                        <Gradient colors={theme.primaryGradient} className="py-2 items-center">
                          <Text className="text-xs font-extrabold" style={{ color: theme.gradientText }}>
                            {m}
                          </Text>
                        </Gradient>
                      ) : (
                        <View
                          className="py-2 items-center rounded-xl"
                          style={{ backgroundColor: hexA(theme.surface, 0.7) }}
                        >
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
              className="mt-3 w-full py-2 rounded-xl items-center active:scale-95"
              style={{ backgroundColor: theme.surface }}
            >
              <Text className="text-xs font-extrabold" style={{ color: theme.textAccent }}>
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
  const { theme } = useAppState();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="w-8 h-8 rounded-full bg-white border items-center justify-center shadow-sm active:scale-90"
      style={{ borderColor: theme.border }}
    >
      <Text className="text-slate-500 font-bold text-base leading-none">{glyph}</Text>
    </Pressable>
  );
}
