/**
 * Calendar top row: view-aware label + prev/next navigation (month / year /
 * week depending on the active view), a category-filter dropdown (icon
 * button), and one combined Today + view control: the calendar icon opens a
 * menu holding "Jump to today" plus the Year / Month / Week view options.
 * Popovers reuse the "giant absolute backdrop" pattern so a tap anywhere
 * outside closes them.
 */
import { Pressable, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useMemo, useState } from 'react';
import { useAppState, type CalendarView } from '@/hooks/use-app-state';
import { addDays, mondayOf, MONTHS, parseKey } from '@/utils/date';
import { hexA } from '@/utils/theme';
import { C } from '@/utils/colors';
import { Gradient } from '@/components/gradient';
import { Icon } from '@/components/icon';

const VIEW_LABEL: Record<CalendarView, string> = { year: 'Year', month: 'Month', week: 'Week' };

const NAV_LABEL: Record<CalendarView, { prev: string; next: string }> = {
  year: { prev: 'Previous year', next: 'Next year' },
  month: { prev: 'Previous month', next: 'Next month' },
  week: { prev: 'Previous week', next: 'Next week' },
};

export function MonthSelector({
  filter,
  onFilterChange,
  view,
  onViewChange,
}: {
  /** 'all' or a category id — controls which calendar dots are highlighted. */
  filter: string;
  onFilterChange(id: string): void;
  /** Active calendar view mode. */
  view: CalendarView;
  onViewChange(v: CalendarView): void;
}) {
  const { viewY, viewM, selectedK, changeMonth, changeWeek, jumpToday, setViewMonth, theme, categories, catStyle } =
    useAppState();
  const [open, setOpen] = useState(false);
  const [popYear, setPopYear] = useState(viewY);
  const [filterOpen, setFilterOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const today = new Date();

  const togglePop = () => {
    if (!open) setPopYear(viewY);
    setOpen((v) => !v);
  };

  /** Header label per view: "Aug, 2026" · "2026" · "Aug 3 – 9, 2026". */
  const label = useMemo(() => {
    if (view === 'year') return String(viewY);
    if (view === 'month') return `${MONTHS[viewM]}, ${viewY}`;
    const mon = mondayOf(parseKey(selectedK));
    const sun = addDays(mon, 6);
    const sameMonth = mon.getMonth() === sun.getMonth();
    return `${MONTHS[mon.getMonth()]} ${mon.getDate()} – ${
      sameMonth ? '' : `${MONTHS[sun.getMonth()]} `
    }${sun.getDate()}, ${sun.getFullYear()}`;
  }, [view, viewY, viewM, selectedK]);

  /** Prev/next navigation depends on the active view. */
  const nav = (delta: number) => {
    if (view === 'year') {
      setViewMonth(viewY + delta, viewM);
    } else if (view === 'week') {
      changeWeek(delta);
    } else {
      changeMonth(delta);
    }
  };

  /** Filter options: 'all' + one entry per category (icon + label + dot). */
  const filterOpts = useMemo(
    () => [
      { id: 'all', label: 'All categories', icon: 'layers' as const, color: C.slate800 },
      ...categories.map((c) => ({
        id: c.id,
        label: c.label,
        icon: c.icon,
        color: catStyle(c.id).color,
      })),
    ],
    [categories, catStyle],
  );
  const active = filterOpts.find((o) => o.id === filter) ?? filterOpts[0];

  return (
    <View className="relative z-30 pt-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={togglePop}
            accessibilityRole="button"
            accessibilityLabel="Pick month"
            className="flex-row items-center gap-1.5 active:scale-95"
          >
            <Header className="text-[19px] font-extrabold text-slate-800">{label}</Header>
            <Icon name="chevron-down" size={14} color={C.slate800} strokeWidth={3} />
          </Pressable>

          <NavArrow onPress={() => nav(-1)} label={NAV_LABEL[view].prev} icon="chevron-left" />
          <NavArrow onPress={() => nav(1)} label={NAV_LABEL[view].next} icon="chevron-right" />
        </View>

        <View className="flex-row items-center gap-2">
          {/* Category-filter dropdown — icon-only trigger on the top row. */}
          <Pressable
            onPress={() => setFilterOpen((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel="Filter by category"
            className="w-9 h-9 rounded-full items-center justify-center active:scale-90"
            style={{ backgroundColor: hexA(theme.card, 0.85) }}
          >
            <Icon name={active.icon} size={16} color={C.slate800} strokeWidth={2.4} />
          </Pressable>

          {/* Today + view-mode dropdown — one trigger; the menu holds
              Jump to today plus Year / Month / Week. */}
          <Pressable
            onPress={() => setViewOpen((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel="Jump to today or switch calendar view"
            className="h-9 pl-2.5 pr-1.5 flex-row items-center gap-0.5 rounded-full active:scale-90"
            style={{ backgroundColor: hexA(theme.card, 0.85) }}
          >
            <Icon name="calendar" size={16} color={C.slate800} strokeWidth={2.4} />
            <Icon name="chevron-down" size={12} color={C.slate800} strokeWidth={3} />
          </Pressable>
        </View>
      </View>

      {viewOpen && (
        <>
          {/* Giant invisible backdrop: intercepts any tap outside the dropdown. */}
          <Pressable
            onPress={() => setViewOpen(false)}
            className="absolute -top-64 -left-64 w-[9999px] h-[9999px]"
          />
          <View
            className="absolute right-0 top-12 w-[180px] rounded-2xl shadow-xl border p-1.5 z-40"
            style={{ backgroundColor: theme.card, borderColor: theme.border }}
          >
            {/* Jump to today — part of the same menu as the views. From any
                non-month view it switches to Month first. */}
            <Pressable
              onPress={() => {
                jumpToday();
                if (view !== 'month') onViewChange('month');
                setViewOpen(false);
              }}
              accessibilityRole="button"
              accessibilityLabel="Jump to today"
              className="flex-row items-center gap-2.5 px-3 py-2.5 rounded-xl active:scale-[.97]"
            >
              <Icon name="clock" size={14} color={C.slate800} strokeWidth={2.4} />
              <Text className="text-[13px] font-bold text-slate-800">Jump to today</Text>
            </Pressable>
            <View className="h-px my-1" style={{ backgroundColor: hexA(theme.border, 0.4) }} />
            {(['year', 'month', 'week'] as const).map((v) => {
              const on = view === v;
              return (
                <Pressable
                  key={v}
                  onPress={() => {
                    onViewChange(v);
                    setViewOpen(false);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  className="flex-row items-center gap-2.5 px-3 py-2.5 rounded-xl active:scale-[.97]"
                  style={on ? { backgroundColor: theme.surface } : undefined}
                >
                  <Icon
                    name={v === 'month' ? 'calendar' : v === 'week' ? 'list' : 'layers'}
                    size={14}
                    color={on ? C.slate800 : C.slate500}
                    strokeWidth={2.4}
                  />
                  <Text
                    style={on ? { color: theme.textAccent } : undefined}
                    className={`text-[13px] font-bold ${on ? '' : 'text-slate-600'}`}
                  >
                    {VIEW_LABEL[v]}
                  </Text>
                  {on && (
                    <View className="ml-auto">
                      <Icon name="check" size={14} color={theme.primary} strokeWidth={3} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </>
      )}

      {filterOpen && (
        <>
          {/* Giant invisible backdrop: intercepts any tap outside the dropdown. */}
          <Pressable
            onPress={() => setFilterOpen(false)}
            className="absolute -top-64 -left-64 w-[9999px] h-[9999px]"
          />
          <View
            className="absolute right-0 top-12 w-[210px] rounded-2xl shadow-xl border p-1.5 z-40"
            style={{ backgroundColor: theme.card, borderColor: theme.border }}
          >
            {filterOpts.map((o) => {
              const on = filter === o.id;
              return (
                <Pressable
                  key={o.id}
                  onPress={() => {
                    onFilterChange(on ? 'all' : o.id);
                    setFilterOpen(false);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  className="flex-row items-center gap-2.5 px-3 py-2.5 rounded-xl active:scale-[.97]"
                  style={on ? { backgroundColor: theme.surface } : undefined}
                >
                  <View
                    className="w-6 h-6 rounded-lg items-center justify-center"
                    style={{ backgroundColor: on ? hexA(theme.primary, 0.12) : undefined }}
                  >
                    <Icon
                      name={o.icon}
                      size={13}
                      color={on ? C.slate800 : o.color}
                      strokeWidth={2.4}
                    />
                  </View>
                  <Text
                    style={on ? { color: theme.textAccent } : undefined}
                    className={`text-[13px] font-bold ${on ? '' : 'text-slate-600'}`}
                  >
                    {o.label}
                  </Text>
                  {on && (
                    <View className="ml-auto">
                      <Icon name="check" size={14} color={theme.primary} strokeWidth={3} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </>
      )}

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
              <Header className="text-[15px] font-extrabold text-slate-800">{popYear}</Header>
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

function NavArrow({
  onPress,
  label,
  icon,
}: {
  onPress(): void;
  label: string;
  icon: 'chevron-left' | 'chevron-right';
}) {
  const { theme } = useAppState();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="w-8 h-8 rounded-full items-center justify-center active:scale-90"
      style={{ backgroundColor: hexA(theme.card, 0.85) }}
    >
      <Icon name={icon} size={17} color={C.slate800} strokeWidth={2.6} />
    </Pressable>
  );
}
