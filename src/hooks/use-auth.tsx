/**
 * Auth context: guest → account flow, backed by Firestore documents only.
 *
 * - No Firebase Auth, no email, no OAuth. Accounts are plain Firestore docs:
 *   `users/{username} = { passwordHash, createdAt, ... }` — only a salted hash
 *   of the password is stored, never the plaintext.
 * - Signing in looks up the username document. Missing doc → create the
 *   account (first use). Existing doc → compare the stored password.
 * - The signed-in username persists in AsyncStorage so the session survives
 *   restarts; logOut clears it.
 * - Guests (not signed in) never sync — the app is 100% local until the user
 *   signs in.
 *
 * Everything is guarded by `firebaseReady` — without env config the app
 * simply stays local and `user` stays null.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { deleteDoc, deleteField, doc, getDoc, setDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db, firebaseReady } from '@/utils/firebase';
import { accountDeleting } from '@/utils/sync';

/** Where the active username is persisted across launches. */
const SESSION_KEY = 'auth.username';

export interface AuthUser {
  /** The username as typed at sign-in (display form). */
  username: string;
  /** Lowercased username — the Firestore document id. */
  key: string;
}

interface AuthValue {
  /** Signed-in user (a Firestore account); null when offline/unconfigured/guest. */
  user: AuthUser | null;
  /** True when no account is active (guest mode). */
  isGuest: boolean;
  /** Firestore configured (env present); false → UI shows the local-only state. */
  ready: boolean;
  /** Sign-in attempt in flight. */
  busy: boolean;
  /** Human-readable error from the last attempt. */
  error: string | null;
  /** Sign in or create an account with username+password. Returns error string or null. */
  signInWithUsername(username: string, password: string): Promise<string | null>;
  /** Sign out → back to guest. */
  logOut(): Promise<void>;
  /**
   * Permanently delete the account: remove the `users/{username}` doc from
   * Firestore, then sign out. Returns an error string (session kept, nothing
   * deleted) or null on success. Deleting a nonexistent doc succeeds, so a
   * stale/missing cloud doc is treated as deleted.
   */
  deleteAccount(): Promise<string | null>;
}

const AuthContext = createContext<AuthValue | null>(null);

/** Normalize a username to its Firestore document id. */
export function usernameKey(username: string): string {
  return username.trim().toLowerCase();
}

/**
 * One-way credential hash for storage — never write the plaintext password.
 * Salted with the username (the doc id): deterministic per account, and it
 * keeps identical passwords from hashing identically across users. Client-side
 * SHA-256 is hygiene, not real password security (rules are open) — its job is
 * just to keep the credential itself out of the readable doc.
 */
async function passwordHash(username: string, password: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${username}\n${password}`);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Restore the last signed-in username on launch.
  useEffect(() => {
    AsyncStorage.getItem(SESSION_KEY)
      .then((key) => {
        if (!key) return;
        setUser({ username: key, key });
      })
      .catch(() => {
        // Corrupt storage — start as guest.
      });
  }, []);

  const signInWithUsername = async (rawUsername: string, password: string): Promise<string | null> => {
    if (!firebaseReady || !db) return 'Cloud sync is not configured.';
    const username = rawUsername.trim();
    const key = usernameKey(username);
    setBusy(true);
    setError(null);
    try {
      const ref = doc(db, 'users', key);
      const snap = await getDoc(ref);
      const hash = await passwordHash(key, password);
      if (!snap.exists()) {
        // First use of this username → create the account.
        await setDoc(ref, { passwordHash: hash, createdAt: serverTimestamp() });
      } else {
        const stored = snap.data() as Record<string, unknown> | undefined;
        if (stored?.passwordHash === hash) {
          // Already this account — nothing to do.
        } else if (stored?.password === password) {
          // Pre-hash accounts store the plaintext in `password` — upgrade in
          // place on a successful match so the credential stops sitting in
          // the doc after one sign-in.
          await updateDoc(ref, { passwordHash: hash, password: deleteField() });
        } else if (!stored?.passwordHash && !stored?.password) {
          // Hash-less doc: an account that was deleted and then recreated by
          // the sync's first push. The old account is gone, so this is a
          // fresh registration — adopt it with the new credential.
          await updateDoc(ref, { passwordHash: hash });
        } else {
          return 'Incorrect password. Try again.';
        }
      }
      await AsyncStorage.setItem(SESSION_KEY, key);
      setUser({ username, key });
      return null;
    } catch (e) {
      return networkLabel(e);
    } finally {
      setBusy(false);
    }
  };

  const logOut = async (): Promise<void> => {
    await AsyncStorage.removeItem(SESSION_KEY).catch(() => {});
    setUser(null);
  };

  const deleteAccount = async (): Promise<string | null> => {
    const current = user;
    if (!current) return null;
    if (!firebaseReady || !db) return 'Cloud sync is not configured.';
    accountDeleting.current = true;
    try {
      // Sign out FIRST: the sync effect re-runs with no username and cancels
      // any pending debounced push — a push landing after the delete would
      // recreate the doc (setDoc merges). The accountDeleting flag additionally
      // blocks pulls/pushes while the delete is in flight.
      await logOut();
      // Firestore treats deleting a missing doc as a successful no-op, so a
      // stale/missing account still resolves to "deleted".
      await deleteDoc(doc(db, 'users', current.key));
    } catch (e) {
      // Cloud delete failed (offline / rules) — restore the session and keep
      // the local data so the user can retry; nothing was deleted.
      accountDeleting.current = false;
      await AsyncStorage.setItem(SESSION_KEY, current.key).catch(() => {});
      setUser(current);
      return networkLabel(e);
    }
    accountDeleting.current = false;
    return null;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isGuest: !user,
        ready: firebaseReady,
        busy,
        error,
        signInWithUsername,
        logOut,
        deleteAccount,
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

/** Friendly label for Firestore/network failures. */
function networkLabel(e: unknown): string {
  const code = (e as { code?: string }).code;
  if (code === 'permission-denied') return 'Cloud access is blocked — check the Firestore rules.';
  return 'No connection — check your network and try again.';
}
