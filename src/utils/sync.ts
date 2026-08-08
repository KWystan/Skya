/**
 * Firestore sync (client SDK): one document per user —
 * `users/{uid}/data = { snapshot, updatedAt }`. The snapshot mirrors the
 * local SQLite Snapshot shape, so a full push/pull round-trips everything.
 *
 * Conflict policy v1: last-write-wins by `updatedAt` (whole doc). The sync
 * hook reconciles: a device that never synced pulls the account's cloud data
 * instead of clobbering it.
 *
 * Security: Firestore rules must restrict every path to `request.auth.uid`
 * (see firestore.rules). This code never touches the Admin SDK.
 */
import { doc, getDoc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from './firebase';
import { type Snapshot } from './db';

export interface RemoteData {
  snapshot: Snapshot;
  /** Epoch ms of the last write (from Firestore server time). */
  updatedAt: number;
}

/** Push the full snapshot to the user's data doc. */
export async function pushSnapshot(uid: string, snapshot: Snapshot): Promise<void> {
  if (!db) throw new Error('Firestore is not configured');
  await setDoc(doc(db, 'users', uid, 'data'), {
    snapshot,
    updatedAt: serverTimestamp(),
  });
}

/** Fetch the user's data doc; null when it doesn't exist (never synced). */
export async function pullSnapshot(uid: string): Promise<RemoteData | null> {
  if (!db) return null;
  const snap = await getDoc(doc(db, 'users', uid, 'data'));
  if (!snap.exists()) return null;

  const data = snap.data() as { snapshot?: unknown; updatedAt?: Timestamp };
  const s = data.snapshot;
  if (!isSnapshot(s)) return null;

  return {
    snapshot: s,
    updatedAt: data.updatedAt?.toMillis?.() ?? Date.now(),
  };
}

/** Minimal shape guard for a remote snapshot (protects against corrupt docs). */
function isSnapshot(v: unknown): v is Snapshot {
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
