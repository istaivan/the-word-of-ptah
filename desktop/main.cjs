// The Word of Ptah — desktop wrap (Electron). (c) 2026 Douglas P. Stoothoff.
// House shape (ELECTRON_DESKTOP_PLAYBOOK); carried in from the previous game's wrap and renamed only.
//
// House rule (ELECTRON_DESKTOP_PLAYBOOK): the wrap points at the ONE web root itch hosts (live/).
// Nothing is copied. The page is served from a privileged custom scheme, not file://, because the
// game fetches its Wasm kernels, house-format assets and music, and ES modules will not load
// over file://. The window is 16:9, resizable, F11 for fullscreen.
//
// Probe mode (PTAH_PROBE=1): muted, isolated profile, every outbound request cancelled; waits for
// the game to be ready, has it check its rules and every piece it was packed with, exercises the listen IPC without
// opening anything, writes a JSON report and quits.
// The wrap expects, from live/:
//   window.PTAH_TEST = { ready: Promise, selfCheck() -> { ok, checks:[{name,ok,detail}] }, pageCheck() -> Promise<checks> }
//   an answer to index.html?ptah_probe=1. That is the ONE probe query (the primary's decision,
//   2026-12-10 21:00): the wrap and harness/visit.mjs both ask for it, and ship.sh reads the names
//   it must produce from tools/probe_checks.json. Until live/ exists, probe mode fails.
const { app, BrowserWindow, Menu, protocol, net, ipcMain, shell, dialog, screen } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { listenSafe } = require('./listen.cjs');

const SCHEME = 'ptah';
const WEB = path.join(__dirname, '..', 'live');
const PROBE = process.env.PTAH_PROBE === '1' || process.argv.includes('--self-test');
let win = null, finished = false;

if (PROBE) {
  const scratch = process.env.PTAH_PROBE_DIR ? path.resolve(process.env.PTAH_PROBE_DIR) : path.join(app.getPath('temp'), 'ptah-probe-' + process.pid);
  for (const key of ['appData', 'userData']) { const d = path.join(scratch, key); fs.mkdirSync(d, { recursive: true }); app.setPath(key, d); }
  app.commandLine.appendSwitch('mute-audio');
}
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);

function safeAsset(raw) {
  const url = new URL(raw);
  if (url.hostname !== 'game') throw new Error('wrong host');
  const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
  const target = path.resolve(WEB, rel);
  const delta = path.relative(WEB, target);
  if (delta.startsWith('..') || path.isAbsolute(delta)) throw new Error('outside web root');
  return target;
}

