/**
 * Base (web) no-op for the "Install update" flow. Metro resolves the real
 * implementation in `install-update.native.ts` on iOS/Android; this module is
 * what web imports, so the picker/intent-launcher modules never enter the web
 * bundle. The profile row that calls it is Android-only anyway.
 */
export interface InstallUpdateResult {
  ok: boolean;
  message: string;
}

/** Web no-op — there is no Android package installer here. */
export async function installUpdateApk(): Promise<InstallUpdateResult> {
  return { ok: false, message: 'Install update is only available on Android.' };
}
