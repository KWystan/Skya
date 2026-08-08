/**
 * Custom background image support (NATIVE). Picks a photo from the library
 * and copies it out of the picker's cache into the app's document directory
 * (safe from cache eviction), so only the stable `file://` path is persisted
 * in SQLite. Metro resolves this file on iOS/Android; web loads `background.ts`.
 */
import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

/**
 * Open the photo library and store the result as `bg-<timestamp><ext>` in the
 * documents dir. The previous file (if any) is deleted best-effort. Returns
 * the stored URI, or null when the user cancels / copying fails.
 */
export async function pickAndStoreBackground(previous: string | null): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.85,
  });
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];

  try {
    const ext = (asset.fileName ? Paths.extname(asset.fileName) : '') || '.jpg';
    const dest = new File(Paths.document, `bg-${Date.now()}${ext}`);
    new File(asset.uri).copy(dest);
    removeBackgroundFile(previous);
    return dest.uri;
  } catch {
    return null;
  }
}

/** Delete a stored background file, ignoring failures. */
export function removeBackgroundFile(uri: string | null): void {
  if (!uri) return;
  try {
    new File(uri).delete();
  } catch {
    // Best-effort cleanup — a stale file is harmless.
  }
}
