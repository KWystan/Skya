# Start Your Day Planner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the generic add-task `+` action with a full-screen two-step "Start Your Day" planner that names the day, builds a time-blocked schedule, and saves it as a named day plan + discrete single-day tasks.

**Architecture:** New `/start-day` route (Expo Router) whose screen is a pure view over the **existing** planner state in `use-app-state.tsx` (`planner`, `openPlanner`, `plannerSetName`, `plannerGoPlan`, `plannerGoName`, `plannerBeginBlock`, `plannerCancelBlock`, `plannerSetDraft`, `plannerSaveBlock`, `plannerRemoveBlock`, `plannerMoveBlock`, `plannerSave`, `closePlanner`, `dayNameFor`, `categories`, `catStyle`). No new state, no new dependencies. The bottom-nav `+` button calls `openPlanner(selectedK)` + `router.push('/start-day')`; the nav hides itself on that route. Saving expands blocks into `planOf`-tagged tasks that render via existing calendar/agenda/task-list logic.

**Tech Stack:** Expo SDK 54, Expo Router, React Native 0.81, NativeWind (Tailwind `className`), existing components `Gradient`, `Icon`, `TimePickerModal`, existing utils `timeLabel12`, `fmtDuration`, `DURATION_OPTIONS`, `parseKey`, `longWeekday`, `MONTHS`, `C` colors.

**Note on testing:** This repo has **no test runner** (per CLAUDE.md: "There are no lint or test scripts configured"). The CI gate is `npx tsc --noEmit` (strict) + `npx expo export`. Each task verifies with typecheck + a manual Expo Go check; TDD test-files are not part of this codebase's convention.

---

### Task 1: Route shell + Name step

**Files:**
- Create: `src/app/start-day.tsx`
- Create: `src/screens/start-day/index.tsx`

- [ ] **Step 1: Create the route shell** `src/app/start-day.tsx` (same thin-shell pattern as `src/app/index.tsx`):

```tsx
import { StartDayScreen } from '@/screens/start-day';

export default function StartDayRoute() {
  return <StartDayScreen />;
}
```

- [ ] **Step 2: Create the screen** `src/screens/start-day/index.tsx` with the **Name step** complete and a placeholder for the Plan step:

```tsx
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
```

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS (no errors). The route file compiles — the screen is only reachable once Task 2 wires the button.

- [ ] **Step 4: Commit**

```bash
git add src/app/start-day.tsx src/screens/start-day/index.tsx
git commit -m "feat: add Start Your Day route shell with name step"
```

---

### Task 2: Wire the `+` button + hide the nav on `/start-day`

**Files:**
- Modify: `src/components/bottom-nav.tsx`

- [ ] **Step 1: Make the changes** in `src/components/bottom-nav.tsx`:

In `BottomNavContent` (which already has `pathname` and `router`):
1. Change the destructure to add `selectedK` and `openPlanner`:
   `const { showToast, openSheet, selectedK, openPlanner } = useAppState();`
2. Add this guard as the **first line** of `BottomNavContent` so the whole nav (including the `+`) disappears on the planner route:
   `if (pathname === '/start-day') return null;`
3. Replace the `+` button's `onPress={openSheet}` with a two-step open:

```tsx
<Pressable
  onPress={() => {
    openPlanner(selectedK);
    router.push('/start-day');
  }}
  accessibilityRole="button"
  accessibilityLabel="Start your day"
  className="w-[58px] h-[58px] -mt-8 rounded-full active:scale-90"
  style={{
    shadowColor: C.brand500,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  }}
>
```

