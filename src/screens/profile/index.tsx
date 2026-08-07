/**
 * Profile & settings screen (light, minimal — keeps the app's blue brand
 * theme). A single white identity card (small gradient avatar, editable name,
 * status chip, chevron) sits on top with the sync line inside it. Below that
 * the notification toggles live in a flat, borderless list with inline
 * expansions — reminder lead-time chips appear under "Task reminders" and the
 * quiet-hours window under "Quiet hours" when those toggles are on. An
 * about/data footer closes the page. Rows are separated by subtle dividers
 * instead of card boundaries.
 */
import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useAppState } from '@/hooks/use-app-state';
import { LEAD_TIME_OPTIONS, type LeadTime } from '@/utils/settings';
import { C } from '@/utils/colors';
import { type IconName } from '@/components/icon';
import { Icon } from '@/components/icon';
import { Gradient } from '@/components/gradient';
import { AvatarPickerModal } from '@/components/avatar-picker-modal';
import { StatusPickerModal } from '@/components/status-picker-modal';
import { TimePickerModal } from '@/components/time-picker-modal';

/** Soft divider between flat settings rows. */
const DIVIDER = 'h-px bg-brand-200/30';

/** `"HH:MM"` → `"9:00 AM"` style label. */
const fmtTime = (t: string): string => {
  const [h, m] = t.split(':').map(Number);
  const ampm = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
};

