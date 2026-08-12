



































































































































































































































































































































































/**
 * Schedule view for the selected day: a vertical hour grid with each timed
 * task drawn as a thin vertical bar whose height equals its `duration` (in a
 * left gutter), with the title and time range beside it. Overlapping tasks
 * lane-pack side-by-side. The grid always renders (a default 7 AM–7 PM window
 * when the day has no timed tasks) so the "now" marker stays meaningful. Tasks
 * without a time render below as "Unscheduled" rows. Tap a bar or label to
 * open the task editor.
 */
import { Pressable, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useEffect, useMemo, useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { timeLabel12 } from '@/utils/date';
import { DEFAULT_DURATION, taskColorByIndex, type Task } from '@/utils/events';
import { hexA } from '@/utils/theme';
import { TaskMark } from '@/components/task-mark';

const HOUR_H = 56;
const LABEL_W = 44;
/** Bar thickness and horizontal pitch per lane in the gutter. */
const BAR_W = 10;
const LANE_W = 14;
/** Gap between the gutter and the label column. */
const LABEL_GAP = 10;
/** Grid window shown when the day has no timed tasks. */
const DEFAULT_START = 7;
const DEFAULT_END = 19;

interface Timed {
  ev: Task;
  min: number;
  dur: number;
}

interface Block {
  ev: Task;
  min: number;
  top: number;
  lane: number;
  lanes: number;
  dur: number;
}

/**
 * "8 AM" / "12 PM" hour label. Hours ≥ 24 (a task crossing midnight extends
 * the grid into the next day) wrap to 12 AM / 1 AM …
 */
const hourLabel = (h: number): string => {
  const h24 = h % 24;
  const h12 = h24 % 12 || 12;
  return `${h12} ${h24 < 12 ? 'AM' : 'PM'}`;
};

/** Minutes since midnight for a `"HH:MM"` time, or null when malformed. */
const minutesOf = (hhmm: string): number | null => {
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h) || h < 0 || h > 23) return null;
  const mm = Number.isFinite(m) && m >= 0 && m < 60 ? m : 0;
  return h * 60 + mm;
};

/** `"HH:MM"` (24h) from minutes since midnight. */
const fmtHM = (min: number): string => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;

/** "9:00 AM – 11:00 AM" range label for a task (end wraps past midnight). */
const rangeLabel = (b: { min: number; dur: number }): string =>
  `${timeLabel12(fmtHM(b.min))} – ${timeLabel12(fmtHM((b.min + b.dur) % 1440))}`;

/**
 * Lane-pack tasks within each connected overlap cluster: tasks that chain
 * into one another share a column set (side-by-side), while clusters that
 * don't overlap each other each get the full gutter width. Overlap is
 * `nextStart < clusterEnd`, where each task's end is its start + duration.
 */
function packBlocks(timed: Timed[], startMin: number): Block[] {
  const out: Block[] = [];
  let i = 0;
  while (i < timed.length) {
    // Grow the overlap cluster starting at i.
    let end = timed[i].min + timed[i].dur;
    let j = i + 1;
    while (j < timed.length && timed[j].min < end) {
      end = Math.max(end, timed[j].min + timed[j].dur);
      j++;
    }
    // Greedy lane assignment inside [i, j).
    const laneEnds: number[] = [];
    const lanes: number[] = [];
    for (let k = i; k < j; k++) {
      const min = timed[k].min;
      let li = laneEnds.findIndex((t) => t <= min);
      if (li === -1) {
        li = laneEnds.length;
        laneEnds.push(0);
      }
      laneEnds[li] = min + timed[k].dur;
      lanes.push(li);
    }
    const nLanes = laneEnds.length;
    for (let k = i; k < j; k++) {
      out.push({
        ev: timed[k].ev,
        min: timed[k].min,
        top: ((timed[k].min - startMin) / 60) * HOUR_H,
        lane: lanes[k - i],
        lanes: nLanes,
        dur: timed[k].dur,
      });
    }
    i = j;
  }
  return out;
}