(Keep the `Gradient` inner icon exactly as it is.)

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS. (`openPlanner(selectedK)` — note `openPlanner` takes a `k: string` and `selectedK` is `string`; use the arrow-wrapper shown above so it doesn't fire on render.)

- [ ] **Step 3: Manual check in Expo Go**

Run: `npx expo start` → tap `+`.
Expected: bottom nav (incl. the `+` itself) disappears; the full-screen "Start Your Day" name step appears; tapping X returns to Home and the nav is back.

- [ ] **Step 4: Commit**

```bash
git add src/components/bottom-nav.tsx
git commit -m "feat: open Start Your Day planner from + and hide nav on planner route"
```

---

### Task 3: Plan step — timeline, block form, footer

**Files:**
- Modify: `src/screens/start-day/index.tsx` (replace the placeholder branch with the full implementation)

- [ ] **Step 1: Replace the file** with the complete planner. The `StartDayScreen` body changes so both steps render; new `PlanStep`, `BlockCard`, `IconBtn`, `BlockForm` components are added below `NameStep`. New imports: `ScrollView`, `timeLabel12`, `DURATION_OPTIONS`, `fmtDuration`, `type DayTimeBlock`, `useSafeAreaInsets`, `IconName`, `TimePickerModal`.

Full file:

```tsx
/**
 * "Start Your Day" planner. Two-step full-screen flow over the existing
 * planner state (AppState): name the day, then build a time-blocked schedule
 * that saves as a named day plan + discrete single-day tasks.
 */
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '@/hooks/use-app-state';
import { longWeekday, MONTHS, parseKey, timeLabel12 } from '@/utils/date';
import { DURATION_OPTIONS, fmtDuration, type DayTimeBlock } from '@/utils/events';
import { C } from '@/utils/colors';
import { Gradient } from '@/components/gradient';
import { Icon, type IconName } from '@/components/icon';
import { TimePickerModal } from '@/components/time-picker-modal';

const MIN_CUSTOM_MIN = 15;
const MAX_CUSTOM_MIN = 720;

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
      {planner.step === 'name' ? <NameStep /> : <PlanStep />}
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

function PlanStep() {
  const { planner, plannerGoName, plannerBeginBlock, plannerSave, openSheet } = useAppState();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  if (!planner) return null;
  const date = parseKey(planner.k);
  const totalMin = planner.blocks.reduce((s, b) => s + b.durationMin, 0);

  const handleSave = () => {
    if (plannerSave()) router.back();
  };

  return (
    <View className="flex-1">
      {/* Header: back → name step, day name, date, running total */}
      <View className="flex-row items-center gap-3 px-4 pt-3 pb-2">
        <Pressable
          onPress={plannerGoName}
          className="w-9 h-9 items-center justify-center active:opacity-70"
          accessibilityRole="button"
          accessibilityLabel="Back to name"
        >
          <Icon name="chevron-left" size={24} color={C.slate700} strokeWidth={2.6} />
        </Pressable>
        <View className="flex-1 min-w-0">
          <Text className="text-[18px] font-extrabold text-slate-800" numberOfLines={1}>
            {planner.name}
          </Text>
          <Text className="text-xs font-semibold text-slate-400">
            {longWeekday(date)}, {MONTHS[date.getMonth()]} {date.getDate()}
          </Text>
        </View>
        <View className="bg-brand-50 rounded-full px-3 py-1.5">
          <Text className="text-xs font-extrabold text-brand-900">Planned · {fmtDuration(totalMin)}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerClassName="px-4 pb-6"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {planner.blocks.length === 0 && !planner.blockFormOpen && (
          <Text className="text-sm font-semibold text-slate-400 text-center py-8">
            No time blocks yet — add your first one below
          </Text>
        )}

        <View className="gap-3">
          {planner.blocks.map((b, i) => (
            <BlockCard key={b.id} block={b} index={i} count={planner.blocks.length} />
          ))}

          {planner.blockFormOpen && <BlockForm />}

          {!planner.blockFormOpen && (
            <Pressable
              onPress={() => plannerBeginBlock()}
              className="border-2 border-dashed border-brand-200 rounded-2xl py-3.5 items-center active:opacity-70"
              accessibilityRole="button"
              accessibilityLabel="Add time block"
            >
              <Text className="text-[13px] font-extrabold text-brand-500">＋ Add time block</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      {/* Footer */}
      <View className="px-4 pt-2 gap-2" style={{ paddingBottom: insets.bottom + 8 }}>
        <Pressable
          onPress={openSheet}
          className="items-center py-2 active:opacity-70"
          accessibilityRole="button"
          accessibilityLabel="Add single task"
        >
          <Text className="text-[13px] font-bold text-brand-500">＋ Add single task</Text>
        </Pressable>
        <Pressable
          onPress={handleSave}
          className="rounded-2xl overflow-hidden active:scale-[.98]"
          accessibilityRole="button"
          accessibilityLabel="Save day"
        >
          <Gradient colors={[C.brand500, C.brand900]} className="py-3.5 items-center">
            <Text className="text-[15px] font-extrabold text-white">Save day</Text>
          </Gradient>
        </Pressable>
      </View>
    </View>
  );
}

function BlockCard({ block, index, count }: { block: DayTimeBlock; index: number; count: number }) {
  const { plannerMoveBlock, plannerRemoveBlock, plannerBeginBlock, catStyle } = useAppState();
  const c = catStyle(block.cat);
  return (
    <View className="bg-white rounded-2xl border border-brand-200/60 shadow-sm px-3 py-3">
      <View className="flex-row items-center gap-3">
        {/* time + duration */}
        <View className="items-center justify-center w-14 gap-0.5">
          <Text className="text-[13px] font-extrabold text-slate-800">{timeLabel12(block.start)}</Text>
          <View className="bg-brand-50 rounded-full px-2 py-0.5">
            <Text className="text-[10px] font-extrabold text-brand-900">{fmtDuration(block.durationMin)}</Text>
          </View>
        </View>

        {/* title + category + notes */}
        <View className="flex-1 min-w-0 gap-0.5">
          <View className="flex-row items-center gap-1.5">
            <View className={`w-2 h-2 rounded-full ${c.dot}`} />
            <Text className="flex-1 min-w-0 text-[13px] font-extrabold text-slate-800" numberOfLines={1}>
              {block.title}
            </Text>
          </View>
          <Text className="text-[10px] font-bold text-slate-400">{c.label}</Text>
          {block.notes.length > 0 && (
            <Text className="text-[11px] font-medium text-slate-400 mt-0.5" numberOfLines={2}>
              {block.notes}
            </Text>
          )}
        </View>

        {/* reorder */}
        <View className="items-center gap-1">
          <IconBtn
            name="chevron-up"
            label="Move up"
            onPress={() => plannerMoveBlock(block.id, -1)}
            disabled={index === 0}
          />
          <IconBtn
            name="chevron-down"
            label="Move down"
            onPress={() => plannerMoveBlock(block.id, 1)}
            disabled={index === count - 1}
          />
        </View>

        {/* edit / delete */}
        <View className="items-center gap-1">
          <IconBtn name="edit" label="Edit block" onPress={() => plannerBeginBlock(block)} />
          <IconBtn name="trash" label="Delete block" onPress={() => plannerRemoveBlock(block.id)} />
        </View>
      </View>
    </View>
  );
}

function IconBtn({
  name,
  label,
  onPress,
  disabled,
}: {
  name: IconName;
  label: string;
  onPress(): void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={`w-7 h-7 items-center justify-center rounded-full active:bg-brand-50 ${disabled ? 'opacity-30' : ''}`}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Icon name={name} size={15} color={C.slate400} strokeWidth={2.4} />
    </Pressable>
  );
}

function BlockForm() {
  const { planner, plannerSetDraft, plannerSaveBlock, plannerCancelBlock, categories, catStyle } = useAppState();
  const [showTime, setShowTime] = useState(false);
  if (!planner) return null;
  const d = planner.draft;
  const isEditing = d.editingId !== null;

  return (
    <View className="bg-brand-50/60 rounded-2xl border border-brand-200/60 p-3.5 gap-3">
      {/* Start time */}
      <Pressable
        onPress={() => setShowTime(true)}
        className="flex-row items-center justify-between bg-white border border-brand-200 rounded-2xl px-4 py-3 active:opacity-80"
        accessibilityRole="button"
        accessibilityLabel="Start time"
      >
        <View className="flex-row items-center gap-2">
          <View className="w-8 h-8 rounded-lg bg-brand-50 items-center justify-center">
            <Icon name="clock" size={16} color={C.brand500} strokeWidth={2.4} />
          </View>
          <View>
            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Starts</Text>
            <Text className="text-[13px] font-extrabold text-slate-800">{timeLabel12(d.start)}</Text>
          </View>
        </View>
        <Icon name="chevron-down" size={16} color={C.slate400} strokeWidth={2.6} />
      </Pressable>

      {/* Duration */}
      <View>
        <Text className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">Duration</Text>
        <View className="flex-row flex-wrap gap-1.5">
          {DURATION_OPTIONS.map((o) => {
            const on = !d.customDuration && d.durationMin === o.minutes;
            return (
              <Pressable
                key={o.minutes}
                onPress={() => plannerSetDraft({ durationMin: o.minutes, customDuration: false })}
                accessibilityRole="button"
                accessibilityLabel={o.label}
                className={`px-3 py-1.5 rounded-full ${on ? 'bg-brand-500' : 'bg-white border border-brand-200'}`}
              >
                <Text className={`text-[12px] font-extrabold ${on ? 'text-white' : 'text-slate-600'}`}>
                  {o.label}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => plannerSetDraft({ customDuration: true })}
            accessibilityRole="button"
            accessibilityLabel="Custom duration"
            className={`px-3 py-1.5 rounded-full ${d.customDuration ? 'bg-brand-500' : 'bg-white border border-brand-200'}`}
          >
            <Text className={`text-[12px] font-extrabold ${d.customDuration ? 'text-white' : 'text-slate-600'}`}>
              Custom
            </Text>
          </Pressable>
        </View>

        {d.customDuration && (
          <View className="flex-row items-center justify-between mt-2 bg-white border border-brand-200 rounded-2xl px-3 py-2">
            <Pressable
              onPress={() => plannerSetDraft({ durationMin: Math.max(MIN_CUSTOM_MIN, d.durationMin - 15) })}
              className="w-9 h-9 items-center justify-center active:opacity-70"
              accessibilityRole="button"
              accessibilityLabel="Decrease duration"
            >
              <Icon name="minus" size={16} color={C.brand500} strokeWidth={3} />
            </Pressable>
            <Text className="text-[15px] font-extrabold text-slate-800">{fmtDuration(d.durationMin)}</Text>
            <Pressable
              onPress={() => plannerSetDraft({ durationMin: Math.min(MAX_CUSTOM_MIN, d.durationMin + 15) })}
              className="w-9 h-9 items-center justify-center active:opacity-70"
              accessibilityRole="button"
              accessibilityLabel="Increase duration"
            >
              <Icon name="plus" size={16} color={C.brand500} strokeWidth={3} />
            </Pressable>
          </View>
        )}
      </View>

      {/* Activity title */}
      <TextInput
        value={d.title}
        onChangeText={(t) => plannerSetDraft({ title: t })}
        placeholder="What are you doing?"
        placeholderTextColor={C.slate400}
        maxLength={120}
        className="bg-white border border-brand-200 rounded-2xl px-4 py-3 text-[14px] font-bold text-slate-800"
      />

      {/* Category chips (base + custom, same data as task-sheet) */}
      <View>
        <Text className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">Category</Text>
        <View className="flex-row flex-wrap gap-1.5">
          {categories.map((c) => {
            const on = c.id === d.cat;
            const style = catStyle(c.id);
            return (
              <Pressable
                key={c.id}
                onPress={() => plannerSetDraft({ cat: c.id })}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-full ${
                  on ? `border-2 ${style.ring}` : 'bg-white border border-brand-200'
                }`}
              >
                <View className={`w-2 h-2 rounded-full ${style.dot}`} />
                <Text className={`text-[12px] font-bold ${on ? 'text-slate-800' : 'text-slate-600'}`}>
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Optional notes (expandable) */}
      <Pressable
        onPress={() => plannerSetDraft({ notesOpen: !d.notesOpen })}
        className="flex-row items-center justify-between py-0.5"
        accessibilityRole="button"
        accessibilityLabel="Notes"
      >
        <View className="flex-row items-center gap-2">
          <Icon name="edit" size={14} color={C.slate400} strokeWidth={2.4} />
          <Text className="text-[13px] font-bold text-slate-600">Notes</Text>
        </View>
        <Icon name={d.notesOpen ? 'chevron-up' : 'chevron-down'} size={15} color={C.slate400} strokeWidth={2.6} />
      </Pressable>
      {d.notesOpen && (
        <TextInput
          value={d.notes}
          onChangeText={(n) => plannerSetDraft({ notes: n })}
          placeholder="Optional details…"
          placeholderTextColor={C.slate400}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          className="bg-white border border-brand-200 rounded-2xl px-4 py-3 text-[13px] font-medium text-slate-700 min-h-[72px]"
        />
      )}

      {/* Actions */}
      <View className="flex-row gap-2">
        <Pressable
          onPress={plannerCancelBlock}
          className="flex-1 items-center py-2.5 rounded-2xl active:opacity-70"
          accessibilityRole="button"
          accessibilityLabel="Cancel"
        >
          <Text className="text-[13px] font-extrabold text-slate-500">Cancel</Text>
        </Pressable>
        <Pressable
          onPress={plannerSaveBlock}
          className="flex-1 rounded-2xl overflow-hidden active:scale-[.98]"
          accessibilityRole="button"
          accessibilityLabel={isEditing ? 'Save changes' : 'Add block'}
        >
          <Gradient colors={[C.brand500, C.brand900]} className="py-2.5 items-center">
            <Text className="text-[13px] font-extrabold text-white">{isEditing ? 'Save changes' : 'Add block'}</Text>
          </Gradient>
        </Pressable>
      </View>

      <TimePickerModal
        visible={showTime}
        initial={d.start}
        onCancel={() => setShowTime(false)}
        onConfirm={(t) => {
          plannerSetDraft({ start: t });
          setShowTime(false);
        }}
      />
    </View>
  );
}
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS. Watch for: `IconName` import (`type IconName` — the icon `'edit'`, `'trash'`, `'clock'`, `'chevron-*'`, `'minus'`, `'plus'`, `'close'`, `'sun'` all exist in `icon.tsx`); `DURATION_OPTIONS` / `fmtDuration` / `DayTimeBlock` from `events.ts`; `timeLabel12` from `date.ts`.

