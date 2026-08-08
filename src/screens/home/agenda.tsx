/**
 * Agenda for the selected day: tasks that cover it, then a "Repeating" divider
 * followed by any routines that fire that day. Borderless card with minimal
 * rows — icon tile, title, category bar; tapping a task opens the edit sheet.
 */
import { Pressable, View } from 'react-native';
import { Header, Text } from '@/components/text';
import { useMemo } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { longWeekday, MONTHS } from '@/utils/date';
import { noteMatches } from '@/utils/events';
import { C } from '@/utils/colors';
import { Gradient } from '@/components/gradient';
import { Checkbox } from '@/components/checkbox';
import { Icon } from '@/components/icon';

export function Agenda() {
  const { selected, selectedK, covering, notes, toggleNoteDone, openDetail, catStyle, deleteNote, showToast } = useAppState();

  const items = useMemo(
    () => covering(selectedK).sort((a, b) => (a.start < b.start ? -1 : 1)),
    [covering, selectedK],
  );
  const dayNotes = useMemo(
    () => notes.filter((n) => noteMatches(n, selected)),
    [notes, selected],
  );

  return (
    <View className="mt-3 bg-white rounded-3xl shadow-sm p-4">
      <View className="mb-3">
        <Header className="text-[15px] font-extrabold text-slate-800">
          {longWeekday(selected)}, {MONTHS[selected.getMonth()]} {selected.getDate()}
        </Header>
      </View>

      <View className="gap-2">
        {items.map((ev) => {
          const c = catStyle(ev.cat);
          return (
            <Pressable
              key={ev.id}
              onPress={() => openDetail(ev)}
              accessibilityRole="button"
              className="flex-row items-center gap-3 bg-brand-50/70 rounded-2xl px-3 py-2.5 active:scale-[.98]"
            >
              <View className={`w-9 h-9 rounded-xl items-center justify-center ${c.chip}`}>
                <Icon name={c.icon} size={18} color={C.slate700} strokeWidth={2.2} />
              </View>
              <Text className="flex-1 min-w-0 text-[13px] font-extrabold text-slate-800" numberOfLines={1}>
                {ev.title}
              </Text>
              <View className={`w-1.5 h-8 rounded-full ${c.bar}`} />
            </Pressable>
          );
        })}

        {dayNotes.length > 0 && (
          <View className="flex-row items-center gap-2 pt-1">
            <Icon name="repeat" size={11} color={C.brand500} strokeWidth={3} />
            <Header className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Repeating</Header>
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
                className="flex-row items-center gap-3 bg-brand-50/70 rounded-2xl px-3 py-2.5"
              >
                <Checkbox done={done} onToggle={() => toggleNoteDone(n.id)} />
                <View className={`w-9 h-9 rounded-xl items-center justify-center ${c.chip}`}>
                  <Text className="text-base">{n.emoji}</Text>
                </View>
                <Text
                  className={`flex-1 min-w-0 text-[13px] font-extrabold text-slate-800 ${done ? 'line-through text-slate-300' : ''}`}
                  numberOfLines={1}
                >
                  {n.title}
                </Text>
                <Pressable
                  onPress={() => {
                    deleteNote(n.id);
                    showToast('Removed from all days 🗑');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${n.title}`}
                  hitSlop={6}
                  className="w-7 h-7 rounded-full items-center justify-center active:scale-90 shrink-0"
                >
                  <Icon name="trash" size={14} color={C.slate300} strokeWidth={2} />
                </Pressable>
              </View>
            );
          }
          return (
            <Gradient
              key={n.id}
              colors={[C.brand50, C.white]}
              className="flex-row items-center gap-3 rounded-2xl px-3 py-2.5"
            >
              <Checkbox done={done} onToggle={() => toggleNoteDone(n.id)} />
              <View className="w-8 h-8 rounded-lg bg-white items-center justify-center shadow-sm">
                <Text className="text-sm">{n.emoji}</Text>
              </View>
              <Text
                className={`flex-1 min-w-0 text-[13px] font-extrabold text-slate-700 ${done ? 'line-through text-slate-300' : ''}`}
                numberOfLines={1}
              >
                {n.title}
              </Text>
              <Pressable
                onPress={() => {
                  deleteNote(n.id);
                  showToast('Removed from all days 🗑');
                }}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${n.title}`}
                hitSlop={6}
                className="w-7 h-7 rounded-full items-center justify-center active:scale-90 shrink-0"
              >
                <Icon name="trash" size={14} color={C.slate300} strokeWidth={2} />
              </Pressable>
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
