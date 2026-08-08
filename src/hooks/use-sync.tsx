/**
 * Sync coordinator, mounted once inside the app tree:
 *
 * - Pull: when a REAL (non-guest) user is signed in, reconcile once per uid:
 *   no remote doc → push local; remote newer than our last sync → replace
 *   local with remote (`replaceAll`); otherwise push local. A device that
 *   never synced pulls the account's data instead of clobbering it.
 * - Push: every local change (debounced) pushes the full snapshot.
 *
 * Guests (anonymous) never sync — the app is 100% local until the user
 * signs in. Offline failures are swallowed; the next change/launch retries.
 */
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from './use-auth';
import { useAppState } from './use-app-state';
import { pullSnapshot, pushSnapshot } from '@/utils/sync';
import type { Snapshot } from '@/utils/db';

export function useSync() {
  const { user, isGuest } = useAuth();
  const {
    tasks, notes, templates, customCategories, profile, notifications, themeId, background,
    syncMeta, setSyncMeta, replaceAll,
  } = useAppState();

  const uid = user && !isGuest ? user.uid : null;

  // Latest slices for async handlers (avoids stale closures).
  const snap = useRef<Snapshot>({
    tasks, notes, templates, customCategories, profile, notifications,
    theme: themeId, background, sync: syncMeta,
  });
  snap.current = {
    tasks, notes, templates, customCategories, profile, notifications,
    theme: themeId, background, sync: syncMeta,
  };

  const pulledFor = useRef<string | null>(null);
  const pulling = useRef(false);
  /** Bumped on foreground so the pull effect re-runs (multi-device refresh). */
  const [foregroundTick, setForegroundTick] = useState(0);

  // Pull / first-sync once per uid (on launch + when the user signs in).
  useEffect(() => {
    if (!uid || pulling.current || pulledFor.current === uid) return;
    pulledFor.current = uid;
    pulling.current = true;
    (async () => {
      try {
        const remote = await pullSnapshot(uid);
        const localT = snap.current.sync.syncedAt ?? 0;
        if (!remote) {
          await pushSnapshot(uid, snap.current);
          setSyncMeta({ syncedAt: Date.now() });
        } else if (remote.updatedAt > localT) {
          replaceAll(remote.snapshot);
          setSyncMeta({ syncedAt: remote.updatedAt });
        } else {
          await pushSnapshot(uid, snap.current);
          setSyncMeta({ syncedAt: Date.now() });
        }
      } catch {
        // Offline / rules not deployed yet — retry on next change or launch.
      } finally {
        pulling.current = false;
      }
    })();
  }, [uid, foregroundTick, replaceAll, setSyncMeta]);

  // Debounced push on every local change (only while a real account is active).
  useEffect(() => {
    if (!uid) return;
    const t = setTimeout(async () => {
      try {
        await pushSnapshot(uid, snap.current);
        setSyncMeta({ syncedAt: Date.now() });
      } catch {
        // Offline — nothing to do; the next change retries.
      }
    }, 800);
    return () => clearTimeout(t);
  }, [tasks, notes, templates, customCategories, profile, notifications, themeId, background, uid, setSyncMeta]);

  // Foreground re-check: pull again so changes made on another device appear
  // without a full restart (reconciliation is last-write-wins, so safe).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || !uid) return;
      setForegroundTick((t) => t + 1); // re-runs the pull effect
    });
    return () => sub.remove();
  }, [uid]);
}

/** Mount point — renders nothing, just runs the sync lifecycle. */
export function CloudSync() {
  useSync();
  return null;
}
