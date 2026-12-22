#!/usr/bin/env node
/**
 * tools/smoke.mjs — the battery's `smoke` row: the landed visit harness against the landed `live/`.
 *
 *   node tools/smoke.mjs
 *
 * It runs tools/visit.mjs (headless Chrome over CDP, no node_modules) against `live/index.html?ptah_probe=1`,
 * keeps the report in `_out/smoke-report.json`, and prints one final line the battery can quote:
 * `SMOKE OK 8/8 · PTAH_SMOKE_SUCCESS` or `SMOKE FAIL …`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const liveArg = process.argv.indexOf('--live');
const live = liveArg !== -1 && process.argv[liveArg + 1]
  ? path.resolve(process.argv[liveArg + 1])
  : path.join(ROOT, 'live');
if (!fs.existsSync(path.join(live, 'index.html'))) {
  console.error(`SMOKE FAIL no ${path.join(live, 'index.html')}`);
  process.exit(2);
}
fs.mkdirSync(path.join(ROOT, '_out'), { recursive: true });
const r = spawnSync(process.execPath, [path.join(HERE, 'visit.mjs'), '--live', live,
  '--report', path.join(ROOT, '_out', 'smoke-report.json')], { cwd: ROOT, encoding: 'utf8' });
process.stdout.write(r.stdout || '');
process.stderr.write(r.stderr || '');
const out = r.stdout || '';
const okLine = out.split(/\r?\n/).find((l) => l.startsWith('VISIT ')) || '';
const pass = r.status === 0 && /PTAH_SMOKE_SUCCESS/.test(out);
if (okLine) console.log(okLine);
console.log(pass ? 'SMOKE OK PTAH_SMOKE_SUCCESS' : `SMOKE FAIL exit=${r.status} PTAH_SMOKE_FAILED`);
process.exit(pass ? 0 : 1);
