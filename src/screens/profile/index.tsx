/**
 * Profile & settings screen: the user's central hub for identity and
 * notification preferences. Account Identity (avatar / editable display name /
 * status badge / sync line) and Notifications (digest, reminders, nudges,
 * quiet hours with time pickers, lead-time chips) live in the AppState
 * singleton; the display name drives the home greeting and the status badge
 * shows in the calendar header. Theme / locale / about / data actions are out
 * of scope for now.
 */
import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useAppState } from '@/hooks/use-app-state';
import { LEAD_TIME_OPTIONS } from '@/utils/settings';
import { C } from '@/utils/colors';
import { type IconName } from '@/components/icon';
import { Icon } from '@/components/icon';
import { Gradient } from '@/components/gradient';
import { AvatarPickerModal } from '@/components/avatar-picker-modal';
import { StatusPickerModal } from '@/components/status-picker-modal';
import { TimePickerModal } from '@/components/time-picker-modal';

/** `"HH:MM"` → `"9:00 AM"` style label. */
const fmtTime = (t: string): string => {
  const [h, m] = t.split(':').map(Number);
  const ampm = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
};

export function ProfileScreen() {
  const { profile, notifications, updateProfile, updateNotifications } = useAppState();

  const [avatarOpen, setAvatarOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [quietStartOpen, setQuietStartOpen] = useState(false);
  const [quietEndOpen, setQuietEndOpen] = useState(false);

  const initial = (profile.name.trim()[0] ?? '?').toUpperCase();
  const qh = notifications.quietHours;

  return (
    <View className="flex-1">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="pb-[150px]">
        <Text className="text-[19px] font-extrabold text-slate-800 mt-4 mb-3">Profile &amp; settings</Text>

        {/* ── Account identity ── */}
        <SectionHeader>Account identity</SectionHeader>
        <View className="bg-white rounded-3xl border border-brand-200/60 shadow-sm px-4 py-4">
          <View className="flex-row items-center gap-3">
            <Pressable
              onPress={() => setAvatarOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Change avatar"
              className="active:scale-95"
            >
              <Gradient
                colors={[C.brand500, C.brand900]}
                className="w-14 h-14 rounded-full items-center justify-center border-2 border-white shadow-sm"
              >
                {profile.avatar ? (
                  <Text className="text-white text-2xl">{profile.avatar}</Text>
                ) : (
                  <Text className="text-white text-2xl font-extrabold">{initial}</Text>
                )}
              </Gradient>
            </Pressable>

            <View className="flex-1">
              <Text className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Display name</Text>
              <TextInput
                value={profile.name}
                onChangeText={(t) => updateProfile({ name: t })}
                maxLength={40}
                placeholder="Your name"
                placeholderTextColor={C.slate400}
                accessibilityLabel="Display name"
                className="text-[17px] font-extrabold text-slate-800 p-0 py-1"
              />
            </View>

            <Pressable
              onPress={() => setAvatarOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Change avatar"
              className="w-9 h-9 rounded-full bg-brand-50 items-center justify-center active:scale-90"
            >
              <Icon name="camera" size={16} color={C.brand900} />
            </Pressable>
          </View>

          <View className="h-px bg-brand-200/40 my-4" />

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className={`w-2 h-2 rounded-full ${profile.status ? 'bg-emerald-400' : 'bg-slate-300'}`} />
              <Text className="text-[14px] font-bold text-slate-700">Status</Text>
            </View>
            <Pressable
              onPress={() => setStatusOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Set status"
              className="flex-row items-center gap-1.5 bg-brand-50 rounded-full pl-3 pr-2.5 py-2 active:scale-95"
            >
              <Text className="text-[12px] font-extrabold text-brand-900">
                {profile.status || 'Set status'}
              </Text>
              <Icon name="chevron-down" size={12} color={C.brand900} strokeWidth={3} />
            </Pressable>
          </View>

          <View className="h-px bg-brand-200/40 my-4" />

          <View className="flex-row items-center gap-2">
            <Icon name="check" size={14} color={C.emerald400} strokeWidth={3} />
            <Text className="text-[12px] font-semibold text-slate-500">
              All changes saved · on this device only
            </Text>
          </View>
        </View>

        {/* ── Notifications ── */}
        <SectionHeader>Notifications</SectionHeader>
        <View className="bg-white rounded-3xl border border-brand-200/60 shadow-sm px-4 py-1">
          <ToggleRow
            icon="sun"
            title="Daily digest"
            subtitle="A morning summary of today's tasks"
            value={notifications.dailyDigest}
            onValueChange={(v) => updateNotifications({ dailyDigest: v })}
          />
          <View className="h-px bg-brand-200/40" />
          <ToggleRow
            icon="bell"
            title="Task reminders"
            subtitle="Remind me before a task is due"
            value={notifications.taskReminders}
            onValueChange={(v) => updateNotifications({ taskReminders: v })}
          />
          <View className="h-px bg-brand-200/40" />
          <ToggleRow
            icon="repeat"
            title="Repeating-note nudges"
            subtitle="A nudge when a recurring note comes due"
            value={notifications.noteNudges}
            onValueChange={(v) => updateNotifications({ noteNudges: v })}
          />
          <View className="h-px bg-brand-200/40" />
          <ToggleRow
            icon="moon"
            title="Quiet hours"
            subtitle={qh.enabled ? `${fmtTime(qh.start)} – ${fmtTime(qh.end)}` : 'Silence notifications overnight'}
            value={qh.enabled}
            onValueChange={(v) => updateNotifications({ quietHours: { ...qh, enabled: v } })}
          />

          {qh.enabled && (
            <View className="pt-1 pb-3">
              <View className="flex-row items-center justify-between py-1.5">
                <Text className="text-[13px] font-bold text-slate-600">Starts</Text>
                <Pressable
                  onPress={() => setQuietStartOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Quiet hours start time"
                  className="flex-row items-center gap-1.5 bg-brand-50 rounded-full pl-3 pr-2.5 py-1.5 active:scale-95"
                >
                  <Text className="text-[12px] font-extrabold text-brand-900">{fmtTime(qh.start)}</Text>
                  <Icon name="clock" size={12} color={C.brand900} strokeWidth={2.6} />
                </Pressable>
              </View>
              <View className="flex-row items-center justify-between py-1.5">
                <Text className="text-[13px] font-bold text-slate-600">Ends</Text>
                <Pressable
                  onPress={() => setQuietEndOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Quiet hours end time"
                  className="flex-row items-center gap-1.5 bg-brand-50 rounded-full pl-3 pr-2.5 py-1.5 active:scale-95"
                >
                  <Text className="text-[12px] font-extrabold text-brand-900">{fmtTime(qh.end)}</Text>
                  <Icon name="clock" size={12} color={C.brand900} strokeWidth={2.6} />
                </Pressable>
              </View>
            </View>
          )}
        </View>

        {/* ── Reminder lead time ── */}
        <SectionHeader>Reminder lead time</SectionHeader>
        <View className="bg-white rounded-3xl border border-brand-200/60 shadow-sm px-4 py-4">
          <View className="flex-row items-center gap-2 mb-3">
            <Icon name="clock" size={15} color={C.brand900} />
            <Text className="text-[13px] font-bold text-slate-600">How far ahead to remind you</Text>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {LEAD_TIME_OPTIONS.map((o) => {
              const on = o.id === notifications.leadTime;
              return (
                <Pressable
                  key={o.id}
                  onPress={() => updateNotifications({ leadTime: o.id })}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  className={`px-3.5 py-2 rounded-full active:scale-95 ${
                    on ? 'bg-brand-500' : 'bg-brand-50 border border-brand-200/60'
                  }`}
                >
                  <Text className={`text-[12px] font-extrabold ${on ? 'text-white' : 'text-brand-900'}`}>
                    {o.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Picker overlays */}
      <AvatarPickerModal
        visible={avatarOpen}
        name={profile.name}
        current={profile.avatar}
        onCancel={() => setAvatarOpen(false)}
        onConfirm={(a) => {
          updateProfile({ avatar: a });
          setAvatarOpen(false);
        }}
      />
      <StatusPickerModal
        visible={statusOpen}
        current={profile.status}
        onCancel={() => setStatusOpen(false)}
        onConfirm={(s) => {
          updateProfile({ status: s });
          setStatusOpen(false);
        }}
      />
      <TimePickerModal
        visible={quietStartOpen}
        initial={qh.start}
        onCancel={() => setQuietStartOpen(false)}
        onConfirm={(t) => {
          updateNotifications({ quietHours: { ...qh, start: t } });
          setQuietStartOpen(false);
        }}
      />
      <TimePickerModal
        visible={quietEndOpen}
        initial={qh.end}
        onCancel={() => setQuietEndOpen(false)}
        onConfirm={(t) => {
          updateNotifications({ quietHours: { ...qh, end: t } });
          setQuietEndOpen(false);
        }}
      />
    </View>
  );
}

/** Uppercase micro-header for each settings section. */
function SectionHeader({ children }: { children: string }) {
  return (
    <Text className="text-[11px] font-extrabold uppercase tracking-wider text-brand-900/70 mb-2 ml-1 mt-6">
      {children}
    </Text>
  );
}

function ToggleRow({
  icon,
  title,
  subtitle,
  value,
  onValueChange,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  value: boolean;
  onValueChange(v: boolean): void;
}) {
  return (
    <View className="flex-row items-center gap-3 py-3">
      <View className="w-9 h-9 rounded-xl bg-brand-50 items-center justify-center">
        <Icon name={icon} size={16} color={C.brand900} />
      </View>
      <View className="flex-1 pr-1">
        <Text className="text-[14px] font-bold text-slate-800">{title}</Text>
        <Text className="text-[11px] font-medium text-slate-400 mt-0.5">{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: C.brand50, true: C.brand500 }}
        thumbColor={C.white}
        accessibilityLabel={title}
      />
    </View>
  );
}
