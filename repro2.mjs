// Throwaway: verify AM/PM + preset clicks actually change state in the web build.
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

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profile = path.join(os.tmpdir(), 'chrome-cdp-' + Date.now());
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=9222', `--user-data-dir=${profile}`,
  '--no-sandbox', '--disable-gpu', '--window-size=390,844', 'http://127.0.0.1:8090/',
], { stdio: 'ignore' });

let target;
for (let i = 0; i < 80; i++) {
  try { const l = await (await fetch('http://127.0.0.1:9222/json/list')).json(); target = l.find((t) => t.type === 'page' && t.url.includes('8090')); if (target) break; } catch {}
  await new Promise((r) => setTimeout(r, 500));
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0; const pending = new Map(); const events = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id) { const p = pending.get(m.id); if (p) { pending.delete(m.id); p(m); } } else events.push(m); };
await new Promise((r) => (ws.onopen = r));
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return 'EXC: ' + (r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text); return r.result?.result?.value; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await send('Runtime.enable'); await send('Log.enable');
await wait(7000);
const click = async (sel) => { await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (el) el.click(); })()`); await wait(500); };
const clickText = async (t) => { await evaluate(`(() => { const el = [...document.querySelectorAll('[role="button"]')].find(b => b.innerText.trim() === ${JSON.stringify(t)}); if (el) el.click(); })()`); await wait(500); };
const state = async (tag) => {
  const hour = await evaluate(`document.querySelector('input[aria-label="Hour"]')?.value`);
  const minute = await evaluate(`document.querySelector('input[aria-label="Minute"]')?.value`);
  const sel = await evaluate(`JSON.stringify([...document.querySelectorAll('[role="button"]')].filter(b => /brand/.test(b.className)).map(b => b.innerText.trim().slice(0, 20)).slice(0, 8))`);
  console.log(`[${tag}] hour=${hour} min=${minute} brandActive=${sel}`);
};
await click('[aria-label="Add task"]'); await wait(700);
await click('[aria-label="Set a time"]'); await wait(900);
await state('open');
await clickText('PM'); await state('after PM');
await clickText('AM'); await state('after AM');
await clickText('12:00 PM'); await state('after 12:00PM preset');
await clickText('8:00 AM'); await state('after 8:00AM preset');
const errs = events.filter(e => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') || (e.method === 'Log.entryAdded' && e.params.entry.level === 'error'));
console.log('error events:', errs.length);
for (const e of errs) console.log(JSON.stringify(e).slice(0, 600));
try { chrome.kill(); } catch {} try { server.close(); } catch {}
process.exit(0);
