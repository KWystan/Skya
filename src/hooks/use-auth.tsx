/**
 * Auth context: guest → account flow.
 *
 * - On launch the app silently signs in an ANONYMOUS user (the "guest
 *   account") — the app is fully functional and 100% local while guest.
 * - Sign-in/sign-up with email+password LINKS the credential to the
 *   anonymous session, so the UID (and any cloud data) never changes. If the
 *   email already has an account, linking fails with EMAIL_EXISTS and we
 *   fall back to a plain sign-in.
 * - Google sign-in is frontend-only for now: the provider exposes
 *   `linkWithGoogle(idToken)` and the login screen owns the OAuth prompt
 *   (the Google button only mounts once client IDs are configured).
 * - Logout signs out — Firebase then fires an anonymous sign-in again, so
 *   the user lands back in guest mode with local data untouched.
 *
 * Everything is guarded by `firebaseReady` — without env config the app
 * simply stays local and `user` stays null.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  onAuthStateChanged,
  signInAnonymously,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  type AuthError,
  type User,
} from 'firebase/auth';
import { auth, firebaseReady } from '@/utils/firebase';

interface AuthValue {
  /** Signed-in Firebase user (anonymous guest or real account); null when offline/unconfigured. */
  user: User | null;
  /** True when signed in but still anonymous (guest mode). */
  isGuest: boolean;
  /** Auth engine ready (config present); false → UI shows the local-only state. */
  ready: boolean;
  /** Sign-in attempt in flight. */
  busy: boolean;
  /** Human-readable error from the last attempt. */
  error: string | null;
  /** Sign in / create an account with email+password. Returns error string or null. */
  signInWithEmail(email: string, password: string): Promise<string | null>;
  /** Link/sign in with a Google id token (token comes from the login screen's OAuth flow). */
  linkWithGoogle(idToken: string): Promise<string | null>;
  /** Sign out → back to anonymous guest. */
  logOut(): Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Silent guest session on launch.
  useEffect(() => {
    if (!firebaseReady || !auth) return;
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    signInAnonymously(auth).catch(() => {
      // Offline / disabled anonymous auth → stay fully local.
    });
    return unsub;
  }, []);

  const signInWithEmail = async (email: string, password: string): Promise<string | null> => {
    if (!firebaseReady || !auth) return 'Cloud sync is not configured.';
    setBusy(true);
    setError(null);
    try {
      const cur = auth.currentUser;
      if (cur?.isAnonymous) {
        try {
          await linkWithCredential(cur, EmailAuthProvider.credential(email, password));
        } catch (e) {
          const code = (e as AuthError).code;
          if (code !== 'auth/email-already-in-use') throw e;
          // Email already has an account → plain sign-in (replaces the guest session).
          await signInWithEmailAndPassword(auth, email, password);
        }
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      return null;
    } catch (e) {
      return emailErrorLabel((e as AuthError).code);
    } finally {
      setBusy(false);
    }
  };

  const linkWithGoogle = async (idToken: string): Promise<string | null> => {
    if (!firebaseReady || !auth?.currentUser) return 'Cloud sync is not configured.';
    setBusy(true);
    setError(null);
    try {
      const cred = GoogleAuthProvider.credential(idToken);
      const cur = auth.currentUser;
      await (cur.isAnonymous ? linkWithCredential(cur, cred) : signInWithCredential(auth, cred));
      return null;
    } catch (e) {
      return googleErrorLabel((e as AuthError).code);
    } finally {
      setBusy(false);
    }
  };

  const logOut = async (): Promise<void> => {
    if (!auth) return;
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isGuest: !!user?.isAnonymous,
        ready: firebaseReady,
        busy,
        error,
        signInWithEmail,
        linkWithGoogle,
        logOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}

/** Firebase auth error code → friendly label. */
function emailErrorLabel(code: string): string {
  switch (code) {
    case 'auth/invalid-email':
      return 'That email address doesn’t look right.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/wrong-password':
      return 'Incorrect password. Try again.';
    case 'auth/user-not-found':
      return 'No account found for that email — create one instead.';
    case 'auth/too-many-requests':
      return 'Too many attempts — wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'No connection — check your network and try again.';
    default:
      return code.replace('auth/', '').replace(/-/g, ' ');
  }
}

function googleErrorLabel(code: string): string {
  if (code === 'auth/account-exists-with-different-credential') {
    return 'An account already exists for this email with a different sign-in method.';
  }
  return emailErrorLabel(code);
}
