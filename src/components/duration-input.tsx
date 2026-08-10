/**
 * Duration row for the add-task sheet and edit-task page, styled like the
 * other form rows (icon + label on the left, the value on the right): two
 * compact inputs — hours and minutes — with a colon between, like a digital
 * time readout. Values commit on blur/enter and clamp to the valid range.
 */
import { View } from 'react-native';
import { Header, Text, TextInput } from '@/components/text';
import { useEffect, useState } from 'react';
import { clampDuration } from '@/utils/events';
import { useAppState } from '@/hooks/use-app-state';
import { C } from '@/utils/colors';
import { Icon } from './icon';

/** Minutes → whole hours / remaining minutes. */
const splitHM = (min: number): { h: number; m: number } => ({ h: Math.floor(min / 60), m: min % 60 });

export function DurationInput({ value, onChange }: { value: number; onChange: (min: number) => void }) {
  const { theme } = useAppState();
  const [hDraft, setHDraft] = useState(String(splitHM(value).h));
  const [mDraft, setMDraft] = useState(String(splitHM(value).m));

  // Keep the drafts in sync when the committed value changes from outside.
  useEffect(() => {
    const { h, m } = splitHM(value);
    setHDraft(String(h));
    setMDraft(String(m));
  }, [value]);

  const commit = () => {
    const h = Number(hDraft.trim());
    const m = Number(mDraft.trim());
    const validH = Number.isFinite(h) && h >= 0 && h <= 24;
    const validM = Number.isFinite(m) && m >= 0 && m < 60;
    if (!validH || !validM) {
      // Invalid input → restore the committed value.
      const { h: ch, m: cm } = splitHM(value);
      setHDraft(String(ch));
      setMDraft(String(cm));
      return;
    }
    const total = h * 60 + m;
    // Duration is optional: 0 is valid; anything else clamps to the range.
    onChange(total === 0 ? 0 : clampDuration(total));
    const { h: nh, m: nm } = splitHM(total);
    setHDraft(String(nh));
    setMDraft(String(nm));
  };

  return (
    <View className="flex-row items-center gap-3 py-3">
      <View className="w-7 items-center justify-center">
        <Icon name="layers" size={17} color={C.slate400} />
      </View>
      <Text className="flex-1 text-[16px] font-medium text-slate-800">Duration</Text>

      <View className="flex-row items-end gap-1.5 pr-2">
        {/* Hours */}
        <View className="items-center">
          <TextInput
            value={hDraft}
            onChangeText={setHDraft}
            onBlur={commit}
            onSubmitEditing={commit}
            keyboardType="number-pad"
            maxLength={2}
            returnKeyType="done"
            accessibilityLabel="Duration hours"
            placeholder="0"
            placeholderTextColor={C.slate400}
            selectTextOnFocus
            className="min-w-[60px] rounded-xl px-2 py-2.5 text-center text-[17px] font-bold text-slate-800"
            style={{ backgroundColor: theme.surface }}
          />
          <Header className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 mt-1">
            hrs
          </Header>
        </View>

        <Header className="text-[16px] font-bold text-slate-400 pb-5">:</Header>

        {/* Minutes */}
        <View className="items-center">
          <TextInput
            value={mDraft}
            onChangeText={setMDraft}
            onBlur={commit}
            onSubmitEditing={commit}
            keyboardType="number-pad"
            maxLength={2}
            returnKeyType="done"
            accessibilityLabel="Duration minutes"
            placeholder="00"
            placeholderTextColor={C.slate400}
            selectTextOnFocus
            className="min-w-[60px] rounded-xl px-2 py-2.5 text-center text-[17px] font-bold text-slate-800"
            style={{ backgroundColor: theme.surface }}
          />
          <Header className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 mt-1">
            min
          </Header>
        </View>
      </View>
    </View>
  );
}
