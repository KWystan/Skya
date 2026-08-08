/**
 * Category selector shared by the add/edit task sheet and the "Start Your
 * Day" block form. Base + user-created categories in a dropdown with an
 * inline "Create new" flow; committing a selection (or a new category) calls
 * `onChange` with the category id.
 */
import { Pressable, ScrollView, View } from 'react-native';
import { Header, Text, TextInput } from '@/components/text';
import { useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';
import { Icon } from './icon';

export function CategoryPicker({
  value,
  onChange,
  compact,
}: {
  value: string;
  onChange(id: string): void;
  /** Compact pill trigger (dot + label + chevron) for inline rows. */
  compact?: boolean;
}) {
  const { categories, catStyle, addCategory, theme } = useAppState();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');

  const create = () => {
    const id = addCategory(name);
    if (id) {
      onChange(id);
      setCreating(false);
      setName('');
      setOpen(false);
    }
  };

  return (
    <View className="relative">
      {!compact && (
        <Header
          className="text-[10px] font-extrabold uppercase tracking-widest mt-5 mb-2"
          style={{ color: theme.textSoft }}
        >Category</Header>
      )}
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel="Choose a category"
        accessibilityState={{ expanded: open }}
        className={
          compact
            ? 'flex-row items-center gap-1.5 py-1.5 active:scale-95'
            : 'flex-row items-center gap-3 py-3 active:opacity-80'
        }
      >
        {compact ? (
          <Icon name="tag" size={15} color={C.brand500} strokeWidth={2.2} />
        ) : (
          <View className="w-7 items-center justify-center">
            <View className={`w-3 h-3 rounded-full ${catStyle(value).dot}`} />
          </View>
        )}
        <Text
          className={compact ? 'text-[13px] font-bold' : 'flex-1 text-[15px] font-medium text-slate-800'}
          style={compact ? { color: theme.textAccent } : undefined}
        >
          {catStyle(value).label}
        </Text>
        <Icon name="chevron-down" size={compact ? 14 : 15} color={compact ? C.brand500 : C.slate400} strokeWidth={2.6} />
      </Pressable>

      {open && (
        <>
          <Pressable onPress={() => setOpen(false)} className="absolute -top-40 -left-40 w-[9999px] h-[9999px]" />
          <View
            className={`absolute left-0 rounded-2xl shadow-xl border p-1.5 z-40 ${
              compact ? 'top-full mt-1.5 w-52' : 'right-0 top-[60px]'
            }`}
            style={{ backgroundColor: theme.card, borderColor: theme.border }}
          >
            <ScrollView className="max-h-64" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {categories.map((opt) => {
                const c = catStyle(opt.id);
                const on = value === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => {
                      onChange(opt.id);
                      setOpen(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    className="flex-row items-center gap-2.5 px-3 py-2.5 rounded-xl active:scale-[.97]"
                    style={on ? { backgroundColor: theme.surface } : undefined}
                  >
                    <View className={`w-2.5 h-2.5 rounded-full ${c.dot}`} />
                    <Text
                      style={on ? { color: theme.textAccent } : undefined}
                      className={`text-[13px] font-bold ${on ? '' : 'text-slate-600'}`}
                    >
                      {c.label}
                    </Text>
                    {on && (
                      <View className="ml-auto">
                        <Icon name="check" size={14} color={C.brand500} strokeWidth={3} />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
            <View className="h-px my-1" style={{ backgroundColor: hexA(theme.border, 0.4) }} />
            {creating ? (
              <View className="flex-row items-center gap-2 px-3 py-2.5">
                <TextInput
                  value={name}
                  onChangeText={setName}
                  onSubmitEditing={create}
                  placeholder="Category name"
                  placeholderTextColor={C.slate400}
                  maxLength={120}
                  autoFocus
                  returnKeyType="done"
                  className="flex-1 rounded-xl px-3.5 py-2 text-[13px] font-bold text-slate-800"
                  style={{ backgroundColor: theme.surface }}
                />
                <Pressable
                  onPress={create}
                  accessibilityRole="button"
                  accessibilityLabel="Add category"
                  className="w-8 h-8 rounded-full items-center justify-center active:scale-90"
                  style={{ backgroundColor: theme.primary }}
                >
                  <Icon name="check" size={14} color={theme.onPrimary} strokeWidth={3} />
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={() => setCreating(true)}
                accessibilityRole="button"
                className="flex-row items-center gap-2 px-3 py-2.5 rounded-xl active:scale-[.97]"
              >
                <Icon name="plus" size={14} color={theme.textAccent} strokeWidth={2.6} />
                <Text className="text-[13px] font-bold" style={{ color: theme.textAccent }}>Create new</Text>
              </Pressable>
            )}
          </View>
        </>
      )}
    </View>
  );
}
