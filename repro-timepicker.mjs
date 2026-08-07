// Throwaway repro driver: serves the web export, drives it in headless Chrome
// via CDP, opens the New-task sheet -> Time picker, taps AM/PM and a preset,
// and reports any page exception / console error.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon' };

const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(__dirname, 'dist', p === '/' ? 'index.html' : p);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(8090, '127.0.0.1', r));
console.log('[server] dist on 8090');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profile = path.join(os.tmpdir(), 'chrome-cdp-' + Date.now());
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=9222', `--user-data-dir=${profile}`,
  '--no-sandbox', '--disable-gpu', '--window-size=390,844', 'http://127.0.0.1:8090/',
], { stdio: 'ignore' });

let target;
for (let i = 0; i < 80; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
    target = list.find((t) => t.type === 'page' && t.url.includes('8090'));
    if (target) break;
  } catch { /* not up yet */ }
  await new Promise((r) => setTimeout(r, 500));
}
if (!target) { console.log('[fatal] no chrome target'); process.exit(1); }
console.log('[target]', target.url);

const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const pageEvents = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id) { const p = pending.get(msg.id); if (p) { pending.delete(msg.id); p(msg); } }
  else pageEvents.push(msg);
};
await new Promise((r) => (ws.onopen = r));

const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.error) return { __error: String(r.error) };
  if (r.result && r.result.exceptionDetails) return { __exception: r.result.exceptionDetails.text + (r.result.exceptionDetails.exception?.description ? ' :: ' + r.result.exceptionDetails.exception.description : '') };
  return r.result?.result?.value;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await wait(7000);

const clickBy = async (sel, label) => {
  const r = await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(sel)});
    if (!el) return 'MISSING';
    el.click();
    return 'CLICKED';
  })()`);
  console.log(`[click] ${label} (${sel}) -> ${r}`);
  await wait(600);
};
const clickButtonByText = async (text) => {
  const r = await evaluate(`(() => {
    const el = [...document.querySelectorAll('[role="button"]')].find(b => b.innerText.trim() === ${JSON.stringify(text)});
    if (!el) return 'MISSING';
    el.click();
    return 'CLICKED';
  })()`);
  console.log(`[click] "${text}" -> ${r}`);
  await wait(600);
};
const dumpButtons = async (tag) => {
  const out = await evaluate(`JSON.stringify([...document.querySelectorAll('[role="button"]')].map(b => ({ t: b.innerText.trim().slice(0, 20), label: b.getAttribute('aria-label') })).filter(x => x.t || x.label))`);
  console.log(`[${tag}] buttons:`, out);
};

console.log('=== BODY TEXT (first 800) ===');
console.log((await evaluate('document.body.innerText.slice(0, 800)')).slice(0, 800));
await dumpButtons('home');

await clickBy('[aria-label="Add task"]', 'add task (+ opens sheet)');
await dumpButtons('sheet');

await clickBy('[aria-label="Set a time"]', 'time row');
await wait(900);
await dumpButtons('timepicker');

await clickButtonByText('PM');
await clickButtonByText('AM');
await clickButtonByText('12:00 PM');
await clickButtonByText('8:00 AM');

// close any dialogs and settle
await wait(800);

console.log('\n=== PAGE EVENTS (exceptions / console errors) ===');
let printed = 0;
for (const ev of pageEvents) {
  const m = ev.method;
  if (m === 'Runtime.exceptionThrown') {
    const d = ev.params.exceptionDetails;
    console.log('[EXCEPTION]', d.text, d.exception?.description ?? '');
    printed++;
  } else if (m === 'Runtime.consoleAPICalled') {
    const type = ev.params.type;
    if (type === 'error' || type === 'assert') {
      const text = (ev.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
      console.log('[console.' + type + ']', text);
      printed++;
    }
  } else if (m === 'Log.entryAdded' && ev.params.entry.level === 'error') {
    console.log('[log.error]', ev.params.entry.text);
    printed++;
  }
}
console.log(printed === 0 ? '(no page exceptions/errors captured)' : `(${printed} captured)`);

try { chrome.kill(); } catch {}
try { server.close(); } catch {}
process.exit(0);
