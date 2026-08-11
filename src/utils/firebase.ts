/**
 * Firebase client init (JS SDK — pure JS, works in Expo Go).
 *
 * All values come from EXPO_PUBLIC_* env vars (`.env`, gitignored). If the
 * API key is missing the app stays fully local — every auth/sync call is
 * guarded by `firebaseReady`.
 *
 * NOTE: this is the CLIENT config (public by design). The Firebase Admin SDK
 * service-account key must never be bundled in the app — it grants full
 * database access and bypasses all security rules.
 *
 * There is NO Firebase Auth here: accounts are plain Firestore documents
 * keyed by username (`users/{username}`), so this module only initializes
 * Firestore.
 *
 * Emulator wiring (QA/dev only): set `EXPO_PUBLIC_FIREBASE_EMULATOR=1` to
 * point the SDK at the local Firestore emulator instead of the live project.
 * Host defaults to `10.0.2.2` (Android emulator → host loopback); a real
 * device uses `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST=localhost` plus
 * `adb reverse tcp:8080 tcp:8080`. Inert when unset — live Firestore is
 * unchanged.
 */
import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';

const env = process.env as Record<string, string | undefined>;

export const firebaseConfig = {
  apiKey: env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

/** True when the client is configured; otherwise the app runs 100% local. */
export const firebaseReady = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let app: FirebaseApp | null = null;
try {
  if (firebaseReady) {
    app = getApps()[0] ?? initializeApp(firebaseConfig);
  }
} catch {
  app = null; // A broken config must never crash the app — stay local.
}

export const db: Firestore | null = app ? getFirestore(app) : null;

// QA/dev emulator hook: env-gated so production builds never touch it.
// `EXPO_PUBLIC_FIREBASE_EMULATOR=1` routes the SDK to the local emulator;
// the host/port defaults target the Android emulator, overridable for a
// real device via `adb reverse` + `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST=localhost`.
const useEmulator = env.EXPO_PUBLIC_FIREBASE_EMULATOR === '1' || env.EXPO_PUBLIC_FIREBASE_EMULATOR === 'true';
if (db && useEmulator) {
  connectFirestoreEmulator(db, env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST ?? '10.0.2.2', Number(env.EXPO_PUBLIC_FIREBASE_EMULATOR_PORT ?? 8080));
}
