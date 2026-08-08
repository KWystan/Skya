/**
 * Sign-in / account screen. Guests (anonymous) land here from Profile —
 * "Sign in to sync across devices". Email+password creates or signs into an
 * account. Google sign-in is frontend-only for now: the button only mounts
 * once the platform client IDs are configured in `.env`, and it owns the
 * expo-auth-session OAuth flow (token → `linkWithGoogle`).
 *
 * Success links the credential to the current anonymous session (UID never
 * changes), then this screen pops back to Profile.
 */
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Google from 'expo-auth-session/providers/google';
import { Header, Text, TextInput } from '@/components/text';
import { useAppState } from '@/hooks/use-app-state';
import { useAuth } from '@/hooks/use-auth';
import { googleClientIds } from '@/utils/firebase';
import { C } from '@/utils/colors';
import { Gradient } from '@/components/gradient';
import { Icon } from '@/components/icon';

/** Google is usable only when the client IDs for this platform are set. */
const googleReady =
  Boolean(googleClientIds.web) &&
  (Platform.OS === 'android'
    ? Boolean(googleClientIds.android)
    : Platform.OS === 'ios'
      ? Boolean(googleClientIds.ios)
      : true);

export function LoginScreen() {
  const { user, isGuest, busy, error, ready, signInWithEmail, linkWithGoogle } = useAuth();
  const { theme } = useAppState();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  // Success = a real (non-guest) account is active.
  useEffect(() => {
    if (user && !isGuest) router.back();
  }, [user, isGuest, router]);

  const submit = async () => {
    if (!email.trim() || !password) {
      setLocalError('Enter your email and password.');
      return;
    }
    setLocalError(null);
    const err = await signInWithEmail(email.trim(), password);
    if (err) setLocalError(err);
  };

  const shownError = localError ?? error;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
      <View className="flex-1" style={{ paddingTop: insets.top + 12 }}>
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

          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor={C.slate400}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            accessibilityLabel="Email"
            className="text-[15px] font-medium text-slate-800 bg-white rounded-2xl px-4 py-3.5 mt-5"
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password (min. 6 characters)"
            placeholderTextColor={C.slate400}
            secureTextEntry
            accessibilityLabel="Password"
            className="text-[15px] font-medium text-slate-800 rounded-2xl px-4 py-3.5 mt-3"
          />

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

          {googleReady && (
            <>
              <View className="flex-row items-center gap-3 my-5">
                <View className="flex-1 h-px bg-slate-200" />
                <Text className="text-[11px] font-bold text-slate-400">OR</Text>
                <View className="flex-1 h-px bg-slate-200" />
              </View>
              <GoogleSignInButton onToken={linkWithGoogle} busy={busy} />
            </>
          )}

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
 * Google OAuth button. Only mounted when the platform client IDs exist, so
 * `useIdTokenAuthRequest` can never throw "androidClientId must be defined".
 */
function GoogleSignInButton({
  onToken,
  busy,
}: {
  onToken(idToken: string): Promise<string | null>;
  busy: boolean;
}) {
  const [request, response, prompt] = Google.useIdTokenAuthRequest({
    webClientId: googleClientIds.web || undefined,
    androidClientId: googleClientIds.android || undefined,
    iosClientId: googleClientIds.ios || undefined,
  });

  useEffect(() => {
    if (response?.type === 'success' && response.params?.id_token) {
      onToken(response.params.id_token);
    }
  }, [response, onToken]);

  return (
    <Pressable
      onPress={() => prompt()}
      disabled={!request || busy}
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
      className="rounded-2xl bg-white border border-slate-200 py-3.5 flex-row items-center justify-center gap-2 active:opacity-80"
    >
      <Text className="text-[15px] font-extrabold text-slate-700">Continue with Google</Text>
    </Pressable>
  );
}