export function ProfileScreen() {
  const { profile, notifications, updateProfile, updateNotifications, showToast } = useAppState();

  const [avatarOpen, setAvatarOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [quietStartOpen, setQuietStartOpen] = useState(false);
  const [quietEndOpen, setQuietEndOpen] = useState(false);

  const initial = (profile.name.trim()[0] ?? '?').toUpperCase();
  const qh = notifications.quietHours;

  return (
    <View className="flex-1">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="px-4 pb-[150px]">
        <Text className="text-[26px] font-extrabold text-slate-800 mt-4 mb-4">
          Profile &amp; settings
        </Text>

        {/* ── Identity (single unified card) ── */}
        <View className="bg-white rounded-3xl shadow-sm overflow-hidden">
          <View className="flex-row items-center gap-3 px-4 py-4">
            <Pressable
              onPress={() => setAvatarOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Change avatar"
              className="active:opacity-80"
            >
              <Gradient
                colors={[C.brand500, C.brand900]}
                className="w-14 h-14 rounded-full items-center justify-center"
              >
                {profile.avatar ? (
                  <Text className="text-white text-xl">{profile.avatar}</Text>
                ) : (
                  <Text className="text-white text-xl font-extrabold">{initial}</Text>
                )}
              </Gradient>
            </Pressable>

            <View className="flex-1 min-w-0">
              <TextInput
                value={profile.name}
                onChangeText={(t) => updateProfile({ name: t })}
                maxLength={40}
                placeholder="Your name"
                placeholderTextColor={C.slate400}
                accessibilityLabel="Display name"
                className="text-slate-800 text-lg font-bold p-0 py-0.5"
              />
              <Pressable
                onPress={() => setStatusOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Set status"
                className="self-start flex-row items-center gap-1.5 bg-brand-50 rounded-full px-2 py-0.5 mt-1.5 active:opacity-70"
              >
                <View
                  className={`w-1.5 h-1.5 rounded-full ${
                    profile.status ? 'bg-emerald-400' : 'bg-slate-400'
                  }`}
                />
                <Text className="text-xs font-semibold text-brand-900">
                  {profile.status || 'Set status'}
                </Text>
              </Pressable>
            </View>

            <Icon name="chevron-right" size={16} color={C.slate300} strokeWidth={2.4} />
          </View>

          <View className={DIVIDER} />
          <View className="flex-row items-center gap-1.5 px-4 py-3">
            <Icon name="check" size={12} color={C.emerald400} strokeWidth={3} />
            <Text className="text-xs font-medium text-slate-400">
              All changes saved · on this device only
            </Text>
          </View>
        </View>

        {/* ── Notifications (flat list with inline expansions) ── */}
        <SectionHeader>Notifications</SectionHeader>
        <ToggleRow
          icon="sun"
          title="Daily digest"
          subtitle="A morning summary of today's tasks"
          value={notifications.dailyDigest}
          onValueChange={(v) => updateNotifications({ dailyDigest: v })}
        />
        <View className={DIVIDER} />
        <ToggleRow
          icon="bell"
          title="Task reminders"
          subtitle="Remind me before a task is due"
          value={notifications.taskReminders}
          onValueChange={(v) => updateNotifications({ taskReminders: v })}
        />
        {notifications.taskReminders && (
          <>
            <View className={DIVIDER} />
            <LeadTimeRow
              value={notifications.leadTime}
              onChange={(id) => updateNotifications({ leadTime: id })}
            />
          </>
        )}
        <View className={DIVIDER} />
        <ToggleRow
          icon="repeat"
          title="Repeating-note nudges"
          subtitle="A nudge when a recurring note comes due"
          value={notifications.noteNudges}
          onValueChange={(v) => updateNotifications({ noteNudges: v })}
        />
        <View className={DIVIDER} />
        <ToggleRow
          icon="moon"
          title="Quiet hours"
          subtitle={qh.enabled ? `${fmtTime(qh.start)} – ${fmtTime(qh.end)}` : 'Silence notifications overnight'}
          value={qh.enabled}
          onValueChange={(v) => updateNotifications({ quietHours: { ...qh, enabled: v } })}
        />
        {qh.enabled && (
          <>
            <View className={DIVIDER} />
            <QuietHoursRow
              start={fmtTime(qh.start)}
              end={fmtTime(qh.end)}
              onStartPress={() => setQuietStartOpen(true)}
              onEndPress={() => setQuietEndOpen(true)}
            />
          </>
        )}

        {/* ── About (footer) ── */}
        <SectionHeader>About</SectionHeader>
        <FooterRow label="Version" value="1.0.0" />
        <View className={DIVIDER} />
        <FooterRow label="Privacy Policy" onPress={() => showToast('Coming soon')} />
        <View className={DIVIDER} />
        <FooterRow label="Terms of Service" onPress={() => showToast('Coming soon')} />

        {/* ── Data (footer) ── */}
        <SectionHeader>Data</SectionHeader>
        <FooterRow label="Export my data" onPress={() => showToast('Coming soon')} />
        <View className={DIVIDER} />
        <FooterRow label="Clear cache" onPress={() => showToast('Cache cleared ✓')} />
        <View className={DIVIDER} />
        <FooterRow label="Delete account" danger onPress={() => showToast('Prototype — nothing deleted')} />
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
    <Text className="text-[10px] font-extrabold uppercase tracking-widest text-brand-500 mb-3 mt-6">
      {children}
    </Text>
  );
}

/** A toggle row: left icon, label + subtitle, right switch. */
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
    <View className="flex-row items-center gap-3 px-4 py-3">
      <View className="w-7 items-center justify-center">
        <Icon name={icon} size={17} color={C.slate400} />
      </View>
      <View className="flex-1 pr-1">
        <Text className="text-[15px] font-medium text-slate-800">{title}</Text>
        <Text className="text-[12px] font-normal text-slate-400 mt-0.5">{subtitle}</Text>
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

/** Indented lead-time chips under "Task reminders". */
function LeadTimeRow({ value, onChange }: { value: LeadTime; onChange(id: LeadTime): void }) {
  return (
    <View className="px-4 pl-14 py-3">
      <Text className="text-[11px] font-bold text-slate-400 mb-2">Lead time</Text>
      <View className="flex-row flex-wrap gap-2">
        {LEAD_TIME_OPTIONS.map((o) => {
          const on = o.id === value;
          return (
            <Pressable
              key={o.id}
              onPress={() => onChange(o.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              className={`px-3 py-1.5 rounded-full active:scale-95 ${
                on ? 'bg-brand-500' : 'bg-brand-50'
              }`}
            >
              <Text className={`text-[11px] font-bold ${on ? 'text-white' : 'text-brand-900'}`}>
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Indented quiet-hours window under "Quiet hours". */
function QuietHoursRow({
  start,
  end,
  onStartPress,
  onEndPress,
}: {
  start: string;
  end: string;
  onStartPress(): void;
  onEndPress(): void;
}) {
  return (
    <View className="flex-row items-center gap-2 px-4 pl-14 py-3">
      <Text className="text-xs font-bold text-slate-400">From</Text>
      <TimeChip label={start} onPress={onStartPress} />
      <Text className="text-xs font-bold text-slate-400">to</Text>
      <TimeChip label={end} onPress={onEndPress} />
    </View>
  );
}

/** Small pill that opens the time picker. */
function TimeChip({ label, onPress }: { label: string; onPress(): void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Change time to ${label}`}
      className="bg-brand-50 rounded-full px-3 py-1.5 active:opacity-70"
    >
      <Text className="text-[11px] font-bold text-brand-900">{label}</Text>
    </Pressable>
  );
}

/** A footer row: label on the left, optional value/chevron on the right. */
function FooterRow({
  label,
  value,
  danger,
  onPress,
}: {
  label: string;
  value?: string;
  danger?: boolean;
  onPress?(): void;
}) {
  const body = (
    <View className="flex-row items-center justify-between px-4 py-3">
      <Text className={`text-sm font-medium ${danger ? 'text-rose-500 font-semibold' : 'text-slate-600'}`}>
        {label}
      </Text>
      <View className="flex-row items-center gap-1">
        {value ? <Text className="text-sm font-medium text-slate-400">{value}</Text> : null}
        {onPress ? <Icon name="chevron-right" size={15} color={C.slate300} strokeWidth={2.4} /> : null}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        className="active:opacity-70"
      >
        {body}
      </Pressable>
    );
  }
  return body;
}
