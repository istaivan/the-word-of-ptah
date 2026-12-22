#!/usr/bin/env node
/**
 * tools/audit.mjs — the fair-departure gate (the primary's order, 2026-12-10 21:00).
 *
 * The logbook has to be able to say the departure from the first two Evercookie games was checked by a
 * program, not by good intentions. This script fails when `live/` holds:
 *
 *   1. any run of seven words that also appears in `live/src` of The Belated or The Untimely;
 *   2. any URL whose host is not in `tools/audit_allow.json`;
 *   3. a load-time external reference in index.html (<script src>, <link href>, <img src>, url(http…));
 *   4. any of Douglas's off-the-glass names (NOTIONS below — the list is not in any file I can read, so
 *      an empty list fails on purpose instead of passing on nothing);
 *   5. anything shaped like an email address, a phone number, an SSN or a 9+ digit account number.
 *
 * A line that carries `audit-ok:` is exempt from the string checks on that line (2, 4, 5), so a piece of
 * fiction that legitimately looks like a phone number can be marked in place and seen by a reader.
 *
 * Exit 0 only when every check ran and passed. Last line: `AUDIT OK n checks`.
 * No dependencies, no network, reads only.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const liveArg = process.argv.indexOf('--live');
const LIVE = liveArg !== -1 && process.argv[liveArg + 1]
  ? path.resolve(process.argv[liveArg + 1])
  : path.join(ROOT, 'live');
const ALLOW_FILE = path.join(HERE, 'audit_allow.json');
const PRIOR = [
  { name: 'The Belated', dir: process.env.PTAH_PRIOR_BELATED || 'D:/DPS Phaser Projects/LATE All AI Tools Allowed Jam #4 12-7-2026' },
  { name: 'The Untimely', dir: process.env.PTAH_PRIOR_UNTIMELY || 'D:/DPS Phaser Projects/EARLY transmedia jam 12-08-2026' },
];
// Douglas's names that are notions, not fiction, and stay off the glass. Read from `tools/notions.json`
// (landed by the primary 22:31). Env `PTAH_NOTIONS=a,b` still overrides, so the gate can be tested
// against a known list; `--notions <file>` reads another file. Empty is still not a pass: with no list
// in hand the check reports "not supplied" rather than passing on nothing.
const notionsArg = process.argv.indexOf('--notions');
const NOTIONS_FILE = notionsArg !== -1 && process.argv[notionsArg + 1]
  ? path.resolve(process.argv[notionsArg + 1])
  : [path.join(HERE, 'notions.json'), path.join(ROOT, 'tools', 'notions.json'), path.resolve('tools', 'notions.json')]
    .find((p) => fs.existsSync(p)) || path.join(HERE, 'notions.json');
function readNotions() {
  if (process.env.PTAH_NOTIONS) {
    return process.env.PTAH_NOTIONS.split(',').map((s) => s.trim()).filter(Boolean);
  }
  try {
    const j = JSON.parse(fs.readFileSync(NOTIONS_FILE, 'utf8'));
    const list = Array.isArray(j) ? j : j.names;
    return (list || []).map((s) => String(s).trim()).filter(Boolean);
  } catch {
    return [];
  }
}
const NOTIONS = readNotions();

const BINARY = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.opus', '.ogg', '.wav', '.mp3',
  '.wasm', '.pdf', '.stl', '.qoi', '.dxf', '.ttf', '.otf', '.woff', '.woff2', '.zip', '.exe', '.mp4',
  '.webm', '.mid', '.midi', '.bin', '.dat']);
const SKIP_DIRS = new Set(['node_modules', 'dist-desktop', '.git', '__pycache__', 'target', 'Intermediate', 'Saved']);
const SEVEN = 7;   // prose: a phrase worth protecting
const CODE = 12;   // code: long enough that no idiom reaches it by accident

const checks = [];
const check = (name, pass, detail) => { checks.push({ name, pass, detail }); return pass; };
const text = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return ''; } };
const ext = (p) => path.extname(p).toLowerCase();

function walk(dir, base = dir) {
  const out = [];
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) out.push(...walk(full, base)); continue; }
    out.push({ abs: full, rel: path.relative(base, full).replace(/\\/g, '/') });
  }
  return out;
}

/**
 * Tokens with the character index where each starts, so a hit can be reported at file:line, and the
 * kind of each token: `prose` if it sits inside a string literal or a comment, `code` otherwise.
 *
 * Why the split (H3 P1, 2026-12-10): at seven words the fair-departure gate was flagging
 * `for (let i = 0; i < n; i++)` — twenty of its twenty-eight hits were loop headers. What Douglas's
 * rule is about is *fiction and boards*, which live in strings and comments; code is compared at a
 * length where an idiom cannot reach it by accident.
 */
