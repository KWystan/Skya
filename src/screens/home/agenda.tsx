/**
 * Agenda for the selected day: tasks that cover it, then a "Repeating" divider
 * followed by any routines that fire that day. Tasks surface a toast on tap;
 * routine rows have a check-off toggle.
 */
import { Pressable, Text, View } from 'react-native';
import { useMemo } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { longWeekday, MONTHS } from '@/utils/date';
import { fmtRange, isMulti, noteMatches, repeatLabel, spanDays } from '@/utils/events';
import { C } from '@/utils/colors';
import { Gradient } from '@/components/gradient';
import { Checkbox } from '@/components/checkbox';
import { Icon } from '@/components/icon';

export function Agenda() {
  const { selected, selectedK, covering, notes, toggleNoteDone, showToast, catStyle } = useAppState();

  const items = useMemo(
    () => covering(selectedK).sort((a, b) => (a.start < b.start ? -1 : 1)),
    [covering, selectedK],
  );
  const dayNotes = useMemo(
    () => notes.filter((n) => noteMatches(n, selected)),
    [notes, selected],
  );

  const total = items.length + dayNotes.length;

  return (
    <View className="mt-3 bg-white rounded-3xl border border-brand-200/60 shadow-sm p-4">
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-sm font-extrabold text-slate-800">
          {longWeekday(selected)}, {MONTHS[selected.getMonth()]} {selected.getDate()}
        </Text>
        <View className="bg-brand-50 px-2.5 py-1 rounded-full">
          <Text className="text-[11px] font-bold text-brand-900">
            {total ? `${total} ${total === 1 ? 'item' : 'items'}` : 'clear'}
          </Text>
        </View>
      </View>

      <View className="gap-2">
        {items.map((ev) => {
          const c = catStyle(ev.cat);
          return (
            <Pressable
              key={ev.id}
              onPress={() => showToast(`${ev.title} · ${c.label}`)}
              accessibilityRole="button"
              className="flex-row items-center gap-3 bg-brand-50/70 border border-brand-200 rounded-2xl px-3 py-2.5 active:scale-[.98]"
            >
              <View className={`w-9 h-9 rounded-xl items-center justify-center ${c.chip}`}>
                <Icon name={c.icon} size={18} color={C.slate700} strokeWidth={2.2} />
              </View>
              <View className="flex-1 min-w-0">
                <Text className="text-[13px] font-extrabold text-slate-800" numberOfLines={1}>
                  {ev.title}
                </Text>
                <Text className="text-[11px] font-semibold text-slate-400">
                  {isMulti(ev) ? `${fmtRange(ev)} · ${spanDays(ev)} days` : 'All day'}
                  {ev.priority === 'high' ? <Text className="text-amber-500"> · High priority</Text> : null}
                </Text>
              </View>
              <View className={`w-1.5 h-8 rounded-full ${c.bar}`} />
            </Pressable>
          );
        })}

        {dayNotes.length > 0 && (
          <View className="flex-row items-center gap-2 pt-1">
            <Icon name="repeat" size={11} color={C.brand500} strokeWidth={3} />
            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Repeating</Text>
            <View className="flex-1 h-px bg-brand-200/40" />
          </View>
        )}

        {dayNotes.map((n) => {
          const done = n.doneOn.includes(selectedK);
          // Template-applied recurring tasks render task-style (category tile +
          // priority flag); plain routines keep the dashed routine card.
          if (n.cat) {
            const c = catStyle(n.cat);
            return (
              <View
                key={n.id}
                className="flex-row items-center gap-3 bg-brand-50/70 border border-brand-200 rounded-2xl px-3 py-2.5"
              >
                <Checkbox done={done} onToggle={() => toggleNoteDone(n.id)} />
                <View className={`w-9 h-9 rounded-xl items-center justify-center ${c.chip}`}>
                  <Text className="text-base">{n.emoji}</Text>
                </View>
                <View className="flex-1 min-w-0">
                  <Text
                    className={`text-[13px] font-extrabold text-slate-800 ${done ? 'line-through text-slate-300' : ''}`}
                    numberOfLines={1}
                  >
                    {n.title}
                  </Text>
                  <View className="flex-row items-center gap-1">
                    <Icon name="repeat" size={9} color={C.brand500} strokeWidth={3} />
                    <Text className="text-[10px] font-bold text-brand-500">{repeatLabel(n)}</Text>
                    {n.priority === 'high' ? (
                      <Text className="text-[10px] font-bold text-amber-500"> · High priority</Text>
                    ) : null}
                    {n.time ? (
                      <>
                        <Text className="text-[10px] font-bold text-brand-500"> · </Text>
                        <Icon name="clock" size={9} color={C.brand500} strokeWidth={3} />
                        <Text className="text-[10px] font-bold text-brand-500">{n.time}</Text>
                      </>
                    ) : null}
                  </View>
                </View>
              </View>
            );
          }
          return (
            <Gradient
              key={n.id}
              colors={[C.brand50, C.white]}
              className="flex-row items-center gap-3 border border-dashed border-brand-200 rounded-2xl px-3 py-2.5"
            >
              <Checkbox done={done} onToggle={() => toggleNoteDone(n.id)} />
              <View className="w-8 h-8 rounded-lg bg-white border border-brand-200 items-center justify-center shadow-sm">
                <Text className="text-sm">{n.emoji}</Text>
              </View>
              <View className="flex-1 min-w-0">
                <Text
                  className={`text-[13px] font-extrabold text-slate-700 ${done ? 'line-through text-slate-300' : ''}`}
                  numberOfLines={1}
                >
                  {n.title}
                </Text>
                <View className="flex-row items-center gap-1">
                  <Icon name="repeat" size={9} color={C.brand500} strokeWidth={3} />
                  <Text className="text-[10px] font-bold text-brand-500">{repeatLabel(n)}</Text>
                  {n.time ? (
                    <>
                      <Text className="text-[10px] font-bold text-brand-500"> · </Text>
                      <Icon name="clock" size={9} color={C.brand500} strokeWidth={3} />
                      <Text className="text-[10px] font-bold text-brand-500">{n.time}</Text>
                    </>
                  ) : null}
                </View>
              </View>
            </Gradient>
          );
        })}

        {items.length === 0 && dayNotes.length === 0 && (
          <Text className="text-sm font-semibold text-slate-400 py-2 text-center">No tasks — clear skies ☁️</Text>
        )}
      </View>
    </View>
  );
}