- [ ] **Step 3: Manual check in Expo Go**

Run: `npx expo start` → `+` → name the day → Start planning. Expected:
- Header shows day name + date + running total pill ("Planned · 0m").
- "＋ Add time block" opens the inline form; add a block with a time, duration, title, category, notes → appears as a card sorted by time; total updates.
- Custom duration stepper works (15–720 min).
- Up/down reorders; trash deletes; pencil re-opens the form pre-filled.
- "＋ Add single task" opens the original TaskSheet over the planner.
- "Save day" → back to Home; agenda/calendar/task-list show the block tasks.

- [ ] **Step 4: Commit**

```bash
git add src/screens/start-day/index.tsx
git commit -m "feat: build Start Your Day planning step (timeline, block form, save)"
```

---

### Task 4: Day-name label in the agenda header

**Files:**
- Modify: `src/screens/home/agenda.tsx`

- [ ] **Step 1: Make the changes** in `src/screens/home/agenda.tsx`:

1. Add `dayNameFor` to the `useAppState()` destructure (line 17):
   `const { selected, selectedK, covering, notes, toggleNoteDone, showToast, catStyle, dayNameFor } = useAppState();`
2. Above the `return`, add:
   `const dayName = dayNameFor(selectedK);`
3. Replace the header `View` (currently `className="flex-row items-center justify-between mb-3"` with the single `Text`) with a column that shows the day name when the date has a plan:

