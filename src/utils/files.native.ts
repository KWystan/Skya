/**
 * Data files (NATIVE): "Export my data" writes the app snapshot to a JSON
 * file in the cache dir and opens the OS share sheet (expo-sharing); "Clear
 * cache" empties the cache dir (image-picker temps + old exports). Exports
 * live in the cache because they're copies — the source of truth stays in
 * SQLite. Metro resolves this file on iOS/Android; web loads `files.ts`.
 */
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { Snapshot } from './db';

const exportName = (): string =>
  `to-do-list-export-${new Date().toISOString().slice(0, 10)}.json`;

/** Write a JSON snapshot to the cache dir and share it via the share sheet. */
export async function exportData(snapshot: Snapshot): Promise<void> {
  const file = new File(Paths.cache, exportName());
  file.write(JSON.stringify({ exportedAt: new Date().toISOString(), ...snapshot }, null, 2));
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Export my data',
    });
  }
  // No share sheet (odd platform) — the file is still in the cache dir.
}

/** Empty the app cache dir and recreate it so future writes still land. */
export async function clearCache(): Promise<void> {
  const dir = new Directory(Paths.cache);
  if (dir.exists) {
    dir.delete();
    dir.create();
  }
}
