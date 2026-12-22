// chrome.mjs: one muted, headless Chrome on one page, driven with real key and mouse events. No dependencies.
// Both browser probes use it, because starting and above all stopping Chrome is the part that goes wrong.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const Q = (s) => `document.querySelector(${JSON.stringify(s)})`;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png', '.opus': 'audio/ogg', '.ogg': 'audio/ogg' };

/** Keeps the count. done() stops the process with the verdict. */
export function tally() {
  let n = 0; const bad = [];
  return {
    check(what, ok, saw) { n++; if (!ok) bad.push(what + (saw === undefined ? '' : `  (saw ${JSON.stringify(saw)})`)); },
    stopped(e) { n++; bad.push('the probe itself stopped: ' + e.message); },
    done() {
      if (bad.length) { console.log(`PROBE FAIL ${n - bad.length}/${n}`); for (const b of bad) console.log('  not ok: ' + b); process.exit(1); }
      console.log(`PROBE OK ${n}/${n}`);
      process.exit(0);
    },
  };
}

/** Serves root, opens Chrome, hands `use` the driver, and leaves nothing running whatever happens. */
export async function withChrome(root, use, { shots = null } = {}) {
  const exe = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && fs.existsSync(p));
  if (!exe) { console.log('PROBE NOT RUN: no Chrome or Edge found. Set CHROME_PATH.'); process.exit(2); }
  const server = http.createServer((q, s) => {
    const file = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { s.writeHead(404).end(); return; }
    s.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(fs.readFileSync(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'shell-probe-'));
  // From an elevated shell Chrome starts a second, plain copy of itself and leaves; the copy is then nobody's child and
  // outlives the probe. --do-not-de-elevate keeps it one tree. The port is read from the profile, never from stderr.
  const chrome = spawn(exe, ['--headless=new', '--do-not-de-elevate', '--mute-audio', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  let quit = null;                           // Browser.close, once there is a line to Chrome
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    let port = 0;
    for (let i = 0; i < 300 && !port; i++) { await sleep(100); if (fs.existsSync(portFile)) port = parseInt(fs.readFileSync(portFile, 'utf8'), 10) || 0; }
    if (!port) throw new Error('Chrome did not open its port in 30 s');
    const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
    let seq = 0, asked = null; const waiting = new Map(), errors = [];
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data);
      if (d.id) { const w = waiting.get(d.id); waiting.delete(d.id); if (d.error) w.no(new Error(d.error.message)); else w.ok(d.result); return; }
      if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
      if (d.method === 'Network.requestWillBeSent' && asked) asked(d.params.request.url);
      if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value ?? a.description).join(' '));
    };
    const send = (method, params = {}) => new Promise((ok, no) => { const id = ++seq; waiting.set(id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
    quit = () => send('Browser.close');
    const run = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(`${expression}: ${r.exceptionDetails.exception?.description}`);
      return r.result.value;
    };
    const until = async (expression, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await run(expression)) return true; await sleep(40); } return false; };
    const CODES = { ' ': 'Space' };
    const VK = { Enter: 13, Escape: 27, Tab: 9, Delete: 46, ' ': 32, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
    const key = async (k) => {
      const one = k.length === 1, code = CODES[k] || (/^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : /^\d$/.test(k) ? 'Digit' + k : k);
      const p = { key: k, code, windowsVirtualKeyCode: VK[k] || (one ? k.toUpperCase().charCodeAt(0) : 0) };
      const text = k === 'Enter' ? '\r' : one ? k : undefined;
      await send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', text, ...p });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...p });
      await sleep(25);
    };
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Network.enable');
    await use({
      base, errors, send, run, until, key,
      onRequest: (fn) => { asked = fn; },
      type: async (s) => { for (const c of s) await key(c); },
      click: async (selector) => {
        const at = await run(`(() => { const e = ${selector}; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
        for (const t of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type: t, x: at[0], y: at[1], button: 'left', clickCount: 1 });
        await sleep(30);
      },
      size: (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }),
      shot: async (name) => { if (!shots) return; fs.mkdirSync(shots, { recursive: true }); fs.writeFileSync(path.join(shots, name + '.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64')); },
      open: async (url, ready) => { await send('Page.navigate', { url: base + url }); if (!await until(ready)) throw new Error('the page did not start: ' + errors.join(' | ')); },
      label: () => run(`(${Q('.sh-panel:last-of-type')} || { getAttribute: () => null }).getAttribute('aria-label')`),
    });
  } finally {
    if (quit) await Promise.race([quit().catch(() => {}), sleep(3000)]);
    if (chrome.exitCode === null) await Promise.race([new Promise((r) => chrome.once('exit', r)), sleep(3000)]);
    if (chrome.exitCode === null) chrome.kill();
    server.close();
    server.closeAllConnections();
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (_) { /* Chrome may still hold a file; it is a temp folder */ }
  }
}
export const shotsFrom = (argv) => (argv.includes('--shots') ? path.resolve(argv[argv.indexOf('--shots') + 1]) : null);
