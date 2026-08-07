/**
 * Embeds the free Flaticon SVGs from assets/icons/flaticon/*.svg into
 * src/utils/flaticon-icons.generated.ts so the app renders them via SvgXml.
 *
 * Usage:  node scripts/embed-flaticon.mjs
 *
 * Keep `FILE_TO_EMOJI` in sync with FLATICON_CATALOG in src/utils/flaticon.ts.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS_DIR = join(ROOT, 'assets', 'icons', 'flaticon');
const OUT_FILE = join(ROOT, 'src', 'utils', 'flaticon-icons.generated.ts');

/** filename (without extension) -> emoji it replaces. */
const FILE_TO_EMOJI = {
  sun: '☀️',
  meditation: '🧘',
  'water-drop': '💧',
  books: '📚',
  running: '🏃',
  plant: '🌿',
  pill: '💊',
  target: '🎯',
  dumbbell: '🏋️',
  briefcase: '💼',
  brain: '🧠',
  laptop: '💻',
  chat: '💬',
};

const files = readdirSync(ASSETS_DIR).filter((f) => f.toLowerCase().endsWith('.svg'));

const entries = [];
const missing = [];
for (const name of Object.keys(FILE_TO_EMOJI)) {
  const f = files.find((x) => x.toLowerCase() === `${name}.svg`);
  if (!f) {
    missing.push(`${name}.svg`);
    continue;
  }
  const raw = readFileSync(join(ASSETS_DIR, f), 'utf8').replace(/^\uFEFF/, '');
  // Escape for a TS template literal (backticks and ${ sequences).
  const escaped = raw.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
  entries.push(`  '${FILE_TO_EMOJI[name]}': \`${escaped}\`,`);
}

const body = `/**
 * GENERATED FILE — do not edit by hand.
 *
 * Maps each event emoji to the SVG source of its free Flaticon icon.
 * Regenerate with:  node scripts/embed-flaticon.mjs
 * (reads assets/icons/flaticon/*.svg)
 */
export const XML_BY_EMOJI: Record<string, string> = {
${entries.length ? entries.join('\n') : ''}
};
`;

writeFileSync(OUT_FILE, body, 'utf8');
console.log(`embedded ${entries.length} icon(s) -> ${OUT_FILE}`);
if (missing.length) console.log(`not found (still falling back to emoji): ${missing.join(', ')}`);
