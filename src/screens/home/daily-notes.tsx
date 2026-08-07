/**
 * "Daily Notes" card: repeating routines for the selected date with an inline
 * add-note form (emoji, title, repeat schedule, optional time). Routines can be
 * checked off per day and deleted.
 */
import { Pressable, Text, TextInput, View } from 'react-native';
import { useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { DOW, keyOf, MONTHS } from '@/utils/date';
import { NOTE_EMOJIS, noteMatches, repeatLabel, type Note } from '@/utils/events';
import { C } from '@/utils/colors';
import { Gradient } from '@/components/gradient';
import { Checkbox } from '@/components/checkbox';
import { Icon } from '@/components/icon';

export function DailyNotes() {
  const { selected, notes, addNote, toggleNoteDone, deleteNote, showToast } = useAppState();

  const [formOpen, setFormOpen] = useState(false);
  const [fEmoji, setFEmoji] = useState('☀️');
  const [fTitle, setFTitle] = useState('');
  const [fRepeat, setFRepeat] = useState<Note['repeat']>('daily');
  const [fDays, setFDays] = useState<number[]>([0]);
  const [fTime, setFTime] = useState('');

  const toggleForm = () => {
    if (formOpen) {
      setFormOpen(false);
      return;
    }
    setFEmoji('☀️');
    setFRepeat('daily');
    setFDays([0]);
    setFTime('');
    setFTitle('');
    setFormOpen(true);
  };

  const toggleDay = (i: number) =>
    setFDays((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));

  const save = () => {
    const trimmed = fTime.trim();
    const ok = addNote({
      title: fTitle,
      emoji: fEmoji,
      repeat: fRepeat,
      days: fDays,
      time: /^\d{1,2}:\d{2}$/.test(trimmed) ? trimmed : null,
    });
    if (ok) {
      setFormOpen(false);
      showToast('↻ Repeating note added');
    }
  };

  const k = keyOf(selected);

  return (
    <View className="mt-3 bg-white rounded-3xl border border-brand-200/60 shadow-sm p-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Gradient colors={[C.brand50, C.brand200]} className="w-8 h-8 rounded-full items-center justify-center">
            <Icon name="repeat" size={15} color={C.brand900} strokeWidth={2.4} />
          </Gradient>
          <Text className="text-sm font-extrabold text-slate-800">Daily Notes</Text>
        </View>
        <Pressable
          onPress={toggleForm}
          accessibilityRole="button"
          className="bg-brand-50 px-3.5 py-2 rounded-full active:scale-95 shadow-sm"
        >
          <Text className="text-xs font-extrabold text-brand-900">{formOpen ? 'Cancel' : '＋ New'}</Text>
        </Pressable>
      </View>

      <Text className="text-[11px] font-semibold text-slate-400 mt-1.5 mb-3">
        Repeating routines · check-off for <Text className="text-brand-900 font-extrabold">{MONTHS[selected.getMonth()]} {selected.getDate()}</Text>
      </Text>

      {formOpen && (
        <View className="mb-3 bg-brand-50/60 border border-brand-200 rounded-2xl p-3 gap-2.5">
          <View className="flex-row gap-1.5 flex-wrap">
            {NOTE_EMOJIS.map((e) => (
              <Pressable
                key={e}
                onPress={() => setFEmoji(e)}
                accessibilityRole="button"
                accessibilityState={{ selected: fEmoji === e }}
                className={`w-8 h-8 rounded-xl items-center justify-center active:scale-90 ${
                  fEmoji === e ? 'bg-white border-2 border-brand-500 shadow-sm' : 'bg-white/70'
                }`}
              >
                <Text className="text-base">{e}</Text>
              </Pressable>
            ))}
          </View>

          <TextInput
            value={fTitle}
            onChangeText={setFTitle}
            placeholder="e.g. Evening reading"
            placeholderTextColor={C.slate400}
            maxLength={120}
            returnKeyType="done"
            className="bg-white border border-brand-200 rounded-xl px-3.5 py-2.5 text-[13px] font-bold text-slate-800"
          />

          <View className="flex-row gap-1.5">
            {(
              [
                ['daily', 'Daily'],
                ['weekdays', 'Wk-days'],
                ['weekends', 'Wk-ends'],
                ['custom', 'Custom'],
              ] as const
            ).map(([id, label]) => {
              const on = fRepeat === id;
              return (
                <Pressable
                  key={id}
                  onPress={() => setFRepeat(id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  className="flex-1 py-2 rounded-xl active:scale-95 overflow-hidden"
                >
                  {on ? (
                    <Gradient colors={[C.brand500, C.brand500]} className="items-center py-2 rounded-xl shadow-md">
                      <Text className="text-white text-[11px] font-extrabold">{label}</Text>
                    </Gradient>
                  ) : (
                    <View className="items-center py-2 rounded-xl bg-white/70">
                      <Text className="text-slate-500 text-[11px] font-extrabold">{label}</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>

          {fRepeat === 'custom' && (
            <View className="flex-row gap-1">
              {DOW.map((d, i) => {
                const on = fDays.includes(i);
                return (
                  <Pressable
                    key={d}
                    onPress={() => toggleDay(i)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    className={`flex-1 py-1.5 rounded-lg items-center active:scale-90 ${
                      on ? 'bg-brand-500 shadow-sm' : 'bg-white/70'
                    }`}
                  >
                    <Text className={`text-[10px] font-extrabold ${on ? 'text-white' : 'text-slate-400'}`}>
                      {d[0]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <View className="flex-row items-center">
            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Time · optional
            </Text>
            <TextInput
              value={fTime}
              onChangeText={(t) => setFTime(t.replace(/[^\d:]/g, '').slice(0, 5))}
              placeholder="09:30"
              placeholderTextColor={C.slate400}
              keyboardType="numbers-and-punctuation"
              maxLength={5}
              className="ml-auto bg-white border border-brand-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 w-20 text-right"
            />
          </View>

          <View className="flex-row gap-2 pt-0.5">
            <Pressable
              onPress={() => setFormOpen(false)}
              accessibilityRole="button"
              className="flex-1 py-2.5 rounded-xl bg-white border border-brand-200 items-center active:scale-95"
            >
              <Text className="text-slate-500 text-xs font-extrabold">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={save}
              accessibilityRole="button"
              accessibilityLabel="Add note"
              className="flex-1 rounded-xl overflow-hidden active:scale-95"
            >
              <Gradient colors={[C.brand500, C.brand900]} className="py-2.5 rounded-xl items-center shadow-md">
                <Text className="text-white text-xs font-extrabold">Add note ↻</Text>
              </Gradient>
            </Pressable>
          </View>
        </View>
      )}

      {notes.length === 0 ? (
        <Text className="text-center text-sm font-semibold text-slate-400 py-3">
          No routines yet — add your first ↻
        </Text>
      ) : (
        <View className="gap-2">
          {notes.map((n) => {
            const m = noteMatches(n, selected);
            const done = n.doneOn.includes(k);
            return (
              <View
                key={n.id}
                className={`flex-row items-center gap-2.5 p-2.5 rounded-2xl border ${
                  m ? 'bg-brand-50/60 border-brand-200 shadow-sm' : 'bg-slate-50/60 border-slate-100'
                }`}
              >
                <Checkbox done={done} enabled={m} onToggle={() => toggleNoteDone(n.id)} />
                <View
                  className={`w-9 h-9 rounded-xl bg-white border border-brand-200 shadow-sm items-center justify-center shrink-0 ${m ? '' : 'opacity-50'}`}
                >
                  <Text className="text-base">{n.emoji}</Text>
                </View>
                <View className="flex-1 min-w-0">
                  <Text
                    className={`text-[13px] font-extrabold text-slate-800 ${done ? 'line-through text-slate-300' : ''}`}
                    numberOfLines={1}
                  >
                    {n.title}
                  </Text>
                  <View className="flex-row items-center gap-1.5 flex-wrap mt-0.5">
                    <View className="flex-row items-center gap-1 bg-brand-50 text-brand-900 px-1.5 py-0.5 rounded-full">
                      <Icon name="repeat" size={9} color={C.brand900} strokeWidth={3} />
                      <Text className="text-[10px] font-bold text-brand-900">{repeatLabel(n)}</Text>
                    </View>
                    {n.time ? (
                      <View className="flex-row items-center gap-0.5">
                        <Icon name="clock" size={9} color={C.slate400} strokeWidth={2.6} />
                        <Text className="text-[10px] font-bold text-slate-400">{n.time}</Text>
                      </View>
                    ) : null}
                    {!m && <Text className="text-[10px] font-bold text-slate-300">· not on this day</Text>}
                  </View>
                </View>
                <Pressable
                  onPress={() => {
                    deleteNote(n.id);
                    showToast('Note removed 🗑');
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
          })}
        </View>
      )}
    </View>
  );
}
