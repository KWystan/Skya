/**
 * Firestore sync (client SDK): one document per account —
 * `users/{username} = { snapshot, updatedAt, passwordHash, createdAt }`. The
 * account doc holds the password hash (created by the auth hook) plus the full
 * data snapshot, so a single doc round-trips everything.
 *
 * Conflict policy v1: last-write-wins by `updatedAt` (whole doc). The sync
 * hook reconciles: a device that never synced pulls the account's cloud data
 * instead of clobbering it.
 *
 * Security: there is no Firebase Auth, so rules cannot verify identity —
 * the app's security model is the Firestore rules file (see firestore.rules).
 * This code never touches the Admin SDK.
 */
import { doc, getDoc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from './firebase';
import { type Snapshot } from './db';

/**
 * Set while an account deletion is in flight. Every sync write checks it, so
 * no push can recreate (`setDoc` merges) a doc the user just deleted. The
 * auth and sync hooks set/clear it around the delete.
 */
export const accountDeleting = { current: false };

export interface RemoteData {
  snapshot: Snapshot;
  /** Epoch ms of the last write (from Firestore server time). */
  updatedAt: number;
}

/**
 * Push the full snapshot to the user's data doc; returns the doc's NEW
 * server `updatedAt` (epoch ms).
 *
 * The snapshot is JSON-round-tripped to strip `undefined` field values —
 * optional task fields (mark/mood/progress/…) hold `undefined` in memory, and
 * Firestore's validator throws on any `undefined` value, which would have made
 * every push fail silently.
 */
export async function pushSnapshot(username: string, snapshot: Snapshot): Promise<number> {
  if (!db) throw new Error('Firestore is not configured');
  // A deletion is in flight — abort the write. This is the last guard: the
  // hooks already cancel pending pushes, but an in-flight write must never
  // resurrect a deleted doc.
  if (accountDeleting.current) return Date.now();
  const ref = doc(db, 'users', username);
  await setDoc(ref, {
    snapshot: JSON.parse(JSON.stringify(snapshot)),
    updatedAt: serverTimestamp(),
  }, { merge: true });
  // setDoc doesn't return the write result in the modular SDK, so read the
  // server timestamp back — syncedAt must come from the same clock Firestore
  // uses for the conflict comparison, or the device's own writes look "newer".
  const back = await getDoc(ref);
  const updatedAt = (back.data() as { updatedAt?: Timestamp } | undefined)?.updatedAt;
  return updatedAt?.toMillis?.() ?? Date.now();
}

/** Fetch the user's data doc; null when it doesn't exist (never synced). */
export async function pullSnapshot(username: string): Promise<RemoteData | null> {
  if (!db) return null;
  const snap = await getDoc(doc(db, 'users', username));
  if (!snap.exists()) return null;

  const data = snap.data() as { snapshot?: unknown; updatedAt?: Timestamp };
  const s = data.snapshot;
  if (!isSnapshot(s)) return null;

  return {
    snapshot: s,
    updatedAt: data.updatedAt?.toMillis?.() ?? Date.now(),
  };
}

/** Minimal shape guard for a remote snapshot (protects against corrupt docs).
 * Also used by "Import my data" to validate export files. */
export function isSnapshot(v: unknown): v is Snapshot {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return (
    Array.isArray(o.tasks) &&
    Array.isArray(o.notes) &&
    Array.isArray(o.templates) &&
    Array.isArray(o.customCategories) &&
    typeof o.profile === 'object' &&
    o.profile !== null &&
    typeof o.notifications === 'object' &&
    o.notifications !== null &&
    (typeof o.theme === 'string' || o.theme === undefined) &&
    (typeof o.background === 'string' || o.background === null || o.background === undefined) &&
    (o.sync === undefined || (typeof o.sync === 'object' && o.sync !== null))
  );
}
