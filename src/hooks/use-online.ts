/**
 * Connectivity hook. Returns `true`/`false` once NetInfo reports, and stays
 * `null` (unknown) until then — callers treat `null` as online so a slow
 * first report never blocks a sign-in or first sync.
 *
 * NetInfo also fires the listener on connectivity REGAIN, so a component that
 * re-runs on this value (e.g. the sync hook's pull/push effects) retries the
 * moment the network comes back.
 */
import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';

export function useOnline(): boolean | null {
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      setOnline(state.isConnected ?? null);
    });
    // Prime with a fetch so the value lands before the first listener tick.
    NetInfo.fetch()
      .then((state) => setOnline(state.isConnected ?? null))
      .catch(() => {});
    return unsub;
  }, []);

  return online;
}
