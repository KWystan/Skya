/**
 * Sync coordinator, mounted once inside the app tree.
 *
 * Model: one Firestore doc per account (`users/{username} = { passwordHash,
 * snapshot, updatedAt }`), whole-doc last-write-wins by `updatedAt`. Both
 * `syncedAt` and `dirty` are server-time / persisted in the snapshot's
 * `sync` meta, so the same comparison works across restarts.
 *
 * - Connectivity: nothing touches the network while offline (`online ===
 *   false`). A connectivity regain re-runs both the pull and the push effects,
 *   so edits made offline (persisted to SQLite with `dirty` set) sync once the
 *   internet is back — no user action needed.
 * - Pull: once per username/foreground/regain. No remote doc → push local
 *   (first sync). Remote newer + no unsynced local edits → adopt the remote.
 *   Remote newer + unsynced edits → push local first (never destroy work).
 *   Remote same-or-older + nothing unsynced → no-op (an own just-pushed doc
 *   is never re-adopted). A snapshot reference change mid-pull counts as
 *   "unsynced" so an edit committed while the pull is in flight is never
 *   clobbered by an adopt.
 * - Push: any real local change sets the persisted `dirty` flag and debounces
 *   a full-snapshot push; success clears it and stores the SERVER timestamp.
 *   The first run per username only records a baseline — a mount or sign-in
 *   is not mistaken for an edit, so a fresh device adopts the account's cloud
 *   data instead of clobbering it.
 *
 * Guests never sync — the app is 100% local until the user signs in.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useAuth } from './use-auth';
import { useAppState } from './use-app-state';
import { useOnline } from './use-online';
import { accountDeleting, pullSnapshot, pushSnapshot } from '@/utils/sync';
import { db } from '@/utils/firebase';
import type { Snapshot } from '@/utils/db';

/** Human-readable label for a Firestore/network sync failure. */
function syncErrorLabel(e: unknown): string {
  const code = (e as { code?: string }).code;
  if (code === 'permission-denied') return 'Cloud access is blocked — check the Firestore rules.';
  if (code === 'unavailable' || code === 'deadline-exceeded' || code === 'not-found') {
    return 'No internet — changes will sync when back online.';
  }
  const msg = (e as Error | undefined)?.message;
  if (msg && msg !== '[object Object]') return msg.slice(0, 90);
  return 'Cloud sync failed — will retry automatically.';
}

