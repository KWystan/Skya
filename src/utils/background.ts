/**
 * Custom background image support (WEB). expo-file-system is native-only, so
 * this web build just keeps the picker's URI (a blob/data URL valid for the
 * session) — Metro resolves this file on web; native loads `background.native.ts`.
 */
import * as ImagePicker from 'expo-image-picker';

/** Open the photo library; returns the picked image URI, or null on cancel. */
export async function pickAndStoreBackground(_previous: string | null): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.85,
  });
  if (result.canceled || !result.assets[0]) return null;
  return result.assets[0].uri;
}

/** Web no-op: the picked blob URL dies with the page anyway. */
export function removeBackgroundFile(_uri: string | null): void {}
