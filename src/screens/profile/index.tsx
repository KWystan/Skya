/**
 * Profile & settings screen (light, minimal — keeps the app's blue brand
 * theme). A single identity card (small gradient avatar, editable name) sits
 * on top with the sync line inside it, followed by the guest/account card.
 * Below that the notification toggles live in a flat, borderless list with
 * inline expansions — reminder lead-time chips appear under "Task reminders"
 * and the quiet-hours window under "Quiet hours" when those toggles are on.
 * An about/data footer closes the page.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Image, Linking, Modal, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Header, Text, TextInput } from '@/components/text';
import { useAppState } from '@/hooks/use-app-state';
import { useAuth } from '@/hooks/use-auth';
import { useOnline } from '@/hooks/use-online';
import { useSyncControl } from '@/hooks/use-sync';
import {
  DEFAULT_NOTIFICATIONS,
  DEFAULT_PROFILE,
  DEFAULT_SYNC,
  DEFAULT_THEME,
  LEAD_TIME_OPTIONS,
  type LeadTime,
} from '@/utils/settings';
import { getPermissionStatus } from '@/utils/notifications';
import { APP_DISPLAY } from '@/utils/app-info';
import { installUpdateApk } from '@/utils/install-update';
import { C } from '@/utils/colors';
import { hexA, THEME_IDS, THEMES } from '@/utils/theme';
import { type IconName } from '@/components/icon';
import { Icon } from '@/components/icon';
import { pickAndStoreBackground, removeBackgroundFile } from '@/utils/background';
import { exportData, clearCache, pickImportFile } from '@/utils/files';
import { isSnapshot } from '@/utils/sync';
import { BACKGROUND_PRESETS, backgroundSource, isPreset } from '@/utils/background-presets';
import { AvatarPickerModal } from '@/components/avatar-picker-modal';
import { TimePickerModal } from '@/components/time-picker-modal';

/** Soft divider between flat settings rows. */
function Divider() {
  const { theme } = useAppState();
  return <View className="h-px" style={{ backgroundColor: hexA(theme.border, 0.3) }} />;
}

/**
 * Card container for a settings group — the flat transparent rows blend into a
 * custom background photo, so each section sits on the theme card fill. The
 * optional `title` renders as the card's header (dark slate, never theme-blue).
 */
function SettingsCard({ title, children }: { title?: string; children: ReactNode }) {
  const { theme } = useAppState();
  return (
    <View
      className="rounded-3xl shadow-sm mb-4 border"
      style={{ backgroundColor: theme.card, borderColor: hexA(theme.border, 0.4) }}
    >
      {title && (
        <View className="flex-row items-center gap-2 px-4 pt-4 pb-1">
          <View className="w-1 h-3.5 rounded-full" style={{ backgroundColor: theme.primary }} />
          <Header className="text-[12px] font-extrabold uppercase tracking-widest text-slate-800">
            {title}
          </Header>
        </View>
      )}
      {children}
    </View>
  );
}

/** `"HH:MM"` → `"9:00 AM"` style label. */
const fmtTime = (t: string): string => {
  const [h, m] = t.split(':').map(Number);
  const ampm = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
};

