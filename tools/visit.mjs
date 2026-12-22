#!/usr/bin/env node
/**
 * ptah_visit.mjs — the headless visit harness (dependency-free CDP driver).
 *
 *   node tools/ptah_visit.mjs --url "file:///D:/.../live/index.html?ptah_probe=1"
 *   node tools/ptah_visit.mjs --serve                     # serve live/ itself, then visit
 *   node tools/ptah_visit.mjs --url ... --report _out/probe-report.json
 *   node tools/ptah_visit.mjs --url ... --shots _out/shots --mute
 *
 * It launches Chrome (or Edge) headless, attaches over the DevTools protocol
 * with Node 22's built-in WebSocket, and runs tools/ptah_probe_protocol.mjs
 * against the page. No playwright, no puppeteer, no node_modules: this must run
 * on a clean tree the night of a jam.
 *
 * Exit 0 only when every Tier 1 check passes. A check that could not run is
 * reported as failed, never skipped silently.
 *
 * Env: PTAH_CHROME (explicit binary), PTAH_SOFTWARE=1 (swiftshader), PTAH_KEEP=1
 *      (leave the profile behind for forensics).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import runProtocol from './probe_protocol.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

const argv = process.argv.slice(2);
const flag = (name, dflt = null) => {
  const i = argv.indexOf(`--${name}`);
  if (i === -1) return dflt;
  const v = argv[i + 1];
  return v && !v.startsWith('--') ? v : true;
};

const CHROME_CANDIDATES = [
  process.env.PTAH_CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  for (const p of CHROME_CANDIDATES) if (fs.existsSync(p)) return p;
  throw new Error('no Chrome/Edge found; set PTAH_CHROME to the binary');
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

const getJson = (url) => new Promise((resolve, reject) => {
  http.get(url, (res) => {
    let body = '';
    res.on('data', (c) => { body += c; });
    res.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { reject(e); } });
  }).on('error', reject);
});

/** Minimal CDP client over one page target. */
class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = [];
    ws.addEventListener('message', (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
        else resolve(msg.result);
      } else {
        for (const fn of this.listeners) fn(msg);
      }
    });
  }
  static connect(url) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url);
      ws.addEventListener('open', () => resolve(new Cdp(ws)));
      ws.addEventListener('error', (e) => reject(new Error(`cdp socket: ${e.message || 'error'}`)));
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) { this.pending.delete(id); reject(new Error(`cdp timeout: ${method}`)); }
      }, 30000);
    });
  }
  on(fn) { this.listeners.push(fn); }
  close() { try { this.ws.close(); } catch {} }
}