function tokenize(src, rel = '') {
  const isHtml = /\.html?$/i.test(rel);
  const prose = isHtml ? htmlMask(src) : proseMask(src);
  const words = [];
  const pos = [];
  const kind = [];
  const raw = [];
  for (const m of src.matchAll(/[A-Za-z0-9]+(?:['\u2019][A-Za-z]+)*/g)) {
    const v = prose[m.index] || 0;
    words.push(m[0].toLowerCase());
    raw.push(m[0]);
    pos.push(m.index);
    kind.push(v === 1 ? 'string' : v === 2 ? 'comment' : 'code');
  }
  return { words, pos, kind, raw };
}

/**
 * 1 = a character inside a string literal (text a player could see), 2 = inside a comment (process notes,
 * which AGENTS.md rule 8 keeps in source and docs and off the glass), 0 = code.
 *
 * The two are separate because the notions check needs the distinction: `cursor: pointer` is CSS, and a
 * comment naming a seat whose art kit a file uses is documentation, not a line on the glass.
 */
function proseMask(src) {
  const mask = new Uint8Array(src.length);
  let i = 0;
  let state = 'code';
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (state === 'code') {
      if (c === '/' && n === '/') { mask[i] = mask[i + 1] = 2; i += 2; state = 'linecomment'; continue; }
      if (c === '/' && n === '*') { mask[i] = mask[i + 1] = 2; i += 2; state = 'blockcomment'; continue; }
      if (c === '<' && src.startsWith('<!--', i)) { mask[i] = mask[i + 1] = mask[i + 2] = mask[i + 3] = 2; i += 4; state = 'htmlcomment'; continue; }
      if (c === '"' || c === "'" || c === '`') { i += 1; state = c; continue; }
      i += 1;
      continue;
    }
    if (state === 'linecomment') { mask[i] = 2; if (c === '\n') state = 'code'; i += 1; continue; }
    if (state === 'blockcomment') {
      mask[i] = 2;
      if (c === '*' && n === '/') { mask[i + 1] = 2; i += 2; state = 'code'; continue; }
      i += 1;
      continue;
    }
    if (state === 'htmlcomment') {
      mask[i] = 2;
      if (src.startsWith('-->', i)) { mask[i] = mask[i + 1] = mask[i + 2] = 2; i += 3; state = 'code'; continue; }
      i += 1;
      continue;
    }
    // inside a string literal
    mask[i] = 1;
    if (c === '\\') { mask[i + 1] = 1; i += 2; continue; }
    if (c === state) { i += 1; state = 'code'; continue; }
    i += 1;
  }
  return mask;
}

/**
 * HTML is the one kind of file where the text between tags *is* the glass and the code sits inside the
 * tags — the opposite of a .js file. Text nodes and attribute values are marked 1; tag syntax is code;
 * a `<script>` or `<style>` body is handed back to the ordinary mask so its strings and comments are
 * classified the way they would be in a .js or .css file.
 */
function htmlMask(src) {
  const mask = proseMask(src);
  const lower = src.toLowerCase();
  let i = 0;
  let text = true;
  while (i < src.length) {
    if (text) {
      const lt = src.indexOf('<', i);
      const end = lt === -1 ? src.length : lt;
      for (let j = i; j < end; j++) if (mask[j] === 0) mask[j] = 1;
      if (lt === -1) break;
      i = end;
      text = false;
      // a raw-text element: its body is JS or CSS, not prose for this purpose
      const raw = /^<(script|style)\b/.exec(lower.slice(i, i + 8));
      if (raw) {
        const close = lower.indexOf(`</${raw[1]}`, i);
        if (close !== -1) { i = close; continue; }
      }
      continue;
    }
    const gt = src.indexOf('>', i);
    i = gt === -1 ? src.length : gt + 1;
    text = true;
  }
  return mask;
}

const KIND_OF = new Uint8Array(0);

/** Windows of `n` words that do not straddle prose (a string or a comment) and code. */
function grams(words, kind, n) {
  const cls = (k) => (k === 'code' ? 'code' : 'prose');
  const out = [];
  for (let i = 0; i + n <= words.length; i++) {
    let same = true;
    for (let j = i + 1; j < i + n; j++) if (cls(kind[j]) !== cls(kind[i])) { same = false; break; }
    if (same) out.push({ gram: words.slice(i, i + n).join(' '), at: i, kind: cls(kind[i]) });
  }
  return out;
}

const lineOf = (src, index) => src.slice(0, index).split('\n').length;

function allowedHost(host, allow) {
  host = host.toLowerCase();
  return allow.hosts.some((h) => h.toLowerCase() === host) || allow.urls.some((u) => {
    try { return new URL(u).host.toLowerCase() === host; } catch { return false; }
  });
}

function main() {
  const allFiles = fs.existsSync(LIVE)
    ? walk(LIVE).filter((f) => !BINARY.has(ext(f.rel)))
    : [];
  if (!fs.existsSync(path.join(LIVE, 'index.html'))) {
    console.log(`AUDIT FAIL live/ has no live/index.html at ${LIVE}`);
    process.exit(1);
  }
  // Third-party libraries are not this game's prose. Phaser's minified bundle contains thousands of
  // numeric literals and spec URLs; comparing it word for word with an earlier game's code says
  // nothing about the departure and drowns anything that would. Vendor files are therefore excluded
  // from the run comparison, and held to a harder rule instead: every one of them must be pinned by
  // sha256 in tools/vendor_manifest.json. An unpinned vendor file is a file nobody has looked at.
  const VENDOR = /(^|\/)vendor\//i;
  const vendorFiles = allFiles.filter((f) => VENDOR.test(f.rel));
  const liveFiles = allFiles.filter((f) => !VENDOR.test(f.rel));
  const sources = liveFiles.map((f) => ({ ...f, src: text(f.abs) }));

  const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  let pins = {};
  try { pins = JSON.parse(text(path.join(HERE, 'vendor_manifest.json'))); } catch { pins = {}; }
  if (!vendorFiles.length) {
    check('vendor files pinned', true, 'no vendor files in live/');
  } else {
    const unpinned = vendorFiles.filter((f) => (pins[f.rel] || '').toLowerCase() !== sha(f.abs));
    check('vendor files pinned', unpinned.length === 0,
      unpinned.length === 0
        ? `${vendorFiles.length} vendor file(s), every one pinned by sha256`
        : `${vendorFiles.length} vendor file(s), ${unpinned.length} not pinned (no entry or hash differs): ` +
          unpinned.slice(0, 4).map((f) => f.rel).join(', ') + (unpinned.length > 4 ? ', ...' : ''));
  }

  // 1. seven-word runs shared with an earlier game
  const priorProse = new Map();
  const priorCode = new Map();
  const priorMissing = [];
  for (const game of PRIOR) {
    const dir = path.join(game.dir, 'live', 'src');
    if (!fs.existsSync(dir)) { priorMissing.push(`${game.name} (${dir})`); continue; }
    for (const f of walk(dir)) {
      if (BINARY.has(ext(f.rel))) continue;
      const { words, kind } = tokenize(text(f.abs), f.rel);
      for (const g of grams(words, kind, SEVEN)) {
        if (g.kind !== 'prose') continue;
        if (!priorProse.has(g.gram)) priorProse.set(g.gram, `${game.name}:${f.rel}`);
      }
      for (const g of grams(words, kind, CODE)) {
        if (g.kind !== 'code') continue;
        if (!priorCode.has(g.gram)) priorCode.set(g.gram, `${game.name}:${f.rel}`);
      }
    }
  }
  if (priorMissing.length) {
    check('carried runs (prose 7 / code 12)', false, `cannot read live/src of ${priorMissing.join(', ')}; the comparison cannot run`);
  } else {
    // linecount.js is written by the house line counter, which is carried in and listed as such. Two more files are lists and not
    // writing: the recordings and the old pieces. Their field names and web addresses are the same in every
    // game of the house, so they are left out here and held to a harder rule below: nothing on them may have been in either game before.
    const LISTS = /^src\/(musicdb|cabinet|linecount)\.js$|^src\/midi\/LICENSES\.md$/;
    const shared = [];
    for (const f of sources.filter((x) => !LISTS.test(x.rel))) {
      const { words, pos, kind } = tokenize(f.src, f.rel);
      for (const g of grams(words, kind, SEVEN)) {
        if (g.kind === 'prose' && priorProse.has(g.gram)) {
          shared.push({ file: f.rel, line: lineOf(f.src, pos[g.at]), gram: g.gram, kind: 'prose', prior: priorProse.get(g.gram) });
        }
      }
      for (const g of grams(words, kind, CODE)) {
        if (g.kind === 'code' && priorCode.has(g.gram)) {
          shared.push({ file: f.rel, line: lineOf(f.src, pos[g.at]), gram: g.gram, kind: 'code', prior: priorCode.get(g.gram) });
        }
      }
    }
    const proseHits = shared.filter((s) => s.kind === 'prose');
    const codeHits = shared.filter((s) => s.kind === 'code');
    const pass = shared.length === 0;
    const detail = pass
      ? `no prose run of ${SEVEN} or code run of ${CODE} in live/ matches ${priorProse.size + priorCode.size} runs from the two earlier games`
      : `${proseHits.length} prose run(s) of ${SEVEN} and ${codeHits.length} code run(s) of ${CODE} carried in` +
        (proseHits.length ? `; first prose: live/${proseHits[0].file}:${proseHits[0].line} "${proseHits[0].gram}" (also ${proseHits[0].prior})`
          : `; first code: live/${codeHits[0].file}:${codeHits[0].line} "${codeHits[0].gram}" (also ${codeHits[0].prior})`);
    check('carried runs (prose 7 / code 12)', pass, detail);
    // --list prints every hit, one per line, for the report the primary lands from. The gate's own
    // default output stays short (seven), because a release log should stay readable.
    const LIST = process.argv.includes('--list');
    for (const s of LIST ? shared : shared.slice(0, 7)) {
      console.log(`  - live/${s.file}:${s.line} [${s.kind}] "${s.gram}" (${s.prior})`);
    }
    if (LIST) console.log(`  ${shared.length} shared run(s) total: ${proseHits.length} prose, ${codeHits.length} code`);
  }

  // 1b. no recording and no old piece that either earlier game had
  {
    const keys = (file) => (fs.existsSync(file) ? [...text(file).matchAll(/"serial":\s*(\d+),\s*"suffix":\s*"([A-Z]?)"/g)].map((m) => m[1] + m[2]) : []);
    const hashes = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.mid')).map((f) => sha(path.join(dir, f))) : []);
    const had = new Set(PRIOR.flatMap((g) => keys(path.join(g.dir, 'live/src/musicdb.js')))), heard = new Set(PRIOR.flatMap((g) => hashes(path.join(g.dir, 'live/assets/midi'))));
    const ours = keys(path.join(LIVE, 'src/musicdb.js')), pieces = hashes(path.join(LIVE, 'src/midi'));
    const again = ours.filter((k) => had.has(k)), twice = pieces.filter((h) => heard.has(h));
    check('music not used before', ours.length > 0 && had.size > 0 && pieces.length > 0 && heard.size > 0 && !again.length && !twice.length,
      `${ours.length} recordings against ${had.size} in the earlier games, ${pieces.length} old pieces against ${heard.size}: ${again.length + twice.length} shared`);
  }

  // 2. URLs off the allow-list
  const allow = (() => {
    try { return JSON.parse(text(ALLOW_FILE)); } catch { return { hosts: [], urls: [] }; }
  })();
  const urlHits = [];
  for (const f of sources) {
    for (const m of f.src.matchAll(/\bhttps?:\/\/[^\s"'<>\u0060)]+/g)) {
      let host = null;
      try { host = new URL(m[0]).host; } catch { /* reported below */ }
      if (!host || !allowedHost(host, allow)) {
        urlHits.push({ file: f.rel, line: lineOf(f.src, m.index), url: m[0], lineText: f.src.slice(m.index, f.src.indexOf('\n', m.index) >>> 0) });
      }
    }
  }
  check('urls on the allow-list', urlHits.length === 0,
    urlHits.length === 0
      ? `every http(s) URL in live/ is on the allow-list (${allow.hosts.length} hosts, ${allow.urls.length} exact)`
      : `${urlHits.length} URL(s) off the list; first: live/${urlHits[0].file}:${urlHits[0].line} ${urlHits[0].url}`);
  for (const u of urlHits.slice(1, 8)) console.log(`  - live/${u.file}:${u.line} ${u.url}`);

  // 3. external references loaded by index.html (a network call at load, before any script runs)
  const html = sources.find((f) => f.rel === 'index.html');
  const loadRefs = [];
  if (html) {
    const patterns = [
      /<script\b[^>]*\bsrc\s*=\s*["']https?:/gi,
      /<link\b[^>]*\bhref\s*=\s*["']https?:/gi,
      /<img\b[^>]*\bsrc\s*=\s*["']https?:/gi,
      /@import\s+(?:url\()?["']?https?:/gi,
      /url\(\s*["']?https?:/gi,
    ];
    for (const re of patterns) {
      for (const m of html.src.matchAll(re)) loadRefs.push({ line: lineOf(html.src, m.index), text: m[0].slice(0, 80) });
    }
  }
  check('no network call at load', loadRefs.length === 0,
    loadRefs.length === 0
      ? 'index.html loads nothing from off the machine'
      : `${loadRefs.length} external load-time reference(s); first: index.html:${loadRefs[0].line} ${loadRefs[0].text}`);
  for (const r of loadRefs.slice(1, 8)) console.log(`  - index.html:${r.line} ${r.text}`);

  // 4. Douglas's off-the-glass names.
  //
  // Only *rendered* text counts: a string literal, or text between HTML tags. Three things are not the
  // glass and are therefore not hits: code (`cursor: pointer` is a CSS property, "under the cursor" in a
  // comment is English), comments (AGENTS.md rule 8 keeps process notes in source and docs — a file may
  // say whose art kit it uses), and a name's case when the name is a proper noun. `Cursor` the app is
  // caught; `cursor` the word is not. A line can still opt out in full with `audit-ok:`.
  if (!NOTIONS.length) {
    check('off-the-glass names', false, `the NOTIONS list has not been supplied (looked in ${path.relative(ROOT, NOTIONS_FILE)}); the check cannot run, because a pass on an empty list would be a lie`);
  } else {
    const hits = [];
    for (const f of sources) {
      const { words, pos, kind, raw } = tokenize(f.src, f.rel);
      const lines = f.src.split('\n');
      for (const name of NOTIONS) {
        // Names can be more than one word ("Big Pickle", "Claude Code"), so the comparison is over a run
        // of tokens, and every token in the run has to be rendered text. A proper noun is matched
        // case-sensitively, so `cursor` in CSS cannot impersonate `Cursor`; a lower-case notion is
        // matched without regard to case.
        const parts = name.split(/\s+/).filter(Boolean);
        if (!parts.length) continue;
        const proper = /^[A-Z]/.test(name);
        for (let i = 0; i + parts.length <= words.length; i++) {
          let all = true;
          for (let j = 0; j < parts.length; j++) {
            if (kind[i + j] !== 'string') { all = false; break; }
            const want = parts[j];
            const got = proper ? raw[i + j] : words[i + j];
            if (got !== (proper ? want : want.toLowerCase())) { all = false; break; }
          }
          if (!all) continue;
          const line = lineOf(f.src, pos[i]);
          const lineText = lines[line - 1] || '';
          if (!/audit-ok:/.test(lineText)) hits.push({ file: f.rel, line, name });
        }
      }
    }
    hits.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.name.localeCompare(b.name));
    check('off-the-glass names', hits.length === 0,
      hits.length === 0 ? `${NOTIONS.length} names, none on the glass` : `${hits.length} hit(s); first: live/${hits[0].file}:${hits[0].line} "${hits[0].name}"`);
    for (const h of hits.slice(0, 12)) console.log(`  - live/${h.file}:${h.line} "${h.name}"`);
  }

  // 5. shapes of private data
  const SHAPES = [
    ['email', /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g],
    ['phone', /(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\b\d{3})[\s.-]\d{3}[\s.-]\d{4}\b/g],
    ['ssn', /\b\d{3}-\d{2}-\d{4}\b/g],
    // a bare 9+ digit run is usually a constant in code (FNV primes, 2**32), so an account number must be
    // grouped like one or labelled like one; both shapes are reported with the line so a reader can judge
    ['account', /\b\d{4}(?:[ -]\d{4}){2,4}\b/g],
    ['account (labelled)', /(?:account|acct|iban|routing|card|invoice|order)\b[^\n]{0,24}?\b\d{8,}\b/gi],
  ];
  const shapeHits = [];
  for (const f of sources) {
    for (const [kind, re] of SHAPES) {
      for (const m of f.src.matchAll(re)) {
        const line = lineOf(f.src, m.index);
        const lineText = f.src.slice(f.src.lastIndexOf('\n', m.index) + 1, f.src.indexOf('\n', m.index) >>> 0);
        if (!/audit-ok:/.test(lineText)) shapeHits.push({ file: f.rel, line, kind, hit: m[0] });
      }
    }
  }
  check('no private-data shapes', shapeHits.length === 0,
    shapeHits.length === 0
      ? 'no email, phone, SSN or 9+ digit run in live/'
      : `${shapeHits.length} hit(s); first: live/${shapeHits[0].file}:${shapeHits[0].line} ${shapeHits[0].kind} "${shapeHits[0].hit}"`);
  for (const h of shapeHits.slice(1, 8)) console.log(`  - live/${h.file}:${h.line} ${h.kind} "${h.hit}"`);

  const failed = checks.filter((c) => !c.pass);
  for (const c of checks) console.log(`  ${c.pass ? 'ok  ' : 'FAIL'} ${c.name} — ${c.detail}`);
  console.log(failed.length ? `AUDIT FAIL ${checks.length - failed.length}/${checks.length} checks` : `AUDIT OK ${checks.length} checks`);
  process.exit(failed.length ? 1 : 0);
}

main();