```tsx
<View className="mb-3">
  <Text className="text-[15px] font-extrabold text-slate-800">
    {longWeekday(selected)}, {MONTHS[selected.getMonth()]} {selected.getDate()}
  </Text>
  {dayName && (
    <View className="flex-row items-center gap-1 mt-0.5">
      <Icon name="sun" size={12} color={C.brand500} strokeWidth={2.6} />
      <Text className="text-[11px] font-bold text-brand-500">{dayName}</Text>
    </View>
  )}
</View>
```

(`Icon`, `C`, `longWeekday`, `MONTHS` are already imported in this file.)

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Manual check in Expo Go**

Expected: after saving a plan for a date, that date's agenda card shows a small `☀ Day Name` label under the weekday/date header. Dates without a plan are unchanged.

- [ ] **Step 4: Commit**

```bash
git add src/screens/home/agenda.tsx
git commit -m "feat: show saved day name in agenda header"
```

---

### Task 5: Final verification

- [ ] **Step 1: Typecheck + bundle**

Run: `npx tsc --noEmit` → expected PASS.
Run: `npx expo export --platform android` → expected: bundle succeeds (Metro + Babel + NativeWind compile).

- [ ] **Step 2: Full manual pass in Expo Go**

From a clean reload:
1. `+` → full-screen planner, nav hidden, name step shows the selected date.
2. Empty name → "Start planning" disabled; typing enables it.
3. Name a day → plan 2–3 blocks (vary start times so they reorder); verify running total.
4. Reopen `+` for the same date → existing plan is pre-seeded (name + blocks).
5. Save → Home: agenda shows the day-name label; calendar grid + task list show the block tasks; "＋ Add single task" quick-add still works (old sheet).
6. Edit the plan: change a start time, save again → tasks for that date update in place (done state preserved).

- [ ] **Step 3: Commit any stragglers** (should be none if earlier tasks committed cleanly).
