/**
 * Month grid: day-of-week header plus one row per week. Events overlapping a
 * week are packed into lanes (prototype algorithm) and rendered as absolutely
 * positioned bars that span their day range — tap a bar for its summary, tap a
 * day to select it.
 */
import { Pressable, Text, View } from 'react-native';
import { useMemo, useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { addDays, daysBetween, daysInMonth, DOW, keyOf, mondayOf, parseKey } from '@/utils/date';
import { fmtRange, isMulti, spanDays, type Task } from '@/utils/events';

interface Seg {
  ev: Task;
  s: Date;
  e: Date;
  col: number;
  span: number;
  startsHere: boolean;
  endsHere: boolean;
  lane: number;
}

const WEEK_HEADER_H = 46; // day cells
const BAR_H = 18;
const BAR_GAP = 4;

export function CalendarGrid() {
  const { viewY, viewM, selectedK, todayK, monthEvents, dotsFor, selectDate, showToast, catStyle } = useAppState();
  const [width, setWidth] = useState(0);

  const weeks = useMemo(() => {
    const dim = daysInMonth(viewY, viewM);
    const offset = (new Date(viewY, viewM, 1, 12).getDay() + 6) % 7;
    const gridStart = mondayOf(new Date(viewY, viewM, 1, 12));
    const nWeeks = Math.ceil((offset + dim) / 7);
    const out: { cells: React.ReactNode; bars: Seg[]; reserved: number }[] = [];

    for (let w = 0; w < nWeeks; w++) {
      const ws = addDays(gridStart, w * 7);
      const we = addDays(ws, 6);

      // Lane-pack the events overlapping this week (prototype algorithm).
      const segs: Seg[] = [];
      for (const ev of monthEvents) {
        if (ev.start > keyOf(we) || ev.end < keyOf(ws)) continue;
        const s = ev.start > keyOf(ws) ? parseKey(ev.start) : ws;
        const e = ev.end < keyOf(we) ? parseKey(ev.end) : we;
        segs.push({
          ev,
          s,
          e,
          col: daysBetween(ws, s),
          span: daysBetween(s, e) + 1,
          startsHere: ev.start === keyOf(s),
          endsHere: ev.end === keyOf(e),
          lane: 0,
        });
      }
      segs.sort((a, b) => (a.s < b.s ? -1 : 1));
      const laneEnds: number[] = [];
      for (const sg of segs) {
        let li = laneEnds.findIndex((t) => t < sg.s.getTime());
        if (li === -1) {
          li = laneEnds.length;
          laneEnds.push(0);
        }
        laneEnds[li] = sg.e.getTime();
        sg.lane = li;
      }

      out.push({
        cells: (
          <View className="flex-row h-[46px]">
            {Array.from({ length: 7 }, (_, i) => {
              const d = addDays(ws, i);
              const k = keyOf(d);
              const inMonth = d.getMonth() === viewM;
              const sel = k === selectedK;
              const today = k === todayK;
              const wknd = i >= 5;
              const dots = inMonth ? dotsFor(k).slice(0, 3) : [];
              return (
                <Pressable
                  key={k}
                  onPress={() => selectDate(k)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel }}
                  className={`flex-1 flex-col items-center pt-1 rounded-xl ${wknd ? 'bg-amber-50/40' : ''}`}
                >
                  <View
                    className={`w-10 h-10 items-center justify-center rounded-full ${
                      sel ? 'bg-black/10' : today ? 'bg-black/5' : ''
                    }`}
                  >
                    <Text
                      className={`text-[13px] ${
                        sel ? 'font-bold text-neutral-900' : inMonth ? 'text-neutral-400' : 'text-neutral-300'
                      }`}
                    >
                      {d.getDate()}
                    </Text>
                  </View>
                  <View className="flex-row gap-0.5 h-[5px] mt-[3px]">
                    {dots.map((ev) => (
                      <View key={ev.id} className={`w-1.5 h-1.5 rounded-full ${catStyle(ev.cat).dot}`} />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ),
        bars: segs,
        reserved: Math.max(1, laneEnds.length),
      });
    }
    return out;
  }, [viewY, viewM, selectedK, todayK, monthEvents, dotsFor]);

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View className="flex-row mb-1">
        {DOW.map((d) => (
          <Text
            key={d}
            className="flex-1 text-center text-[10px] font-extrabold uppercase tracking-widest text-neutral-400"
          >
            {d}
          </Text>
        ))}
      </View>

      {weeks.map((wk, wI) => (
        <View
          key={wI}
          className="relative"
          style={{ height: WEEK_HEADER_H + wk.reserved * (BAR_H + BAR_GAP) + 2 }}
        >
          {wk.cells}
          {width > 0 && (
            <View pointerEvents="none" className="absolute left-0 right-0" style={{ top: WEEK_HEADER_H, bottom: 0 }}>
              {wk.bars.map((sg) => {
                const c = catStyle(sg.ev.cat);
                const rL = sg.startsHere ? 'rounded-l-full pl-2.5' : 'rounded-l-[4px] pl-1.5 opacity-95';
                const rR = sg.endsHere ? 'rounded-r-full pr-2.5' : 'rounded-r-[4px] pr-1.5 opacity-95';
                return (
                  <Pressable
                    key={sg.ev.id}
                    onPress={() =>
                      showToast(`${sg.ev.title} · ${fmtRange(sg.ev)}${isMulti(sg.ev) ? ` · ${spanDays(sg.ev)} days` : ''}`)
                    }
                    pointerEvents="auto"
                    className={`absolute flex-row items-center ${c.bar} ${rL} ${rR}`}
                    style={{
                      left: (sg.col / 7) * width + 3,
                      width: (sg.span / 7) * width - 6,
                      top: sg.lane * (BAR_H + BAR_GAP) + 2,
                      height: BAR_H,
                    }}
                  >
                    {sg.startsHere && (
                      <Text className="text-white text-[10px] font-extrabold" numberOfLines={1}>
                        {sg.ev.title}
                        {isMulti(sg.ev) ? ` · ${fmtRange(sg.ev)}` : ''}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      ))}
    </View>
  );
}