async function recording(file, range) {
  const all = await fs.promises.readFile(file).catch(() => null);
  if (!all) return new Response('Not found', { status: 404 });
  const headers = { 'content-type': 'audio/ogg', 'accept-ranges': 'bytes' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(range || '');
  if (!m || (!m[1] && !m[2])) return new Response(all, { headers: { ...headers, 'content-length': String(all.length) } });
  const from = m[1] ? Number(m[1]) : Math.max(0, all.length - Number(m[2]));
  const to = m[1] && m[2] ? Math.min(Number(m[2]), all.length - 1) : all.length - 1;
  if (from > to) return new Response(null, { status: 416, headers: { ...headers, 'content-range': 'bytes */' + all.length } });
  return new Response(all.subarray(from, to + 1), { status: 206, headers: { ...headers, 'content-length': String(to - from + 1), 'content-range': 'bytes ' + from + '-' + to + '/' + all.length } });
}

function report(code, detail) {
  if (finished) return;
  finished = true;
  const out = { ...detail, appVersion: app.getVersion(), packaged: app.isPackaged, marker: code ? 'PTAH_SMOKE_FAILED' : 'PTAH_SMOKE_SUCCESS' };
  const file = process.env.PTAH_PROBE_REPORT || (app.isPackaged ? path.join(path.dirname(process.execPath), 'self-test.json') : path.join(__dirname, '..', 'self-test.json'));
  try { fs.writeFileSync(file, JSON.stringify(out, null, 2)); } catch (_) { /* the console still has it */ }
  console.log(JSON.stringify(out));
  setTimeout(() => app.exit(code ? 2 : 0), 300);
}

let lastListen = 0, pending = false;
ipcMain.handle('ptah-open-listen', async (event, raw, label) => {
  if (!event.senderFrame || !String(event.senderFrame.url).startsWith(SCHEME + '://game/')) return { ok: false, reason: 'origin' };
  const url = listenSafe(raw);
  if (!url) return { ok: false, reason: 'not-a-listen-page' };
  if (PROBE) return { ok: true, via: 'probe', url };
  if (pending || Date.now() - lastListen < 1200) return { ok: false, reason: 'slow-down' };
  pending = true;
  try {
    const name = String(label || 'that service').replace(/[^\w .-]/g, '').slice(0, 40);
    const pick = await dialog.showMessageBox(win, { type: 'question', buttons: ['Open in browser', 'Stay here'], defaultId: 0, cancelId: 1, noLink: true, title: 'Listen on ' + name, message: 'Open this page in your browser?', detail: 'The game keeps playing its own copy of the track. This opens your browser or service app; the game stays here.' });
    if (pick.response !== 0) return { ok: false, reason: 'cancelled' };
    lastListen = Date.now();
    await shell.openExternal(url);
    return { ok: true, via: 'browser' };
  } catch (_) { return { ok: false, reason: 'open-failed' }; } finally { pending = false; }
});
ipcMain.handle('ptah-quit', () => { if (!PROBE) setImmediate(() => app.quit()); return true; });
// The goodies (PDFs) live inside app.asar; copy one out to the temp folder and open it in the system viewer.
// WIRE: this expects live/assets/pdf/<slug-ish>.pdf and a `window-close`/anchor that targets them.
// This game has authored no goodies yet; the handler stays (it is house shape) and simply reports
// 'missing' until the PDFs land. Its name pattern is `[a-z0-9-]+`, so a name with an underscore or a
// capital will be refused.
function openGoody(rel) {
  const clean = String(rel).replace(/^\/+/, '');
  if (!/^assets\/pdf\/[a-z0-9-]+\.pdf$/.test(clean)) return { ok: false, reason: 'not-a-goody' };
  const src = path.join(WEB, clean);
  if (!fs.existsSync(src)) return { ok: false, reason: 'missing' };
  if (PROBE) return { ok: true, via: 'probe', bytes: fs.statSync(src).size };
  const dst = path.join(app.getPath('temp'), path.basename(clean));
  fs.writeFileSync(dst, fs.readFileSync(src));
  shell.openPath(dst);
  return { ok: true, via: 'viewer' };
}
ipcMain.handle('ptah-open-goody', (event, rel) => {
  if (!event.senderFrame || !String(event.senderFrame.url).startsWith(SCHEME + '://game/')) return { ok: false, reason: 'origin' };
  return openGoody(rel);
});

if (!PROBE && !app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(async () => {
  protocol.handle(SCHEME, (request) => {
    try {
      const file = safeAsset(request.url);
      // A recording needs a length and byte ranges, or the page is told it never ends and cannot move about in it.
      if (/\.(opus|ogg)$/i.test(file)) return recording(file, request.headers.get('range'));
      return net.fetch(pathToFileURL(file).href);
    }
    catch (_) { return new Response('Not found', { status: 404 }); }
  });
  // landscape 16:9, as large as the work area comfortably allows
  const wa = screen.getPrimaryDisplay().workAreaSize;
  const w = Math.max(960, Math.min(1600, wa.width - 80));
  const h = Math.round(w * 9 / 16);
  win = new BrowserWindow({
    width: w, height: Math.min(h, wa.height - 40), minWidth: 800, minHeight: 450, show: !PROBE, backgroundColor: '#05060a',
    title: 'The Word of Ptah', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false },
  });
  Menu.setApplicationMenu(null);
  win.webContents.setWindowOpenHandler(({ url }) => {
    // WIRE: goody links open from the page as ptah://game/assets/pdf/... — same "no goodies yet" note
    // as openGoody above.
    if (url.startsWith(SCHEME + '://game/assets/pdf/')) { openGoody(new URL(url).pathname); return { action: 'deny' }; }
    const safe = listenSafe(url); if (safe && !PROBE) shell.openExternal(safe); return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(SCHEME + '://game/')) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (input.key === 'F12' && !app.isPackaged) win.webContents.toggleDevTools();
  });
  if (PROBE) {
    win.webContents.setAudioMuted(true);
    win.webContents.session.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (_d, cb) => cb({ cancel: true }));
    win.webContents.on('render-process-gone', (_e, d) => report(1, { error: 'renderer gone: ' + d.reason }));
    setTimeout(() => report(1, { error: '170 s probe deadline' }), 170000);
  }
  // One probe query for the wrap and the harness both: ?ptah_probe=1 (the primary's decision).
  await win.loadURL(SCHEME + '://game/index.html' + (PROBE ? '?ptah_probe=1' : ''));
  if (!PROBE) return;
  try {
    // The names the ship gate requires are in tools/probe_checks.json.
    const result = await win.webContents.executeJavaScript(`(async () => {
      const deadline = Date.now() + 100000;
      while (!(window.PTAH_TEST && window.PTAH_TEST.ready)) { if (Date.now() > deadline) throw new Error('THE WORD OF PTAH not ready'); await new Promise(r => setTimeout(r, 200)); }
      await new Promise(r => setTimeout(r, 800));
      const U = window.PTAH_TEST;
      await U.ready;
      const sc = U.selfCheck();
      sc.checks.push(...await U.pageCheck());
      const listen = await window.dpsDesktop.openListen('https://soundcloud.com/doug-stoothoff', 'SoundCloud');
      const reject = await window.dpsDesktop.openListen('javascript:alert(1)', 'bad');
      sc.checks.push({ name: 'listen_ipc', ok: listen.ok === true && listen.via === 'probe' && reject.ok === false, detail: 'streaming services; javascript: refused' });
      sc.ok = sc.checks.every(c => c.ok);
      return sc;
    })()`);
    report(result.ok ? 0 : 1, result);
  } catch (e) { report(1, { error: String(e && e.message || e) }); }
});

app.on('window-all-closed', () => app.quit());
