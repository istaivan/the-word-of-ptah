#!/usr/bin/env node
/**
 * v051_gate.mjs — unified v0.51 gates runner (career + dual-mode + hall-wire + preserve-minimal).
 *
 *   node swarm/staging/opencode/v051-release-prep/v051_gate.mjs [--live live] [--career <path>]
 *
 * Runs all four headless v0.51 checks in sequence and prints a single clean summary line:
 *   V051 GATE OK 4/4 suites
 */
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const HERE = import.meta.dirname;
// Staged original lived under swarm/staging/opencode/v051-release-prep/ (ROOT = ../../../..).
// Harvested into tools/ — ROOT is one level up. Probes stay in OpenCode staging (read-only).
const ROOT = path.resolve(HERE, '..');
const PROBES = path.join(ROOT, 'swarm/staging/opencode/v051-probes');
const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf(`--${n}`); return i !== -1 && argv[i + 1] ? argv[i + 1] : d; };
const LIVE = path.resolve(arg('live', path.join(ROOT, 'live')));
const CAREER = arg('career', path.join(ROOT, 'live/src/career.js'));

const SUITES = [
  ['career_probe', path.join(PROBES, 'career_probe.mjs'), ['--career', CAREER]],
  ['dual_mode_probe', path.join(PROBES, 'dual_mode_probe.mjs'), ['--career', CAREER]],
  ['hall_wire_probe', path.join(PROBES, 'hall_wire_probe.mjs'), ['--career', CAREER]],
  ['minimal_gate', path.join(PROBES, 'minimal_gate.mjs'), ['--live', LIVE]],
];

let ok = 0;
for (const [name, script, args] of SUITES) {
  try {
    const out = execFileSync(process.execPath, [script, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const last = out.trim().split(/\r?\n/).pop();
    console.log(`  ok   ${name} :: ${last}`);
    ok++;
  } catch (e) {
    const out = (String(e.stdout || '') + '\n' + String(e.stderr || '')).trim().split(/\r?\n/).pop();
    console.log(`  FAIL ${name} :: ${out}`);
  }
}
console.log(ok === SUITES.length ? `V051 GATE OK ${ok}/${SUITES.length} suites` : `V051 GATE FAIL ${ok}/${SUITES.length} suites`);
process.exit(ok === SUITES.length ? 0 : 1);
