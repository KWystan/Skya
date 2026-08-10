/**
 * Sign-in / account screen. Guests (anonymous) land here from Profile —
 * "Sign in to sync across devices". A free-form username + password creates
 * or signs into an account. The password field shows a live strength
 * checklist as you type.
 *
 * Success stores the session locally and pops back to Profile; the sync hook
 * then pulls or pushes that account's snapshot.
 */
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, Text, TextInput } from '@/components/text';
import { useAppState } from '@/hooks/use-app-state';
import { useAuth } from '@/hooks/use-auth';
import { useOnline } from '@/hooks/use-online';
import { C } from '@/utils/colors';
import { hexA } from '@/utils/theme';
import { Gradient } from '@/components/gradient';
import { Icon } from '@/components/icon';

/** Free-form username: 3–30 chars, letters/numbers/dots/dashes/underscores. */
const USERNAME_RE = /^[A-Za-z0-9._-]{3,30}$/;

/** Password strength rules — each shows a live ✓/✗ in the checklist. */
const PASSWORD_RULES = [
  { label: 'At least 8 characters', ok: (p: string) => p.length >= 8 },
  { label: 'One uppercase letter (A–Z)', ok: (p: string) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter (a–z)', ok: (p: string) => /[a-z]/.test(p) },
  { label: 'One number (0–9)', ok: (p: string) => /[0-9]/.test(p) },
  { label: 'One special character (!@#$%…)', ok: (p: string) => /[^A-Za-z0-9]/.test(p) },
] as const;

/** Strong-password regex used for the final submit gate. */
const PASSWORD_RE = /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$/;

export function LoginScreen() {
  const { user, isGuest, busy, error, ready, signInWithUsername } = useAuth();
  const { theme } = useAppState();
  const online = useOnline();
  const offline = online === false;
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const usernameOk = USERNAME_RE.test(username.trim());
  const passwordOk = PASSWORD_RE.test(password);

  // Success = a real (non-guest) account is active.
  useEffect(() => {
    if (user && !isGuest) router.back();
  }, [user, isGuest, router]);

  const submit = async () => {
    if (offline) {
      setLocalError('No internet connection — sign-in needs to be online. Check your connection and try again.');
      return;
    }
    if (!usernameOk) {
      setLocalError('Username needs 3–30 characters — letters, numbers, dots, dashes or underscores only.');
      return;
    }
    if (!passwordOk) {
      setLocalError('Password must pass every check below.');
      return;
    }
    setLocalError(null);
    const err = await signInWithUsername(username.trim(), password);
    if (err) setLocalError(err);
  };

  const shownError = localError ?? error;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
      {/* Solid card background — same as the create-task sheet. */}
      <View className="flex-1" style={{ paddingTop: insets.top + 12, backgroundColor: theme.card }}>
        {/* Header */}
        <View className="flex-row items-center px-4 pb-2">
          <Pressable
            onPress={() => router.back()}
            className="w-9 h-9 items-center justify-center active:opacity-70"
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Icon name="chevron-left" size={24} color={C.slate700} strokeWidth={2.6} />
          </Pressable>
          <Header className="flex-1 text-[18px] font-extrabold text-slate-800 px-2" numberOfLines={1}>
            Sign in
          </Header>
        </View>

        <ScrollView
          contentContainerClassName="px-4 pb-10"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Header className="text-[26px] font-extrabold text-slate-800 mt-4">Your data, everywhere ☁️</Header>
          <Text className="text-[13px] font-semibold text-slate-400 mt-1 leading-[19px]">
            Sign in to sync your tasks, notes and settings across devices. While
            you're signed out, everything stays on this device.
          </Text>

          {!ready && (
            <View className="rounded-2xl p-3 mt-5 bg-amber-100">
              <Text className="text-[12px] font-bold text-amber-800">
                Cloud sync isn't configured on this build — you can still use the app fully offline.
              </Text>
            </View>
          )}

          {offline && (
            <View className="rounded-2xl p-3 mt-5 bg-rose-100">
              <Text className="text-[12px] font-bold text-rose-600">
                You're offline — signing in needs an internet connection. Reconnect and try again.
              </Text>
            </View>
          )}

          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder="Username"
            placeholderTextColor={C.slate400}
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Username"
            className="text-[15px] font-medium text-slate-800 rounded-2xl px-4 py-3.5 mt-5"
            style={{ backgroundColor: theme.surface, borderWidth: 1, borderColor: hexA(theme.border, 0.5) }}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor={C.slate400}
            secureTextEntry
            accessibilityLabel="Password"
            className="text-[15px] font-medium text-slate-800 rounded-2xl px-4 py-3.5 mt-3"
            style={{ backgroundColor: theme.surface, borderWidth: 1, borderColor: hexA(theme.border, 0.5) }}
          />

          {password.length > 0 && <PasswordChecklist password={password} />}

          {shownError && (
            <Text className="text-[12px] font-bold text-rose-500 mt-3">{shownError}</Text>
          )}

          <Pressable
            onPress={submit}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Sign in or create account"
            className="rounded-2xl overflow-hidden mt-5 active:scale-[.98]"
          >
            <Gradient colors={theme.primaryGradient} className="py-3.5 items-center">
              <Text className="text-[15px] font-extrabold" style={{ color: theme.gradientText }}>
                {busy ? 'Working…' : 'Sign in / create account'}
              </Text>
            </Gradient>
          </Pressable>

          <Text className="text-center text-[11px] font-semibold text-slate-400 mt-6 leading-[17px]">
            Guest mode is always available — your data stays on this device
            until you sign in.
          </Text>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

/**
 * Live password-format notifier: each rule flips to a green ✓ the moment it
 * passes, so the user always knows whether the password is strong enough.
 */
function PasswordChecklist({ password }: { password: string }) {
  const { theme } = useAppState();
  const allOk = PASSWORD_RULES.every((r) => r.ok(password));
  return (
    <View
      className="rounded-2xl px-4 py-3 mt-3"
      style={{
        backgroundColor: theme.surface,
        borderWidth: 1,
        borderColor: allOk ? C.emerald400 : hexA(theme.border, 0.5),
      }}
    >
      <Text className="text-[11px] font-extrabold uppercase tracking-wide" style={{ color: allOk ? C.emerald400 : C.slate400 }}>
        {allOk ? 'Strong password — looks good' : 'Password needs'}
      </Text>
      {PASSWORD_RULES.map((r) => {
        const ok = r.ok(password);
        return (
          <View key={r.label} className="flex-row items-center gap-2 mt-1.5">
            <Icon
              name={ok ? 'check' : 'close'}
              size={11}
              color={ok ? C.emerald400 : C.slate400}
              strokeWidth={3}
            />
            <Text
              className="text-[12px] font-semibold"
              style={{ color: ok ? C.slate700 : C.slate400, textDecorationLine: ok ? 'line-through' : 'none' }}
            >
              {r.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