export function ProfileScreen() {
  const { tasks, notes, templates, customCategories, profile, notifications, background, themeId, updateProfile, updateNotifications, showToast, theme, syncMeta, syncError, replaceAll } = useAppState();
  const { user, isGuest, logOut, deleteAccount, ready } = useAuth();
  const online = useOnline();
  const router = useRouter();

  // Honest sync status: the persisted syncedAt is the LAST successful sync,
  // so it must not be presented as "synced now" while offline or with edits
  // still waiting to push.
  const offline = online === false;
  const syncIcon: IconName = !ready || offline ? 'alert-triangle' : syncError ? 'alert-triangle' : syncMeta.dirty ? 'clock' : 'check';
  const syncColor = !ready ? C.slate400 : offline || syncError ? C.rose500 : syncMeta.dirty ? C.amber500 : C.emerald400;
  const syncLabel = !ready
    ? 'Cloud sync not configured — local only'
    : offline
      ? 'Offline — will sync when back online'
      : syncError
        ? `Sync problem: ${syncError}`
        : syncMeta.dirty
          ? 'Changes waiting to sync…'
          : syncMeta.syncedAt
            ? `Synced to cloud · ${new Date(syncMeta.syncedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
            : 'Syncing…';

  const [avatarOpen, setAvatarOpen] = useState(false);
  const [quietStartOpen, setQuietStartOpen] = useState(false);
  const [quietEndOpen, setQuietEndOpen] = useState(false);
  const [syncInfoOpen, setSyncInfoOpen] = useState(false);
  const [permission, setPermission] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    getPermissionStatus().then(setPermission);
  }, []);

  // Permanently delete the account: remove the Firestore doc, sign out, and
  // wipe every local slice — a full factory reset back to a fresh guest. The
  // background photo file is deleted too so nothing of the account survives.
  const confirmDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    removeBackgroundFile(background);
    const err = await deleteAccount();
    if (err) {
      setDeleting(false);
      setDeleteOpen(false);
      showToast(err);
      return;
    }
    replaceAll({
      tasks: [],
      notes: [],
      templates: [],
      customCategories: [],
      profile: DEFAULT_PROFILE,
      notifications: DEFAULT_NOTIFICATIONS,
      theme: DEFAULT_THEME,
      background: null,
      sync: DEFAULT_SYNC,
    });
    setDeleting(false);
    setDeleteOpen(false);
    showToast('Account deleted');
  };

  // "Export my data": dump the full snapshot to JSON and open the share sheet.
  const [exporting, setExporting] = useState(false);
  const onExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportData({
        tasks,
        notes,
        templates,
        customCategories,
        profile,
        notifications,
        theme: themeId,
        background,
        sync: syncMeta,
      });
      showToast('Export ready — check the share sheet 📤');
    } catch {
      showToast('Export failed — try again');
    } finally {
      setExporting(false);
    }
  };

  // "Clear cache": empty the temp dir (picker temps + old exports).
  const onClearCache = async () => {
    await clearCache();
    showToast('Cache cleared');
  };

  // "Import my data": pick a JSON export, validate it, and adopt it as the
  // local snapshot. Sync bookkeeping is reset (a stale syncedAt from another
  // device must not fool the conflict check) and a custom background photo
  // path from another device is dropped (the file won't exist here) — the
  // bundled presets survive.
  const [importing, setImporting] = useState(false);
  const onImport = async () => {
    if (importing) return;
    setImporting(true);
    try {
      const raw = JSON.parse(await pickImportFile()) as unknown;
      if (!isSnapshot(raw)) throw new Error('invalid snapshot');
      const s = { ...raw, sync: DEFAULT_SYNC };
      replaceAll({
        ...s,
        background: s.background && !isPreset(s.background) ? null : s.background,
      });
      showToast('Data imported ✓');
    } catch {
      showToast('Import failed — pick a valid export file');
    } finally {
      setImporting(false);
    }
  };

  // "Install update": pick an APK on this device and hand it to Android's
  // package installer (a normal in-place update — same app ID + signing key
  // keeps all local data). Android-only; the row is hidden elsewhere.
  const onInstallUpdate = async () => {
    if (installing) return;
    setInstalling(true);
    const res = await installUpdateApk();
    setInstalling(false);
    if (res.ok) return;
    if (res.message !== 'cancelled') showToast(res.message);
  };

  // Guest state: empty name → "G" initial + "Guest" placeholder, never a
  // hardcoded person. Signed-in users fall back to their username's initial
  // so a logged-in account never reads as "Guest".
  const nameEmpty = !profile.name.trim();
  const initial = (profile.name.trim()[0] ?? (isGuest ? 'G' : user?.username?.[0] ?? 'G')).toUpperCase();
  const qh = notifications.quietHours;

  return (
    <View className="flex-1">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="px-4 pb-[150px]">
        {/* ── Identity (hero card) — the screen title lives inside the card so
            it stays readable on a custom background photo. ── */}
        <View
          className="rounded-3xl shadow-sm border mt-4 mb-4"
          style={{ backgroundColor: theme.card, borderColor: hexA(theme.border, 0.4) }}
        >
          <Header className="text-[26px] font-extrabold text-slate-800 px-4 pt-4">
            Profile &amp; settings
          </Header>
          <View className="flex-row items-center gap-4 px-4 py-4">
            <Pressable
              onPress={() => setAvatarOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Change avatar"
              className="active:opacity-80"
            >
              <View className="relative">
                {/* Airy avatar: light tinted circle + outline user icon — not a
                    solid gradient blob. Emoji/initial show when set. */}
                <View
                  className="w-16 h-16 rounded-full items-center justify-center border-2"
                  style={{
                    backgroundColor: hexA(theme.primary, 0.08),
                    borderColor: hexA(theme.primary, 0.3),
                  }}
                >
                  {profile.avatar ? (
                    <Text className="text-2xl" style={{ color: theme.textAccent }}>{profile.avatar}</Text>
                  ) : profile.name.trim() ? (
                    <Text className="text-2xl font-extrabold" style={{ color: theme.textAccent }}>{initial}</Text>
                  ) : (
                    <Icon name="user" size={26} color={theme.textSoft} strokeWidth={2} />
                  )}
                </View>
                {/* Edit hint badge */}
                <View
                  className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full items-center justify-center border-2"
                  style={{ backgroundColor: theme.card, borderColor: theme.card }}
                >
                  <Icon name="edit" size={10} color={theme.textSoft} strokeWidth={2.6} />
                </View>
              </View>
            </Pressable>

            <View className="flex-1 min-w-0">
              {isGuest ? (
                <>
                  <TextInput
                    value={profile.name}
                    onChangeText={(t) => updateProfile({ name: t })}
                    maxLength={40}
                    placeholder={nameEmpty ? 'Guest' : 'Your name'}
                    placeholderTextColor={C.slate400}
                    accessibilityLabel="Personal label"
                    className="text-slate-800 text-xl font-bold p-0 py-0.5"
                  />
                  <Text className="text-[10px] font-semibold text-slate-400 mt-0.5" numberOfLines={1}>
                    Guest · your data stays on this device
                  </Text>
                </>
              ) : (
                <>
                  <Text className="text-slate-800 text-xl font-bold" numberOfLines={1}>
                    {user?.username ?? 'Signed in'}
                  </Text>
                  <Text className="text-[10px] font-semibold text-slate-400 mt-0.5" numberOfLines={1}>
                    Account · synced to the cloud
                  </Text>
                </>
              )}
            </View>
          </View>

          <Divider />

          {/* ── Account — merged into the identity card. ── */}
          {!user || isGuest ? (
            <Pressable
              onPress={() => router.push('/login')}
              accessibilityRole="button"
              accessibilityLabel="Sign in to sync across devices"
              className="flex-row items-center gap-3 px-4 py-3 active:opacity-70"
            >
              <View className="w-9 h-9 rounded-full items-center justify-center" style={{ backgroundColor: theme.surface }}>
                <Icon name="user" size={17} color={theme.textSoft} strokeWidth={2.2} />
              </View>
              <View className="flex-1 min-w-0">
                <Text className="text-[14px] font-extrabold text-slate-800">Sign in to sync across devices</Text>
                <Text className="text-[11px] font-semibold text-slate-400 mt-0.5">
                  Guest — your data stays on this device
                </Text>
              </View>
              <Icon name="chevron-right" size={15} color={C.slate300} strokeWidth={2.4} />
            </Pressable>
          ) : (
            <>
              <View className="flex-row items-center gap-3 px-4 py-3">
                <View className="w-9 h-9 rounded-full items-center justify-center" style={{ backgroundColor: theme.surface }}>
                  <Icon name={syncIcon} size={16} color={syncColor} strokeWidth={3} />
                </View>
                <View className="flex-1 min-w-0">
                  <View className="flex-row items-center gap-1.5">
                    <Text className="text-[13px] font-extrabold text-slate-800">
                      Cloud sync
                    </Text>
                    <Pressable
                      onPress={() => setSyncInfoOpen(true)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel="What does Cloud sync do?"
                      className="w-5 h-5 rounded-full items-center justify-center active:scale-90"
                      style={{ backgroundColor: hexA(theme.border, 0.35) }}
                    >
                      <Icon name="info" size={11} color={C.slate500} strokeWidth={2.6} />
                    </Pressable>
                  </View>
                  <Text className="text-[11px] font-semibold text-slate-400 mt-0.5">
                    {syncLabel}
                  </Text>
                </View>
              </View>
              <Divider />
              <SyncNowRow />
              <Divider />
              <FooterRow label="Sign out" danger onPress={() => logOut()} />
            </>
          )}

          <Divider />
          <View className="flex-row items-center gap-1.5 px-4 py-3">
            <Icon
              name="check"
              size={12}
              color={!isGuest && syncMeta.dirty ? C.amber500 : C.emerald400}
              strokeWidth={3}
            />
            <Text className="text-xs font-medium text-slate-400">
              {isGuest
                ? 'All changes saved · on this device only'
                : syncMeta.dirty
                  ? 'Unsaved changes · waiting to sync'
                  : 'All changes saved · synced to cloud'}
            </Text>
          </View>
        </View>

        {/* ── Notifications (card list with inline expansions) ── */}
        <SettingsCard title="Notifications">
          <ToggleRow
            icon="sun"
            title="Daily digest"
            subtitle="A morning summary of today's tasks"
            info={{
              title: 'Daily digest',
              body: 'When turned on, one digest notification fires every morning at 5:00 AM with a quick summary of the day ahead. If you have a schedule at 5:00 AM or earlier, it fires 2 hours before your earliest task instead — the briefing always lands ahead of the day’s first commitment.',
            }}
            value={notifications.dailyDigest}
            onValueChange={(v) => updateNotifications({ dailyDigest: v })}
          />
          <Divider />
          <ToggleRow
            icon="bell"
            title="Task reminders"
            subtitle="Remind me before a task is due"
            info={{
              title: 'Task reminders',
              body: 'When turned on, every timed task fires a reminder before it starts — at the lead time you choose below (e.g. 15 min, 1 hour, or the day before). Completed occurrences are skipped.',
            }}
            value={notifications.taskReminders}
            onValueChange={(v) => updateNotifications({ taskReminders: v })}
          />
          {notifications.taskReminders && (
            <>
              <Divider />
              <LeadTimeRow
                value={notifications.leadTime}
                onChange={(id) => updateNotifications({ leadTime: id })}
              />
            </>
          )}
          <Divider />
          <ToggleRow
            icon="repeat"
            title="Repeating-note nudges"
            subtitle="A nudge when a recurring note comes due"
            info={{
              title: 'Repeating-note nudges',
              body: 'When turned on, your recurring routines (daily, weekdays, weekends, custom days) get a gentle notification at their scheduled time, so a habit is never missed.',
            }}
            value={notifications.noteNudges}
            onValueChange={(v) => updateNotifications({ noteNudges: v })}
          />
          <Divider />
          <ToggleRow
            icon="moon"
            title="Quiet hours"
            subtitle={qh.enabled ? `${fmtTime(qh.start)} – ${fmtTime(qh.end)}` : 'Silence notifications overnight'}
            info={{
              title: 'Quiet hours',
              body: 'When turned on, reminders falling inside this window are skipped instead of delivered — so overnight silence is guaranteed, no matter what’s scheduled.',
            }}
            value={qh.enabled}
            onValueChange={(v) => updateNotifications({ quietHours: { ...qh, enabled: v } })}
          />
          {qh.enabled && (
            <>
              <Divider />
              <QuietHoursRow
                start={fmtTime(qh.start)}
                end={fmtTime(qh.end)}
                onStartPress={() => setQuietStartOpen(true)}
                onEndPress={() => setQuietEndOpen(true)}
              />
            </>
          )}
          <Divider />
          <FooterRow
            label="Notification permission"
            value={permission === 'granted' ? 'Allowed' : permission === 'undetermined' ? 'Ask on enable' : 'Blocked'}
            danger={permission === 'denied'}
            onPress={() => Linking.openSettings()}
          />
        </SettingsCard>

        {/* ── Theme (switcher) ── */}
        <SettingsCard title="Theme">
          <ThemeRow />
          <Divider />
          <BackgroundRow />
        </SettingsCard>

        {/* ── About (footer) ── */}
        <SettingsCard title="About">
          <FooterRow label="Version" value={APP_DISPLAY} />
          <Divider />
          {Platform.OS === 'android' && (
            <>
              <FooterRow
                label="Install update"
                value={installing ? '…' : undefined}
                onPress={onInstallUpdate}
              />
              <Divider />
            </>
          )}
          <FooterRow label="Privacy Policy" onPress={() => router.push('/privacy')} />
          <Divider />
          <FooterRow label="Terms of Service" onPress={() => router.push('/terms')} />
        </SettingsCard>

        {/* ── Data (footer) ── */}
        <SettingsCard title="Data">
          <FooterRow label="Export my data" value={exporting ? '…' : undefined} onPress={onExport} />
          <Divider />
          <FooterRow label="Import my data" value={importing ? '…' : undefined} onPress={onImport} />
          <Divider />
          <FooterRow label="Clear cache" onPress={onClearCache} />
          <Divider />
          <FooterRow label="Delete account" danger onPress={() => setDeleteOpen(true)} />
        </SettingsCard>
      </ScrollView>

      {/* Picker overlays */}
      <AvatarPickerModal
        visible={avatarOpen}
        name={isGuest ? profile.name : (user?.username ?? profile.name)}
        current={profile.avatar}
        onCancel={() => setAvatarOpen(false)}
        onConfirm={(a) => {
          updateProfile({ avatar: a });
          setAvatarOpen(false);
        }}
      />
      <FeatureInfoModal
        visible={syncInfoOpen}
        title="Cloud sync"
        body={
          'Your tasks, notes and settings are saved to your account in the cloud. ' +
          'Changes on this device are pushed to your account, and changes made on ' +
          'other devices are pulled here — so the same plan is everywhere. ' +
          'While offline, changes are saved on this device and sync automatically ' +
          'once you are back online.'
        }
        onClose={() => setSyncInfoOpen(false)}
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
      <DeleteAccountModal
        visible={deleteOpen}
        busy={deleting}
        username={user && !isGuest ? user.username : undefined}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
      />
    </View>
  );
}

/** Theme switcher — a row of round swatches; tapping applies the theme instantly. */
function ThemeRow() {
  const { themeId, setTheme } = useAppState();
  return (
    <View className="flex-row justify-between px-4 py-1">
      {THEME_IDS.map((id) => {
        const t = THEMES[id];
        const on = themeId === id;
        return (
          <Pressable
            key={id}
            onPress={() => setTheme(id)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            className="items-center gap-1.5 py-2 active:scale-95"
          >
            <View
              className="w-12 h-12 rounded-full border-2 items-center justify-center shadow-sm"
              style={{ backgroundColor: t.swatch, borderColor: on ? t.primary : hexA(t.swatch, 0.6) }}
            >
              {on && <Icon name="check" size={20} color={t.primary} strokeWidth={3} />}
            </View>
            <Text className={`text-[11px] font-bold ${on ? 'text-slate-800' : 'text-slate-500'}`}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Custom background image: tap the row to pick a photo, pick a bundled
 * preset below, or remove everything (back to the plain themed background). */
function BackgroundRow() {
  const { background, setBackground, showToast, theme } = useAppState();
  const [busy, setBusy] = useState(false);
  const preview = backgroundSource(background);

  const pick = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const uri = await pickAndStoreBackground(background);
      if (uri) {
        setBackground(uri);
        showToast('Background set 🎨');
      }
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    // Presets are bundled assets — only the user-picked photo is a file to delete.
    if (background && !isPreset(background)) removeBackgroundFile(background);
    setBackground(null);
    showToast('Background removed');
  };

  return (
    <View className="px-4 py-3">
      <Pressable
        onPress={pick}
        accessibilityRole="button"
        accessibilityLabel="Choose background image"
        className={`flex-row items-center gap-3 active:opacity-70 ${busy ? 'opacity-60' : ''}`}
      >
        <View className="w-7 items-center justify-center">
          <Icon name="camera" size={17} color={C.slate400} />
        </View>
        <View className="flex-1 pr-1">
          <Text className="text-[15px] font-medium text-slate-800">Background image</Text>
          <Text className="text-[12px] font-normal text-slate-400 mt-0.5">
            {background ? 'A photo is set behind the app' : 'Set a photo behind the app'}
          </Text>
        </View>
        {background ? (
          preview ? <Image source={preview} className="w-11 h-11 rounded-xl" /> : null
        ) : (
          <Icon name="chevron-right" size={15} color={C.slate300} strokeWidth={2.4} />
        )}
      </Pressable>

      {/* Bundled pre-made backgrounds — plain theme stays the default. */}
      <View className="mt-4">
        <Header className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-2">
          Pre-made backgrounds
        </Header>
        <View className="flex-row gap-3">
          {BACKGROUND_PRESETS.map((p) => {
            const on = background === p.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => {
                  setBackground(p.id);
                  showToast(`Background set · ${p.label} 🎨`);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Use ${p.label} background`}
                accessibilityState={{ selected: on }}
                className="items-center gap-1 active:scale-95"
              >
                <Image
                  source={p.source}
                  className="w-16 h-16 rounded-2xl"
                  style={{
                    borderWidth: 2,
                    borderColor: on ? theme.primary : 'transparent',
                    opacity: on ? 1 : 0.85,
                  }}
                />
                <Header className={`text-[9px] font-bold ${on ? 'text-slate-800' : 'text-slate-400'}`}>
                  {p.label}
                </Header>
              </Pressable>
            );
          })}
        </View>
      </View>

      {background && (
        <Pressable
          onPress={remove}
          accessibilityRole="button"
          accessibilityLabel="Remove background image"
          className="self-end flex-row items-center gap-1 px-2 py-1.5 mt-2 active:opacity-70"
        >
          <Icon name="trash" size={13} color={C.rose500} strokeWidth={2.2} />
          <Text className="text-xs font-medium text-rose-500">Remove</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Destructive confirm for "Delete account": warns what is permanently
 * removed (cloud account + all local data), disables itself while the
 * Firestore delete is in flight, and shows the failure on retry. */
function DeleteAccountModal({
  visible,
  busy,
  username,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  busy: boolean;
  username?: string;
  onCancel(): void;
  onConfirm(): void;
}) {
  const { theme } = useAppState();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={busy ? undefined : onCancel} statusBarTranslucent>
      <View className="flex-1 items-center justify-center bg-black/40 px-8">
        <Pressable className="absolute inset-0" onPress={busy ? undefined : onCancel} accessibilityLabel="Close" />
        <View
          className="w-full max-w-[320px] rounded-3xl border shadow-sm px-5 py-5"
          style={{ backgroundColor: theme.card, borderColor: hexA(theme.border, 0.6) }}
        >
          <View className="flex-row items-center gap-2 mb-2">
            <View className="w-7 h-7 rounded-full items-center justify-center" style={{ backgroundColor: hexA(C.rose500, 0.12) }}>
              <Icon name="trash" size={14} color={C.rose500} strokeWidth={2.6} />
            </View>
            <Header className="flex-1 text-[16px] font-extrabold text-slate-800">Delete account?</Header>
          </View>
          <Text className="text-[13px] font-medium text-slate-600 leading-[20px]">
            {username ? (
              <>
                <Text className="font-bold text-slate-800">{username}</Text> and every task, note,
                template and setting will be permanently deleted — this cannot be undone.
              </>
            ) : (
              'Every task, note, template and setting on this device will be permanently deleted — this cannot be undone.'
            )}
          </Text>
          <View className="flex-row gap-2.5 mt-4">
            <Pressable
              onPress={onCancel}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="Keep my account"
              className="flex-1 py-2.5 rounded-full items-center active:scale-[.98]"
              style={{ backgroundColor: theme.surface }}
            >
              <Text className="text-[13px] font-extrabold text-slate-600">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="Permanently delete account"
              className="flex-1 py-2.5 rounded-full items-center active:scale-[.98]"
              style={{ backgroundColor: C.rose500, opacity: busy ? 0.6 : 1 }}
            >
              <Text className="text-[13px] font-extrabold text-white">
                {busy ? 'Deleting…' : 'Delete'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** A toggle row: left icon, label + subtitle, info button, right switch. */
function ToggleRow({
  icon,
  title,
  subtitle,
  info,
  value,
  onValueChange,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  /** When set, an "i" button opens a modal explaining the feature. */
  info?: { title: string; body: string };
  value: boolean;
  onValueChange(v: boolean): void;
}) {
  const { theme } = useAppState();
  const [infoOpen, setInfoOpen] = useState(false);
  return (
    <View className="flex-row items-center gap-3 px-4 py-3">
      <View className="w-7 items-center justify-center">
        <Icon name={icon} size={17} color={C.slate400} />
      </View>
      <View className="flex-1 pr-1">
        <View className="flex-row items-center gap-1.5">
          <Text className="text-[15px] font-medium text-slate-800">{title}</Text>
          {info && (
            <Pressable
              onPress={() => setInfoOpen(true)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`What does ${title} do?`}
              className="w-5 h-5 rounded-full items-center justify-center active:scale-90"
              style={{ backgroundColor: hexA(theme.border, 0.35) }}
            >
              <Icon name="info" size={11} color={C.slate500} strokeWidth={2.6} />
            </Pressable>
          )}
        </View>
        <Text className="text-[12px] font-normal text-slate-400 mt-0.5">{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: theme.surface, true: theme.primary }}
        thumbColor={C.white}
        accessibilityLabel={title}
      />

      {info && (
        <FeatureInfoModal
          visible={infoOpen}
          title={info.title}
          body={info.body}
          onClose={() => setInfoOpen(false)}
        />
      )}
    </View>
  );
}

/** Small centered modal explaining what a notification feature does. */
function FeatureInfoModal({
  visible,
  title,
  body,
  onClose,
}: {
  visible: boolean;
  title: string;
  body: string;
  onClose(): void;
}) {
  const { theme } = useAppState();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 items-center justify-center bg-black/40 px-8">
        <Pressable className="absolute inset-0" onPress={onClose} accessibilityLabel="Close" />
        <View
          className="w-full max-w-[320px] rounded-3xl border shadow-sm px-5 py-5"
          style={{ backgroundColor: theme.card, borderColor: hexA(theme.border, 0.6) }}
        >
          <View className="flex-row items-center gap-2 mb-2">
            <View
              className="w-7 h-7 rounded-full items-center justify-center"
              style={{ backgroundColor: hexA(theme.primary, 0.12) }}
            >
              <Icon name="info" size={14} color={theme.primary} strokeWidth={2.6} />
            </View>
            <Header className="flex-1 text-[16px] font-extrabold text-slate-800">{title}</Header>
          </View>
          <Text className="text-[13px] font-medium text-slate-600 leading-[20px]">{body}</Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Got it"
            className="mt-4 w-full py-2.5 rounded-full items-center active:scale-[.98]"
            style={{ backgroundColor: theme.primary }}
          >
            <Text className="text-[13px] font-extrabold" style={{ color: theme.onPrimary }}>
              Got it
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

/** Lead time under "Task reminders" — a dropdown: label + current value +
 * chevron on the row; tapping expands a list of options with a check on the
 * selected one. */
function LeadTimeRow({ value, onChange }: { value: LeadTime; onChange(id: LeadTime): void }) {
  const { theme } = useAppState();
  const [open, setOpen] = useState(false);
  const current = LEAD_TIME_OPTIONS.find((o) => o.id === value);

  return (
    <View className="px-4 pl-14 py-3">
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel="Lead time"
        className="flex-row items-center justify-between active:opacity-70"
      >
        <Text className="text-[11px] font-bold text-slate-400">Lead time</Text>
        <View className="flex-row items-center gap-1.5">
          <Text className="text-xs font-bold" style={{ color: theme.textAccent }}>
            {current?.label ?? value}
          </Text>
          <Icon
            name={open ? 'chevron-up' : 'chevron-down'}
            size={14}
            color={C.slate400}
            strokeWidth={2.4}
          />
        </View>
      </Pressable>

      {open && (
        <View className="mt-2 rounded-2xl overflow-hidden" style={{ backgroundColor: theme.surface }}>
          {LEAD_TIME_OPTIONS.map((o, i) => {
            const on = o.id === value;
            return (
              <Pressable
                key={o.id}
                onPress={() => {
                  onChange(o.id);
                  setOpen(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                className="flex-row items-center justify-between px-3 py-2.5"
                style={
                  i > 0 ? { borderTopWidth: 1, borderTopColor: hexA(theme.border, 0.3) } : undefined
                }
              >
                <Text
                  className={`text-[13px] ${on ? 'font-bold' : 'font-normal'}`}
                  style={{ color: on ? theme.primary : theme.textAccent }}
                >
                  {o.label}
                </Text>
                {on && <Icon name="check" size={14} color={theme.primary} strokeWidth={3} />}
              </Pressable>
            );
          })}
        </View>
      )}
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
  const { theme } = useAppState();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Change time to ${label}`}
      className="rounded-full px-3 py-1.5 active:opacity-70"
      style={{ backgroundColor: theme.surface }}
    >
      <Header className="text-[11px] font-bold" style={{ color: theme.textAccent }}>{label}</Header>
    </Pressable>
  );
}

/**
 * Manual sync row in the account card. "Sync now" normally; "Retry sync" after
 * a failed push/pull (the failure text itself sits in the status line above).
 * Disabled while a sync is in flight or the device is offline.
 */
function SyncNowRow() {
  const { theme, syncError } = useAppState();
  const { forceSync, syncing } = useSyncControl();
  const online = useOnline();
  const [infoOpen, setInfoOpen] = useState(false);
  const busy = syncing || online === false;
  const label = syncing
    ? 'Syncing…'
    : online === false
      ? 'Sync now'
      : syncError
        ? 'Retry sync'
        : 'Sync now';
  const subtitle = syncing
    ? 'Making sure everything is up to date…'
    : online === false
      ? "Offline — will sync when you're back online"
      : syncError
        ? 'Last attempt failed — tap to try again'
        : 'Keeps this device and your others on the same plan';
  const icon: IconName = syncing ? 'clock' : 'refresh-cw';
  const color = syncing ? C.amber500 : online === false ? C.slate300 : syncError ? C.rose500 : C.slate400;

  return (
    <Pressable
      onPress={forceSync}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy }}
      className="flex-row items-center gap-3 px-4 py-3 active:opacity-70"
      style={busy ? { opacity: 0.6 } : undefined}
    >
      <View className="w-9 h-9 rounded-full items-center justify-center" style={{ backgroundColor: theme.surface }}>
        <Icon name={icon} size={16} color={color} strokeWidth={2.6} />
      </View>
      <View className="flex-1 min-w-0">
        <View className="flex-row items-center gap-1.5">
          <Text className="text-[14px] font-extrabold text-slate-800">{label}</Text>
          <Pressable
            onPress={() => setInfoOpen(true)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="What does Sync now do?"
            className="w-5 h-5 rounded-full items-center justify-center active:scale-90"
            style={{ backgroundColor: hexA(theme.border, 0.35) }}
          >
            <Icon name="info" size={11} color={C.slate500} strokeWidth={2.6} />
          </Pressable>
        </View>
        <Text className="text-[11px] font-semibold text-slate-400 mt-0.5">{subtitle}</Text>
      </View>

      <FeatureInfoModal
        visible={infoOpen}
        title="Sync now"
        body={
          'Your plan is usually kept in sync automatically — when you make ' +
          'changes, and whenever you open the app. Tapping this just does it ' +
          'on the spot: it grabs any changes you made on your other devices, ' +
          'and sends yours up to your account, so every device shows the same ' +
          'day.'
        }
        onClose={() => setInfoOpen(false)}
      />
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
        {value ? <Header className="text-sm font-medium text-slate-400">{value}</Header> : null}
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
