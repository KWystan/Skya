/**
 * Data files (WEB): "Export my data" downloads a JSON snapshot; "Clear cache"
 * is a no-op — nothing is persisted on web beyond in-memory state.
 * Metro resolves this file on web; native loads `files.native.ts`.
 */
import type { Snapshot } from './db';

const exportName = (): string =>
  `to-do-list-export-${new Date().toISOString().slice(0, 10)}.json`;

/** Serialize the snapshot and trigger a browser download of the JSON file. */
export async function exportData(snapshot: Snapshot): Promise<void> {
  const payload = JSON.stringify({ exportedAt: new Date().toISOString(), ...snapshot }, null, 2);
  const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = exportName();
  a.click();
  URL.revokeObjectURL(url);
}

/** No cache directory on web — nothing to clear. */
export async function clearCache(): Promise<void> {}
