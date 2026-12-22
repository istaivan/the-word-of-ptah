#!/usr/bin/env node
/**
 * tools/simrun.mjs — the battery's `sim` row: the rules played headlessly, three seeds, leave vs speak.
 *
 *   node tools/simrun.mjs            # three seeds against live/src/ptah-test.js
 *   node tools/simrun.mjs 5          # five seeds
 *   node tools/simrun.mjs 3 --sim swarm/staging/claude/sim/ptah-test.js   # rehearsal before landing
 *
 * The rules and their page surface are claude's (`makeSurface`), written to the `window.PTAH_TEST`
 * contract in harness/probe_protocol.mjs. This wrapper only holds the page window in Node and runs the
 * same Tier 1 protocol the headless browser runs, once per seed, so a rule that breaks determinism,
 * silence, the one act, or the likeness contract fails here before any shader is compiled.
 *
 * Exit 0 only when every seed passes every check. Last line: `SIM OK <n> seeds · <checks> checks`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import runProtocol from './probe_protocol.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const args = process.argv.slice(2);
const nArg = args.find((a) => /^\d+$/.test(a));
const SEEDS = Math.max(1, Number(nArg || 3));
const i = args.indexOf('--sim');
const simRel = i !== -1 && args[i + 1] ? args[i + 1] : (process.env.PTAH_SIM || 'live/src/ptah-test.js');
const simPath = path.isAbsolute(simRel)
  ? simRel
  : path.resolve(i !== -1 ? process.cwd() : ROOT, simRel);

if (!fs.existsSync(simPath)) {
  console.error(`SIM FAIL the rules are not at ${simPath}`);
  console.error('  the landing path is live/src/ptah-test.js (+ sim.js beside it); for a rehearsal use --sim <path>');
  process.exit(2);
}
const version = (() => {
  try { return fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim(); } catch { return '0.50'; }
})();

const mod = await import(pathToFileURL(simPath).href);
if (typeof mod.makeSurface !== 'function') {
  console.error(`SIM FAIL ${simPath} does not export makeSurface({ version })`);
  process.exit(2);
}

let checks = 0;
let failed = 0;
const bad = [];
console.log(`SIM ${path.relative(ROOT, simPath).replace(/\\/g, '/')} · ${SEEDS} seeds · v${version}`);
for (let k = 1; k <= SEEDS; k++) {
  const seed = `ptah-sim-${k}`;
  const surface = mod.makeSurface({ version });
  globalThis.window = { PTAH_TEST: surface };
  let r;
  try {
    r = await runProtocol((code) => (0, eval)(code), { seed, version });
  } finally {
    delete globalThis.window;
  }
  checks += r.checks.length;
  const no = r.checks.filter((c) => !c.ok);
  failed += no.length;
  console.log(`  seed ${seed}: ${r.checks.length - no.length}/${r.checks.length} ${r.marker}`);
  for (const c of no) {
    bad.push(`${seed} ${c.name}: ${c.detail}`);
    console.log(`    FAIL ${c.name} — ${c.detail}`);
  }
  for (const f of r.findings) {
    console.log(`    note ${f.word}: likeness ${f.likeness_before} -> ${f.likeness_after} · world price ${f.world_price}/1000`);
  }
}
console.log(failed
  ? `SIM FAIL ${SEEDS - new Set(bad.map((b) => b.split(' ')[0])).size}/${SEEDS} seeds · ${failed} failing check(s)`
  : `SIM OK ${SEEDS} seeds · ${checks} checks · PTAH_SMOKE_SUCCESS`);
process.exit(failed ? 1 : 0);
