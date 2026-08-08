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
 */
import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const env = process.env as Record<string, string | undefined>;

export const firebaseConfig = {
  apiKey: env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

/** Google OAuth client IDs (empty → Google button disabled). */
export const googleClientIds = {
  web: env.EXPO_PUBLIC_FIREBASE_WEB_CLIENT_ID ?? '',
  android: env.EXPO_PUBLIC_FIREBASE_ANDROID_CLIENT_ID ?? '',
  ios: env.EXPO_PUBLIC_FIREBASE_IOS_CLIENT_ID ?? '',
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

export const auth: Auth | null = app ? getAuth(app) : null;
export const db: Firestore | null = app ? getFirestore(app) : null;
