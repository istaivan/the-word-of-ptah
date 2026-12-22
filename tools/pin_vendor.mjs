#!/usr/bin/env node
/**
 * tools/pin_vendor.mjs — write tools/vendor_manifest.json from live/'s vendor folders.
 *
 *   node tools/pin_vendor.mjs --live live
 *
 * The audit gate excludes `**\/vendor/**` from the word-for-word comparison with the earlier games,
 * because a minified library is not this game's prose. In exchange it requires that every vendor file
 * is pinned by sha256 here. This script writes the pins; it does not decide that a pin is right — a
 * human still has to look at what was added. Run it after landing a library, then read the diff.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const i = argv.indexOf('--live');
const LIVE = path.resolve(i !== -1 && argv[i + 1] ? argv[i + 1] : 'live');
const OUT = path.join(HERE, 'vendor_manifest.json');
const VENDOR = /(^|\/)vendor\//i;
const SKIP_DIRS = new Set(['node_modules', 'dist-desktop', '.git', '__pycache__', 'target', 'Intermediate', 'Saved']);

function walk(dir, base) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) out.push(...walk(full, base)); continue; }
    const rel = path.relative(base, full).replace(/\\/g, '/');
    if (VENDOR.test(rel)) out.push({ abs: full, rel });
  }
  return out;
}

if (!fs.existsSync(path.join(LIVE, 'index.html')) && !fs.existsSync(LIVE)) {
  console.error(`pin_vendor: no ${LIVE}`);
  process.exit(2);
}
const files = walk(LIVE, LIVE);
const pins = {};
for (const f of files) pins[f.rel] = crypto.createHash('sha256').update(fs.readFileSync(f.abs)).digest('hex');
fs.writeFileSync(OUT, JSON.stringify(pins, null, 2) + '\n');
console.log(`wrote ${path.relative(process.cwd(), OUT)}: ${files.length} vendor file(s) pinned`);
for (const f of files) console.log(`  ${pins[f.rel].slice(0, 16)}...  ${f.rel}  (${(fs.statSync(f.abs).size / 1024).toFixed(0)} KB)`);
