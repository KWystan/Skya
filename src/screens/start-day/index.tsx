/**
 * "Start Your Day" planner. Two-step full-screen flow over the existing
 * planner state (AppState): name the day, then build a time-blocked schedule
 * that saves as a named day plan + discrete single-day tasks.
 */
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '@/hooks/use-app-state';
import { longWeekday, MONTHS, parseKey, timeLabel12 } from '@/utils/date';
import { DURATION_OPTIONS, fmtDuration, type DayTimeBlock } from '@/utils/events';
import { C } from '@/utils/colors';
import { Gradient } from '@/components/gradient';
import { Icon, type IconName } from '@/components/icon';
import { TimePickerModal } from '@/components/time-picker-modal';
import { CategoryPicker } from '@/components/category-picker';

const MIN_CUSTOM_MIN = 15;
const MAX_CUSTOM_MIN = 720;

export function StartDayScreen() {
  const { planner, closePlanner } = useAppState();
  const router = useRouter();
  const [hadPlanner, setHadPlanner] = useState(false);

  useEffect(() => {
    if (planner) setHadPlanner(true);
  }, [planner]);
  // Landing on this route without the + button (planner state) → back home.
  useEffect(() => {
    if (!planner && !hadPlanner) router.replace('/');
  }, [planner, hadPlanner, router]);
  // Leaving the route (close, save, or system/hardware back) clears the
  // in-flight planner so a later remount can't surface a phantom session.
  // closePlanner is idempotent — safe alongside the explicit calls below.
  useEffect(() => () => closePlanner(), [closePlanner]);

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
  const closingRef = useRef(false);
  if (!planner) return null;
  const date = parseKey(planner.k);
  const ready = planner.name.trim().length > 0;
  const close = () => {
    if (closingRef.current) return;
    closingRef.current = true;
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
        accessibilityLabel="Day name"
        className="mt-8 text-[16px] font-bold text-slate-800 px-1 py-3"
      />
      <View className="h-px bg-brand-200/30 mx-1" />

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
  const savingRef = useRef(false);
  if (!planner) return null;
  const date = parseKey(planner.k);
  const totalMin = planner.blocks.reduce((s, b) => s + b.durationMin, 0);

  const handleSave = () => {
    // One-shot guard: two rapid taps would otherwise run plannerSave() twice
    // against the same closure and call router.back() twice.
    if (savingRef.current) return;
    savingRef.current = true;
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
        <View className="items-center gap-1.5">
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
        <View className="items-center gap-1.5">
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
      className={`w-9 h-9 items-center justify-center rounded-full active:bg-brand-50 ${disabled ? 'opacity-30' : ''}`}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Icon name={name} size={15} color={C.slate400} strokeWidth={2.4} />
    </Pressable>
  );
}

function BlockForm() {
  const { planner, plannerSetDraft, plannerSaveBlock, plannerCancelBlock } = useAppState();
  const [showTime, setShowTime] = useState(false);
  if (!planner) return null;
  const d = planner.draft;
  const isEditing = d.editingId !== null;

  return (
    <View className="bg-brand-50/60 rounded-2xl p-3.5 gap-3">
      {/* Start time */}
      <Pressable
        onPress={() => setShowTime(true)}
        className="flex-row items-center justify-between px-1 py-1 active:opacity-80"
        accessibilityRole="button"
        accessibilityLabel="Start time"
      >
        <View className="flex-row items-center gap-2">
          <View className="w-8 h-8 rounded-lg bg-white items-center justify-center">
            <Icon name="clock" size={16} color={C.brand500} strokeWidth={2.4} />
          </View>
          <View>
            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Starts</Text>
            <Text className="text-[13px] font-extrabold text-slate-800">{timeLabel12(d.start)}</Text>
          </View>
        </View>
        <Icon name="chevron-down" size={16} color={C.slate400} strokeWidth={2.6} />
      </Pressable>

      {/* Activity title */}
      <TextInput
        value={d.title}
        onChangeText={(t) => plannerSetDraft({ title: t })}
        placeholder="What are you doing?"
        placeholderTextColor={C.slate400}
        maxLength={120}
        accessibilityLabel="Activity title"
        className="text-[14px] font-bold text-slate-800 px-1 py-3"
      />
      <View className="h-px bg-brand-200/30" />

      {/* Category + duration side by side */}
      <View className="flex-row items-center gap-2">
        <CategoryPicker compact value={d.cat} onChange={(id) => plannerSetDraft({ cat: id })} />
        <DurationDropdown
          durationMin={d.durationMin}
          custom={d.customDuration}
          onChange={(durationMin, customDuration) => plannerSetDraft({ durationMin, customDuration })}
        />
      </View>
      {d.customDuration && (
        <View className="flex-row items-center justify-between bg-white rounded-2xl px-3 py-2">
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

      {/* Optional notes (expandable) */}
      <Pressable
        onPress={() => plannerSetDraft({ notesOpen: !d.notesOpen })}
        className="flex-row items-center justify-between py-0.5"
        accessibilityRole="button"
        accessibilityLabel="Notes"
        accessibilityState={{ expanded: d.notesOpen }}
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
          maxLength={120}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          accessibilityLabel="Notes"
          className="text-[13px] font-medium text-slate-700 px-1 py-2 min-h-[72px]"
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

/**
 * Compact duration dropdown for the block form — a pill showing the current
 * length that expands into the preset options + "Custom" (the custom stepper
 * renders below the row once selected).
 */
function DurationDropdown({
  durationMin,
  custom,
  onChange,
}: {
  durationMin: number;
  custom: boolean;
  onChange(durationMin: number, custom: boolean): void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View className="relative">
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel="Duration"
        accessibilityState={{ expanded: open }}
        className="flex-row items-center gap-1.5 py-1.5 active:scale-95"
      >
        <Icon name="clock" size={15} color={C.brand500} strokeWidth={2.2} />
        <Text className="text-[13px] font-bold text-brand-900">{fmtDuration(durationMin)}</Text>
        <Icon name="chevron-down" size={14} color={C.brand500} strokeWidth={2.6} />
      </Pressable>

      {open && (
        <>
          <Pressable onPress={() => setOpen(false)} className="absolute -top-40 -left-40 w-[9999px] h-[9999px]" />
          <View className="absolute left-0 top-full mt-1.5 w-40 bg-white rounded-2xl shadow-xl border border-brand-200 p-1.5 z-40">
            {DURATION_OPTIONS.map((o) => {
              const on = !custom && durationMin === o.minutes;
              return (
                <Pressable
                  key={o.minutes}
                  onPress={() => {
                    onChange(o.minutes, false);
                    setOpen(false);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  className="flex-row items-center justify-between px-3 py-2 rounded-xl active:bg-brand-50"
                >
                  <Text className={`text-[13px] font-bold ${on ? 'text-brand-900' : 'text-slate-600'}`}>{o.label}</Text>
                  {on && <Icon name="check" size={14} color={C.brand500} strokeWidth={3} />}
                </Pressable>
              );
            })}
            <View className="h-px bg-brand-200/40 my-1" />
            <Pressable
              onPress={() => {
                onChange(durationMin, true);
                setOpen(false);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: custom }}
              className="flex-row items-center justify-between px-3 py-2 rounded-xl active:bg-brand-50"
            >
              <Text className={`text-[13px] font-bold ${custom ? 'text-brand-900' : 'text-slate-600'}`}>Custom</Text>
              {custom && <Icon name="check" size={14} color={C.brand500} strokeWidth={3} />}
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}
