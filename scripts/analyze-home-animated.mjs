#!/usr/bin/env node
/**
 * Analysis helper for `assets/home-page-animated.svg` — prints every element
 * that carries SMIL animation children (`<animateTransform>`, `<animate>`,
 * `<set>`) with its resting `transform`, its animation params (type / values /
 * keyTimes / dur / begin / repeatCount), and the animation target attributes.
 * Used to decide how to re-create the animations in Reanimated.
 *
 * Run: `node scripts/analyze-home-animated.mjs`
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(resolve(root, 'assets/home-page-animated.svg'), 'utf8');

/** Split the XML into tags and text, respecting quotes inside attributes. */
function tokenize(xml) {
  const tokens = [];
  let i = 0;
  const n = xml.length;
  while (i < n) {
    if (xml[i] === '<') {
      let j = i + 1;
      while (j < n && xml[j] !== '>') {
        if (xml[j] === '"') {
          j++;
          while (j < n && xml[j] !== '"') j++;
        }
        j++;
      }
      tokens.push(xml.slice(i, Math.min(j + 1, n)));
      i = Math.min(j + 1, n);
    } else {
      const k = xml.indexOf('<', i);
      if (k === -1) break;
      tokens.push(xml.slice(i, k));
      i = k;
    }
  }
  return tokens;
}

function parseAttrs(raw) {
  const attrs = {};
  const re = /([\w:-]+)\s*=\s*"([^"]*)"/g;
  let m;
  while ((m = re.exec(raw))) attrs[m[1]] = m[2];
  return attrs;
}

/** Build a lightweight element tree. */
function buildTree(tokens) {
  const root = { tag: '#root', attrs: {}, children: [], rawAttrs: '' };
  const stack = [root];
  for (const tok of tokens) {
    if (tok.startsWith('</')) {
      stack.pop();
    } else if (tok.startsWith('<!--') || tok.startsWith('<?')) {
      // comment / declaration — ignore
    } else if (tok.endsWith('/>') && !tok.startsWith('<svg')) {
      const m = tok.match(/^<([\w:-]+)([^>]*)\/>$/);
      if (m) {
        const node = { tag: m[1], attrs: parseAttrs(m[2]), children: [], rawAttrs: m[2] };
        stack[stack.length - 1].children.push(node);
      }
    } else {
      const m = tok.match(/^<([\w:-]+)([^>]*)>$/);
      if (m) {
        const node = { tag: m[1], attrs: parseAttrs(m[2]), children: [], rawAttrs: m[2] };
        stack[stack.length - 1].children.push(node);
        stack.push(node);
      }
    }
  }
  return root;
}

const tree = buildTree(tokenize(src));
const SMIL = new Set(['animateTransform', 'animate', 'set']);

const animated = [];
(function walk(node, path) {
  const smil = node.children.filter((c) => SMIL.has(c.tag));
  if (smil.length > 0) {
    animated.push({ node, path: [...path, node.tag], smil });
  }
  for (const c of node.children) if (!SMIL.has(c.tag)) walk(c, [...path, node.tag]);
})(tree, []);

console.log(`total elements with SMIL children: ${animated.length}\n`);

// Bucket animations by shape so we can see how many distinct timelines there are.
const sigs = {};
for (const { node, smil } of animated) {
  for (const s of smil) {
    const type = s.attrs.type ?? s.attrs.attributeName ?? '?';
    const vals = s.attrs.values ?? '';
    const dur = s.attrs.dur ?? '?';
    const begin = s.attrs.begin ?? '0s';
    const repeat = s.attrs.repeatCount ?? 'indefinite';
    const key = `${type} | ${dur} | ${begin} | ${repeat} | ${s.attrs.keyTimes ?? '-'}`;
    sigs[key] = (sigs[key] || 0) + 1;
  }
}
console.log('── distinct animation signatures (type | dur | begin | repeatCount | keyTimes) ──');
for (const [k, c] of Object.entries(sigs)) console.log(`${String(c).padStart(3)}  ${k}`);

console.log('\n── detail per animated element (first 12) ──');
for (const { node, smil } of animated.slice(0, 12)) {
  console.log(`\n<${node.tag}${node.rawAttrs ? ` ${node.rawAttrs}` : ''}>`);
  for (const s of smil) {
    console.log(
      `   ${s.tag}: type=${s.attrs.type ?? s.attrs.attributeName ?? '-'} values="${(s.attrs.values ?? '').slice(0, 120)}" dur=${s.attrs.dur} begin=${s.attrs.begin} repeat=${s.attrs.repeatCount} keyTimes=${s.attrs.keyTimes}`,
    );
  }
}

// The heart draw-on: report every <set>/<animate attributeName="d"> value count.
const dSets = [];
(function walk2(node) {
  if (node.tag === 'path') {
    for (const c of node.children) {
      if (c.tag === 'set' || c.tag === 'animate') {
        if ((c.attrs.attributeName ?? c.attrs.attributeName) === 'd') {
          dSets.push({ pathD: node.attrs.d?.slice(0, 60), set: c });
        }
      }
    }
  }
  for (const c of node.children) walk2(c);
})(tree);
console.log(`\n── paths animated by <set>/<animate attributeName="d">: ${dSets.length} ──`);
for (const ds of dSets) {
  const s = ds.set;
  const vals = (s.attrs.values ?? '').split(';');
  const d0 = (vals[0] ?? s.attrs.to ?? '').trim();
  const dl = vals[vals.length - 1] ?? '';
  console.log(`  d start: "${d0.slice(0, 70)}"  ... final: "${dl.slice(0, 50)}"  (${vals.length} keyframes)`);
}
