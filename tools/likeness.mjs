#!/usr/bin/env node
/**
 * ptah_likeness.mjs — the v0.50 likeness contract, in code, with the parity vectors.
 *
 * The contract is written in AGENTS.md ("The likeness contract (v0.50)"):
 *
 *   a world and the Core are each eight non-negative integers, 0..255
 *   num = sum |a[i] - b[i]|
 *   den = sum (a[i] + b[i])
 *   likeness(a,b) = 1000                            when den == 0
 *                 = 1000 - floor(1000 * num / den)  otherwise
 *
 * This is Bray-Curtis similarity in permille, integer-only, symmetric.
 *
 * Why this file exists: the formula is easy to write four different ways
 * (float vs integer division, Math.floor vs truncation, 0/0 vs 1000) and every
 * one of them passes a casual eyeball. The eight vectors below are the public
 * parity set; any port (JS, C in wasm, the Python tools) must agree with all
 * eight. `node tools/ptah_likeness.mjs` is the gate; exit 0 only on 8/8.
 *
 * Usage:
 *   node ptah_likeness.mjs                 # run the parity set, print a table
 *   node ptah_likeness.mjs --json          # machine-readable
 *   node ptah_likeness.mjs --vectors       # print the vectors as JSON
 *
 * Imported by ptah_visit.mjs, ptah_sim.mjs and (once it exists) verified
 * against the game's own implementation through the live page.
 */

export const VECTORS = [
  { a: [0, 0, 0, 0, 0, 0, 0, 0], b: [0, 0, 0, 0, 0, 0, 0, 0], want: 1000, why: 'both empty: den == 0' },
  { a: [10, 20, 30, 40, 50, 60, 70, 80], b: [10, 20, 30, 40, 50, 60, 70, 80], want: 1000, why: 'identical' },
  { a: [255, 0, 0, 0, 0, 0, 0, 0], b: [0, 255, 0, 0, 0, 0, 0, 0], want: 0, why: 'disjoint mass' },
  { a: [12, 7, 0, 31, 5, 9, 2, 18], b: [10, 10, 10, 10, 10, 10, 10, 10], want: 647, why: 'uneven against even' },
  { a: [40, 0, 3, 0, 25, 1, 0, 60], b: [20, 20, 20, 20, 20, 20, 20, 20], want: 443, why: 'spiky against even' },
  { a: [1, 1, 1, 1, 1, 1, 1, 1], b: [255, 255, 255, 255, 255, 255, 255, 255], want: 8, why: 'small against full' },
  { a: [3, 1, 4, 1, 5, 9, 2, 6], b: [2, 7, 1, 8, 2, 8, 1, 8], want: 648, why: 'pi against e' },
  { a: [100, 90, 80, 70, 60, 50, 40, 30], b: [30, 40, 50, 60, 70, 80, 90, 100], want: 693, why: 'mirror' },
];

/** Integer Bray-Curtis similarity in permille, exactly as AGENTS.md states it. */
export function likeness(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
    throw new TypeError('likeness: both vectors must be arrays of the same length');
  }
  let num = 0;
  let den = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    const y = b[i];
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0) {
      throw new RangeError(`likeness: vector element ${i} is not a non-negative integer`);
    }
    num += Math.abs(x - y);
    den += x + y;
  }
  if (den === 0) return 1000;
  return 1000 - Math.floor((1000 * num) / den);
}

/** The price a world pays for a word: how much less it resembles itself. */
export function price(before, after) {
  return 1000 - likeness(before, after);
}

/** Run the whole parity set. Returns { ok, rows }. */
export function parity() {
  const rows = VECTORS.map((v) => {
    const got = likeness(v.a, v.b);
    const sym = likeness(v.b, v.a);
    return { ...v, got, symmetric: got === sym, ok: got === v.want && got === sym };
  });
  return { ok: rows.every((r) => r.ok), rows };
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const argv = process.argv.slice(2);
  if (argv.includes('--vectors')) {
    console.log(JSON.stringify(VECTORS, null, 2));
    process.exit(0);
  }
  const { ok, rows } = parity();
  if (argv.includes('--json')) {
    console.log(JSON.stringify({ ok, rows }, null, 2));
    process.exit(ok ? 0 : 1);
  }
  console.log('PTAH LIKENESS — Bray-Curtis in permille, integer-only');
  let pass = 0;
  for (const r of rows) {
    const mark = r.ok ? 'ok  ' : 'FAIL';
    if (r.ok) pass += 1;
    console.log(`  ${mark} ${String(r.want).padStart(4)} got ${String(r.got).padStart(4)}  [${r.a.join(',')}] vs [${r.b.join(',')}]  (${r.why})`);
  }
  console.log(`LIKENESS DONE ${pass}/${rows.length} vectors agree`);
  process.exit(ok ? 0 : 1);
}