export function useSync() {
  const { user, isGuest } = useAuth();
  const {
    tasks, notes, templates, customCategories, profile, notifications, themeId, background,
    syncMeta, setSyncMeta, setSyncError, replaceAll,
  } = useAppState();
  const online = useOnline();
  /** `false` = definitely offline; `null`/`true` are treated as online. */
  const isOffline = online === false;

  const username = user && !isGuest ? user.key : null;

  // Synchronous mirror of the signed-in username — async handlers (a pull or
  // push in flight when the user signs out or deletes the account) must not
  // land their result afterward.
  const userRef = useRef(username);
  userRef.current = username;

  // Latest slices + sync meta for async handlers (avoids stale closures).
  const snap = useRef<Snapshot>({
    tasks, notes, templates, customCategories, profile, notifications,
    theme: themeId, background, sync: syncMeta,
  });
  snap.current = {
    tasks, notes, templates, customCategories, profile, notifications,
    theme: themeId, background, sync: syncMeta,
  };
  // Synchronous mirror of the persisted `dirty` flag — the state version lags
  // one render behind, and the pull/change effects need it immediately.
  const dirtyRef = useRef(syncMeta.dirty);
  dirtyRef.current = syncMeta.dirty;

  const pulling = useRef(false);
  /** True while a local change is OUR OWN adopt (replaceAll), not a user edit. */
  const ourWrite = useRef(false);
  /** Username the change-detector baseline was established for. */
  const baselineUser = useRef<string | null>(null);
  /** Serialized data deps from the last accounted-for render. */
  const lastKey = useRef('');
  /** Handle of the pending debounced push. */
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Bumped on foreground so the pull effect re-runs (multi-device refresh). */
  const [retryTick, setRetryTick] = useState(0);
  /** True while a pull attempt is in flight (drives the "Sync now" row). */
  const [syncing, setSyncing] = useState(false);

  /** Manual "Sync now": re-runs the pull and re-arms any dirty push. */
  const forceSync = useCallback(() => setRetryTick((t) => t + 1), []);

  // Pull / first-sync. Re-runs on username change, connectivity regain
  // (isOffline flips), foreground, and a manual forceSync; gated so nothing
  // hits the network while offline.
  useEffect(() => {
    if (!username || !db || isOffline || pulling.current || accountDeleting.current) return;
    pulling.current = true;
    setSyncing(true);
    setSyncError(null); // a fresh attempt clears the previous failure
    (async () => {
      // Serialized data as of the render this pull started. Compared against
      // the LATEST render's data at resolve — NOT the snapshot object, which
      // is fresh every render: an object compare would flag any unrelated
      // re-render (NetInfo, toast) as "unsynced" and a fresh device would
      // clobber the remote instead of adopting it.
      const beforeKey = JSON.stringify([tasks, notes, templates, customCategories, profile, notifications, themeId, background]);
      try {
        const remote = await pullSnapshot(username);
        // Dropped when the user signed out (or a deletion started) mid-pull:
        // adopting the remote now would resurrect deleted account data into
        // local state (and re-marking it as synced would hide the problem).
        if (accountDeleting.current || userRef.current !== username) return;
        const localT = snap.current.sync.syncedAt ?? 0;
        // An edit committed mid-pull (its dirty set via effect, not yet
        // flushed) is caught by the serialized-key change.
        const hasUnsynced =
          dirtyRef.current ||
          snap.current.sync.dirty ||
          JSON.stringify([
            snap.current.tasks, snap.current.notes, snap.current.templates,
            snap.current.customCategories, snap.current.profile, snap.current.notifications,
            snap.current.theme, snap.current.background,
          ]) !== beforeKey;

        if (!remote) {
          // No cloud data yet → first sync: push local.
          const t = await pushSnapshot(username, snap.current);
          dirtyRef.current = false;
          setSyncMeta({ syncedAt: t, dirty: false });
        } else if (remote.updatedAt > localT) {
          // Remote is newer.
          if (hasUnsynced) {
            // Local edits were never pushed — local wins the whole-doc race.
            const t = await pushSnapshot(username, snap.current);
            dirtyRef.current = false;
            setSyncMeta({ syncedAt: t, dirty: false });
          } else {
            ourWrite.current = true;
            replaceAll(remote.snapshot);
            setSyncMeta({ syncedAt: remote.updatedAt, dirty: false });
          }
        } else if (hasUnsynced) {
          // Remote same-or-older but we have unsynced edits → push them.
          const t = await pushSnapshot(username, snap.current);
          dirtyRef.current = false;
          setSyncMeta({ syncedAt: t, dirty: false });
        }
        // else: remote <= localT and nothing unsynced — already in sync.
        // Deliberately no-op: adopting our own just-pushed doc would echo.
      } catch (e) {
        // Offline / rules not deployed / transient — the reconnect and
        // foreground triggers below retry. Surfaced so a failing sync is
        // diagnosable instead of looking like "data was never saved".
        console.warn('[sync] pull failed:', e);
        setSyncError(syncErrorLabel(e));
      } finally {
        pulling.current = false;
        setSyncing(false);
      }
    })();
  }, [username, isOffline, retryTick, replaceAll, setSyncMeta]);

  // Local-change detection + debounced push. The baseline/user split means a
  // mount or sign-in is not treated as an edit (a fresh device must adopt,
  // not clobber); any later data-dep change marks `dirty` and schedules a push.
  useEffect(() => {
    // Debounce + stale-account guard: drop any push still pending from the
    // previous run (previous edit, or a different signed-in account).
    if (pushTimer.current) {
      clearTimeout(pushTimer.current);
      pushTimer.current = null;
    }
    // Our own adopt (replaceAll) — record the new baseline, not an edit.
    if (ourWrite.current) {
      ourWrite.current = false;
      lastKey.current = JSON.stringify([tasks, notes, templates, customCategories, profile, notifications, themeId, background]);
      return;
    }

    // An account deletion is in flight — freeze the baseline/dirty bookkeeping
    // and never schedule a push (it would recreate the just-deleted doc).
    if (accountDeleting.current) return;

    const key = JSON.stringify([tasks, notes, templates, customCategories, profile, notifications, themeId, background]);
    if (baselineUser.current !== username) {
      // First run for this account: baseline only.
      baselineUser.current = username;
      lastKey.current = key;
      return;
    }
    if (lastKey.current !== key) {
      // A real local change → mark dirty (persists to SQLite, so offline edits
      // survive a restart) and push below.
      lastKey.current = key;
      dirtyRef.current = true;
      setSyncMeta({ syncedAt: snap.current.sync.syncedAt, dirty: true });
    }

    // (Re)schedule a push whenever there is unsynced work. Also reached via
    // the reconnect/foreground deps below, so a failed offline push retries
    // without needing another user edit.
    if (!username || !db || isOffline || !dirtyRef.current) return;
    pushTimer.current = setTimeout(async () => {
      pushTimer.current = null;
      if (!dirtyRef.current) return; // the pull already synced it
      try {
        const t = await pushSnapshot(username, snap.current);
        if (accountDeleting.current) return; // account deleted mid-push — don't touch meta
        dirtyRef.current = false;
        setSyncMeta({ syncedAt: t, dirty: false });
        setSyncError(null);
      } catch (e) {
        // Offline — stays dirty; the reconnect/foreground re-runs retry.
        console.warn('[sync] push failed:', e);
        setSyncError(syncErrorLabel(e));
      }
    }, 800);
  }, [username, isOffline, retryTick, tasks, notes, templates, customCategories, profile, notifications, themeId, background, setSyncMeta]);

  // Foreground re-check: pull again so changes made on another device appear
  // without a full restart (reconciliation is last-write-wins, so safe).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || !username) return;
      setRetryTick((t) => t + 1); // re-runs pull + re-arms any dirty push
    });
    return () => sub.remove();
  }, [username]);

  // Clear a pending push on unmount so it can't fire for a stale account.
  useEffect(
    () => () => {
      if (pushTimer.current) clearTimeout(pushTimer.current);
    },
    [],
  );

  return { forceSync, syncing };
}

/** Public handle for components that need to prod the sync lifecycle. */
export interface SyncControl {
  /** Manually re-run a pull and re-arm any dirty push ("Sync now"). */
  forceSync(): void;
  /** True while a pull attempt is in flight. */
  syncing: boolean;
}

const SyncControlContext = createContext<SyncControl | null>(null);

/**
 * Mount point — runs the sync lifecycle and exposes `forceSync`/`syncing` to
 * its subtree. MUST sit below <AuthProvider> + <AppStateProvider> and wrap the
 * screens (the profile screen's "Sync now" row reads the control).
 */
export function SyncProvider({ children }: { children: ReactNode }) {
  const { forceSync, syncing } = useSync();
  const value = useMemo<SyncControl>(() => ({ forceSync, syncing }), [forceSync, syncing]);
  return <SyncControlContext.Provider value={value}>{children}</SyncControlContext.Provider>;
}

export function useSyncControl(): SyncControl {
  const ctx = useContext(SyncControlContext);
  if (!ctx) throw new Error('useSyncControl must be used within <SyncProvider>');
  return ctx;
}