export function DaySchedule({ filter }: { filter: string }) {
  const { selectedK, todayK, covering, openDetail, theme } = useAppState();
  const [width, setWidth] = useState(0);
  // Bump every minute while today is selected so the "now" marker tracks the
  // wall clock instead of going stale on an idle screen.
  const [nowTick, setNowTick] = useState(0);
  useEffect(() => {
    if (selectedK !== todayK) return;
    const t = setInterval(() => setNowTick((x) => x + 1), 60_000);
    return () => clearInterval(t);
  }, [selectedK, todayK]);

  const { timed, unscheduled } = useMemo(() => {
    const list = covering(selectedK).filter((ev) => filter === 'all' || ev.cat === filter);
    const timed = list
      .filter((ev) => ev.time)
      .map((ev) => ({ ev, min: minutesOf(ev.time!), dur: ev.duration ?? DEFAULT_DURATION }))
      .filter((x): x is Timed => x.min !== null)
      .sort((a, b) => a.min - b.min || a.ev.title.localeCompare(b.ev.title));
    const unscheduled = list
      .filter((ev) => !ev.time || minutesOf(ev.time) === null)
      .sort((a, b) => a.title.localeCompare(b.title));
    return { timed, unscheduled };
  }, [covering, selectedK, filter]);

  // Grid spans floor of the earliest task hour → ceil of the latest block END
  // across ALL tasks (an early task can run past the latest-starting one), and
  // extends past midnight when a task crosses it. Cap at 36 (noon next day) so
  // a pathological 24h task can't build a 24-row grid.
  const { startHour, hours } = useMemo(() => {
    if (timed.length === 0) return { startHour: DEFAULT_START, hours: DEFAULT_END - DEFAULT_START };
    const first = Math.max(0, Math.floor(timed[0].min / 60));
    const maxEnd = Math.max(...timed.map((t) => t.min + t.dur));
    const last = Math.min(36, Math.ceil(maxEnd / 60));
    return { startHour: first, hours: Math.max(1, last - first) };
  }, [timed]);

  const blocks = useMemo(() => packBlocks(timed, startHour * 60), [timed, startHour]);

  // Current-time marker — only on real "today", when it falls inside the grid.
  const nowTop = useMemo(() => {
    if (selectedK !== todayK) return -1;
    const n = new Date();
    const nowMin = n.getHours() * 60 + n.getMinutes();
    const startMin = startHour * 60;
    return nowMin >= startMin && nowMin < startMin + hours * 60 ? ((nowMin - startMin) / 60) * HOUR_H : -1;
  }, [selectedK, todayK, startHour, hours, nowTick]);

  const bodyW = Math.max(0, width - LABEL_W);
  /** Gutter width sized to the widest overlap cluster so labels never sit on bars. */
  const gutterW = useMemo(() => {
    let lanes = 1;
    for (const b of blocks) lanes = Math.max(lanes, b.lane + 1);
    return lanes * LANE_W;
  }, [blocks]);
  const labelLeft = LABEL_W + gutterW + LABEL_GAP;
  const labelW = Math.max(0, bodyW - gutterW - LABEL_GAP - 4);

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={{ height: hours * HOUR_H }}>
        {/* Hour gridlines + labels */}
        {Array.from({ length: hours }, (_, i) => (
          <View key={i} className="absolute left-0 right-0" style={{ top: i * HOUR_H, height: HOUR_H }}>
            <Header
              className="absolute text-right text-[11px] font-bold text-slate-600"
              style={{ top: -7, left: 0, width: LABEL_W, paddingRight: 4 }}
            >
              {hourLabel(startHour + i)}
            </Header>
            <View className="absolute top-0 h-px bg-slate-400/60" style={{ left: LABEL_W, right: 0 }} />
          </View>
        ))}

        {/* Task bars — thin vertical capsules in the gutter, height = duration.
            Height clamped so a late-night block never paints past the grid's
            bottom edge (grid ends at 24:00). */}
        {width > 0 &&
          blocks.map((b, i) => {
            const h = Math.max(0, Math.min(b.dur * (HOUR_H / 60) - 4, hours * HOUR_H - b.top - 2));
            // Missed: task on a past day never checked off — rose bar, but
            // still tappable so it can be marked done from this view.
            const missed = !b.ev.doneOn.includes(selectedK) && selectedK < todayK;
            return (
              <Pressable
                key={b.ev.id}
                onPress={() => openDetail(b.ev)}
                accessibilityRole="button"
                accessibilityLabel={b.ev.title}
                className="absolute"
                style={{
                  left: LABEL_W + b.lane * LANE_W + (LANE_W - BAR_W) / 2,
                  top: b.top + 2,
                  width: BAR_W,
                  height: h,
                }}
              >
                <View
                  className={`flex-1 rounded-full border border-black/20 ${b.ev.doneOn.includes(selectedK) ? 'opacity-40' : ''}`}
                  style={{ backgroundColor: missed ? '#FB7185' : taskColorByIndex(i) }}
                />
              </Pressable>
            );
          })}

        {/* Task labels — title + time range beside the gutter, staggered per
            lane inside multi-lane clusters so same-start tasks don't collide. */}
        {width > 0 &&
          blocks.map((b, i) => {
            const missed = !b.ev.doneOn.includes(selectedK) && selectedK < todayK;
            return (
              <Pressable
                key={`${b.ev.id}-label`}
                onPress={() => openDetail(b.ev)}
                accessibilityRole="button"
                className="absolute"
                style={{
                  left: labelLeft,
                  // Stagger same-start labels per lane (34px ≈ one label height,
                  // so adjacent-lane labels never overlap text); clamp so a
                  // bottom-of-grid cluster's label can't paint past the bottom.
                  top: Math.min(b.top + 2 + (b.lanes > 1 ? b.lane * 34 : 0), hours * HOUR_H - 36),
                  width: labelW,
                }}
              >
                <View className="flex-row items-center gap-1.5">
                  <View
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: missed ? '#FB7185' : taskColorByIndex(i) }}
                  />
                  <Text
                    className={`flex-1 text-[13px] font-extrabold ${
                      b.ev.doneOn.includes(selectedK)
                        ? 'line-through text-slate-500'
                        : missed
                          ? 'text-rose-700'
                          : 'text-slate-800'
                    }`}
                    numberOfLines={1}
                  >
                    {b.ev.title}
                  </Text>
                </View>
                <Header
                  className={`text-[11px] font-bold mt-0.5 pl-3 ${missed ? 'text-rose-500' : 'text-slate-600'}`}
                >
                  {missed ? `Missed · ${rangeLabel(b)}` : rangeLabel(b)}
                </Header>
              </Pressable>
            );
          })}

        {/* Now marker */}
        {nowTop >= 0 && (
          <View className="absolute left-0 right-0" style={{ top: nowTop - 1 }}>
            <View className="flex-row items-center">
              <View style={{ width: LABEL_W }} />
              <View className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              <View className="flex-1 h-[2px] bg-rose-500" />
            </View>
          </View>
        )}
      </View>

      {unscheduled.length > 0 && (
        <View className="mt-5">
          <Text className="text-[13px] font-extrabold text-slate-500 mb-2">Unscheduled</Text>
          <View className="gap-2">
            {unscheduled.map((ev) => {
              const missed = !ev.doneOn.includes(selectedK) && selectedK < todayK;
              return (
              <Pressable
                key={ev.id}
                onPress={() => openDetail(ev)}
                accessibilityRole="button"
                className={`rounded-2xl shadow-sm p-3 flex-row items-center gap-3 active:scale-[.98] ${
                  ev.doneOn.includes(selectedK) ? 'opacity-60' : ''
                }`}
                style={{ backgroundColor: missed ? hexA('#F43F5E', 0.07) : theme.card }}
              >
                <View className="flex-1 min-w-0">
                  <Text
                    className={`text-[14px] font-extrabold text-slate-800 ${
                      ev.doneOn.includes(selectedK)
                        ? 'line-through text-slate-300'
                        : missed
                          ? 'text-rose-700'
                          : ''
                    }`}
                    numberOfLines={1}
                  >
                    {ev.title}
                  </Text>
                  {missed && (
                    <Header className="text-[10px] font-bold text-rose-500 mt-0.5">Missed</Header>
                  )}
                </View>
                <TaskMark task={ev} />
              </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {timed.length === 0 && unscheduled.length === 0 && (
        <View className="items-center py-6">
          <Text className="text-4xl mb-2">🗓️</Text>
          <Text className="text-sm font-extrabold text-slate-600">Nothing scheduled</Text>
          <Text className="text-xs font-semibold text-slate-400 mt-1">
            Try another filter or add a task with ＋
          </Text>
        </View>
      )}
    </View>
  );
}
