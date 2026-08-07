/**
 * "Start Your Day" planner. Two-step full-screen flow over the existing
 * planner state (AppState): name the day, then build a time-blocked schedule
 * that saves as a named day plan + discrete single-day tasks.
 */
import { Pressable, Text, TextInput, View } from 'react-native';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { useAppState } from '@/hooks/use-app-state';
import { longWeekday, MONTHS, parseKey } from '@/utils/date';
import { C } from '@/utils/colors';
import { Gradient } from '@/components/gradient';
import { Icon } from '@/components/icon';

export function StartDayScreen() {
  const { planner } = useAppState();
  const router = useRouter();
  const [hadPlanner, setHadPlanner] = useState(false);

  useEffect(() => {
    if (planner) setHadPlanner(true);
  }, [planner]);
  // Landing on this route without the + button (planner state) → back home.
  useEffect(() => {
    if (!planner && !hadPlanner) router.replace('/');
  }, [planner, hadPlanner, router]);

  if (!planner) return null;

  return (
    <View className="flex-1">
      {planner.step === 'name' ? (
        <NameStep />
      ) : (
        <Text className="text-center mt-20 text-slate-400">Planning…</Text>
      )}
    </View>
  );
}

function NameStep() {
  const { planner, plannerSetName, plannerGoPlan, closePlanner } = useAppState();
  const router = useRouter();
  if (!planner) return null;
  const date = parseKey(planner.k);
  const ready = planner.name.trim().length > 0;
  const close = () => {
    closePlanner();
    router.back();
  };

  return (
    <View className="flex-1 px-6 pt-10 justify-center">
      <Pressable
        onPress={close}
        className="absolute top-4 left-4 w-10 h-10 items-center justify-center active:opacity-70"
        accessibilityRole="button"
        accessibilityLabel="Close planner"
      >
        <Icon name="close" size={22} color={C.slate400} strokeWidth={2.4} />
      </Pressable>

      <View className="items-center">
        <Icon name="sun" size={44} color={C.brand500} strokeWidth={1.8} />
        <Text className="text-[26px] font-extrabold text-slate-800 mt-4">Start Your Day</Text>
        <Text className="text-sm font-semibold text-slate-400 mt-1">
          {longWeekday(date)}, {MONTHS[date.getMonth()]} {date.getDate()} — give today a name
        </Text>
      </View>

      <TextInput
        value={planner.name}
        onChangeText={plannerSetName}
        placeholder="Monday Focus"
        placeholderTextColor={C.slate400}
        maxLength={120}
        autoFocus
        className="mt-8 bg-white border border-brand-200 rounded-2xl px-4 py-3.5 text-[16px] font-bold text-slate-800"
      />

      <Pressable
        onPress={plannerGoPlan}
        disabled={!ready}
        accessibilityRole="button"
        accessibilityLabel="Start planning"
        className={`mt-6 rounded-2xl overflow-hidden active:scale-[.98] ${ready ? '' : 'opacity-40'}`}
      >
        <Gradient colors={[C.brand500, C.brand900]} className="py-3.5 items-center">
          <Text className="text-[15px] font-extrabold text-white">Start planning →</Text>
        </Gradient>
      </Pressable>
    </View>
  );
}