/** A tiny static server, so the visit runs over http like itch does. */
function serve(dir, port) {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.opus': 'audio/ogg', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((req, res) => {
    const rel = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '') || 'index.html';
    const full = path.join(dir, rel);
    if (!full.startsWith(path.resolve(dir))) { res.writeHead(403).end('forbidden'); return; }
    fs.readFile(full, (err, data) => {
      if (err) { res.writeHead(404).end('not found'); return; }
      res.writeHead(200, { 'content-type': types[path.extname(full).toLowerCase()] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((resolve) => srv.listen(port, '127.0.0.1', () => resolve(srv)));
}

async function main() {
  const chrome = findChrome();
  const software = process.env.PTAH_SOFTWARE === '1' || flag('software', false) === true;
  const mute = flag('mute', false) !== false && argv.includes('--mute') ? true : argv.includes('--mute') || !argv.includes('--unmute');
  const shotsDir = flag('shots', null);
  const reportFile = flag('report', null);
  const waitMs = Number(flag('wait', 20000));
  const seed = flag('seed', 'ptah-probe-1');
  const liveArg = flag('live', 'live');
  // --live resolves from where you ran it, then from this pack; that way the
  // fixture and a landed live/ are both reachable without path gymnastics.
  const liveDir = fs.existsSync(path.resolve(process.cwd(), liveArg))
    ? path.resolve(process.cwd(), liveArg)
    : path.resolve(ROOT, liveArg);

  let server = null;
  let url = flag('url', null);
  if (flag('serve', false) || !url) {
    if (!fs.existsSync(path.join(liveDir, 'index.html'))) {
      console.error(`visit: no ${path.join(liveDir, 'index.html')}; pass --url or --live <dir>`);
      process.exit(2);
    }
    const port = await freePort();
    server = await serve(liveDir, port);
    url = `http://127.0.0.1:${port}/index.html?ptah_probe=1`;
  } else if (!/[?&]ptah_probe=1/.test(url)) {
    url += (url.includes('?') ? '&' : '?') + 'ptah_probe=1';
  }

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ptah-probe-'));
  // Chrome chooses its own debug port and writes it into DevToolsActivePort. Asking it for a fixed
  // free port loses the browser when an elevated shell makes Chrome relaunch itself un-elevated:
  // the parent exits, the child inherits the flags, and only the child can say where it listens.
  // --do-not-de-elevate stops that relaunch (claude measured a 21-process leak before adding it).
  const flags = [
    '--headless=new',
    '--remote-debugging-port=0',
    '--do-not-de-elevate',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--window-size=1280,720',
    '--hide-scrollbars',
    '--autoplay-policy=no-user-gesture-required',
  ];
  if (mute) flags.push('--mute-audio');
  if (software) flags.push('--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox');
  flags.push(url);

  const child = spawn(chrome, flags, { stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', (c) => { stderr += c.toString(); if (stderr.length > 20000) stderr = stderr.slice(-20000); });

  // Wait for the browser to announce the port it actually chose.
  let port = 0;
  const tp = Date.now();
  while (Date.now() - tp < waitMs) {
    try {
      const first = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0].trim();
      port = Number(first) || 0;
      if (port > 0) break;
    } catch { /* not written yet */ }
    await sleep(100);
  }
  if (!port) {
    try { child.kill('SIGKILL'); } catch {}
    fs.rm(profile, { recursive: true, force: true }, () => {});
    console.error(`visit: Chrome never wrote DevToolsActivePort in ${profile}\n${stderr.slice(-1200)}`);
    process.exit(3);
  }

  let target = null;
  const t0 = Date.now();
  while (Date.now() - t0 < waitMs) {
    try {
      const list = await getJson(`http://127.0.0.1:${port}/json/list`);
      target = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (target) break;
    } catch { /* chrome not listening yet */ }
    await sleep(150);
  }
  if (!target) {
    child.kill('SIGKILL');
    console.error(`visit: Chrome never opened a debuggable page on ${port}\n${stderr.slice(-1200)}`);
    process.exit(3);
  }

  const cdp = await Cdp.connect(target.webSocketDebuggerUrl);
  const pageErrors = [];
  cdp.on((msg) => {
    if (msg.method === 'Runtime.exceptionThrown') pageErrors.push(msg.params?.exceptionDetails?.text || 'exception');
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
      pageErrors.push((msg.params.args || []).map((a) => a.value ?? a.description ?? '').join(' '));
    }
  });
  let screenshot = null;
  const evaluate = async (expression) => {
    const r = await cdp.send('Runtime.evaluate', {
      expression, awaitPromise: true, returnByValue: true, userGesture: true,
    });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'page exception');
    return r.result?.value;
  };

  const result = { marker: 'PTAH_SMOKE_FAILED', version: null, checks: [], findings: [], packaged: false };
  try {
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    // wait for load and for the probe surface
    const deadline = Date.now() + waitMs;
    let ready = false;
    while (Date.now() < deadline) {
      const s = await evaluate('({ ready: document.readyState, has: !!window.PTAH_TEST, title: document.title })').catch(() => null);
      if (s && s.ready === 'complete' && s.has) { ready = true; url && (result.title = s.title); break; }
      await sleep(200);
    }
    const title = await evaluate('document.title').catch(() => '');
    result.url = url;
    result.title = title;
    result.chrome = chrome;
    if (!ready) {
      result.checks.push({ name: 'page_loads', ok: false, detail: `page did not reach readyState complete with PTAH_TEST within ${waitMs} ms` });
    } else {
      result.checks.push({ name: 'page_loads', ok: true, detail: `"${title}" loaded, probe surface present` });
      const proto = await runProtocol(evaluate, { seed, version: null });
      result.marker = proto.marker;
      result.version = proto.version;
      result.checks.push(...proto.checks.filter((c) => c.name !== 'probe_surface'));
      result.findings.push(...proto.findings);
    }
    if (shotsDir) {
      fs.mkdirSync(shotsDir, { recursive: true });
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }).catch(() => null);
      if (shot?.data) {
        const f = path.join(shotsDir, `visit-${Date.now()}.png`);
        fs.writeFileSync(f, Buffer.from(shot.data, 'base64'));
        result.screenshot = f;
      }
    }
  } catch (e) {
    result.checks.push({ name: 'harness', ok: false, detail: String(e.message || e) });
  } finally {
    // Ask the browser to close itself over CDP first: child.kill() cannot reach a tree Chrome
    // relaunched into another integrity level, and Browser.close reaches all of it.
    try { await Promise.race([cdp.send('Browser.close').catch(() => {}), sleep(2000)]); } catch {}
    cdp.close();
    const exited = await Promise.race([
      new Promise((resolve) => { if (child.exitCode !== null) resolve(true); else child.once('exit', () => resolve(true)); }),
      sleep(3000).then(() => false),
    ]);
    if (!exited) { try { child.kill('SIGKILL'); } catch {} }
    if (server) server.close();
    if (process.env.PTAH_KEEP === '1') console.error(`visit: profile kept at ${profile}`);
    else fs.rm(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 250 }, () => {});
  }

  if (pageErrors.length) {
    result.checks.push({ name: 'no_page_errors', ok: false, detail: `${pageErrors.length} page error(s): ${pageErrors[0].slice(0, 160)}` });
  } else {
    result.checks.push({ name: 'no_page_errors', ok: true, detail: 'no uncaught exception or console.error during the visit' });
  }
  result.marker = result.checks.every((c) => c.ok) ? 'PTAH_SMOKE_SUCCESS' : 'PTAH_SMOKE_FAILED';
  result.at = new Date().toISOString();

  if (reportFile) {
    fs.mkdirSync(path.dirname(path.resolve(reportFile)), { recursive: true });
    fs.writeFileSync(path.resolve(reportFile), JSON.stringify(result, null, 2) + '\n');
  }
  const pass = result.checks.filter((c) => c.ok).length;
  console.log(`VISIT ${result.marker} · ${pass}/${result.checks.length} checks · ${url}`);
  for (const c of result.checks) console.log(`  ${c.ok ? 'ok  ' : 'FAIL'} ${c.name} — ${c.detail}`);
  for (const f of result.findings) {
    console.log(`  note ${f.word}: likeness ${f.likeness_before} -> ${f.likeness_after} · world price ${f.world_price}/1000`);
  }
  process.exit(result.marker === 'PTAH_SMOKE_SUCCESS' ? 0 : 1);
}

main().catch((e) => { console.error(`visit: ${e.message}`); process.exit(2); });
