/**
 * Version info for the installed build — used by the About section so the
 * user can identify exactly which APK is installed. Purely local reads: the
 * version name and Android versionCode are baked into the native build from
 * `app.json` (`version` + `android.versionCode`), never fetched from a server.
 */
import Constants from 'expo-constants';

const cfg = Constants.expoConfig ?? ((Constants as any).manifest ?? null);

/** Version name (app.json `version`), e.g. "1.1.0". */
export const APP_VERSION: string = cfg?.version ?? '1.0.0';

/** Android numeric build code (app.json `android.versionCode`), or null. */
export const APP_BUILD_CODE: number | null =
  typeof cfg?.android?.versionCode === 'number' ? cfg.android.versionCode : null;

/** "1.1.0 (build 2)" — or just "1.1.0" when the code is unavailable. */
export const APP_DISPLAY = APP_BUILD_CODE != null ? `${APP_VERSION} (build ${APP_BUILD_CODE})` : APP_VERSION;
