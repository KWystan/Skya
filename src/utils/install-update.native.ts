/**
 * "Install update" flow (Android only). The user picks an `.apk` file from
 * local storage; we hand its content URI to Android's package installer with
 * the read-URI grant. Android then shows its own confirmation dialog and
 * performs the install — this never bypasses the system prompt. Requires the
 * `REQUEST_INSTALL_PACKAGES` permission (added by the
 * `with-release-signing` config plugin) and the user allowing the app as an
 * install source once, the same as any sideloaded APK.
 *
 * Data is preserved because this is a normal in-place update: the new APK has
 * the same application ID and signing key, so the package installer upgrades
 * the existing install and keeps its data directory (SQLite `app.db`).
 */
import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import type { InstallUpdateResult } from './install-update';

export async function installUpdateApk(): Promise<InstallUpdateResult> {
  if (Platform.OS !== 'android') {
    return { ok: false, message: 'Install update is only available on Android.' };
  }

  try {
    const res = await DocumentPicker.getDocumentAsync({
      type: 'application/vnd.android.package-archive',
      copyToCacheDirectory: true,
    });
    if (res.canceled) return { ok: false, message: 'cancelled' };

    const asset = res.assets[0];
    // With copyToCacheDirectory the picker copies local files into our cache
    // dir, so asset.uri is a file:// path our FileProvider can serve. A
    // content:// URI would mean the source couldn't be copied (e.g. cloud
    // storage) — the installer can't read that, so ask for a local file.
    if (!asset.uri.startsWith('file://')) {
      return { ok: false, message: 'Pick an APK stored on this device (Downloads or Files).' };
    }

    const contentUri = await FileSystem.getContentUriAsync(asset.uri);
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: contentUri,
      type: 'application/vnd.android.package-archive',
      flags: 1, // Intent.FLAG_GRANT_READ_URI_PERMISSION
    });
    return { ok: true, message: '' };
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    return {
      ok: false,
      message: detail.includes('cancelled')
        ? 'cancelled'
        : 'Could not open the package installer. If this is the first install, allow "Install unknown apps" for this app in Android Settings, then try again.',
    };
  }
}
