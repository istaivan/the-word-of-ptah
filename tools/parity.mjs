// parity.mjs: the battery's parity row. The rules live in live/src/sim.js. The C kernel, as Wasm, has to walk every one of the written cases
// to the same numbers, and the Forth has to measure the same likeness. The Forth is loaded by the game. The C kernel is not: it is a
// second witness to the rules, and the Unreal module is built around it.
import fs from 'node:fs';
import * as sim from '../live/src/sim.js';
import { loadKernel } from '../kernel/loader.js';
import { loadTape } from '../live/src/forth/tape.js';
const at = (f) => new URL(f, import.meta.url), fail = (m) => { console.log('PARITY FAIL ' + m); process.exit(1); };
const { cases, flat, tune } = JSON.parse(fs.readFileSync(at('../kernel/parity-cases.json'), 'utf8'));
if (JSON.stringify(tune) !== JSON.stringify(sim.TUNE) || JSON.stringify(flat) !== JSON.stringify(sim.FLAT)) fail('the written cases are from other rules than live/src/sim.js');
const c = await loadKernel(fs.readFileSync(at('../kernel/ptah_kernel.wasm')));
for (const k of cases) {
  const ours = sim.playScript(k.seed, k.acts).after, theirs = [c.simInit(k.rng0)];
  for (const act of k.acts) { if (c.simDone()) break; theirs.push(c.simStep(...act)); }
  const want = k.after[k.after.length - 1], a = ours[ours.length - 1], b = theirs[theirs.length - 1];
  for (let i = 0; i < flat.length; i++) if (a[i] !== want[i] || b[i] !== want[i]) fail(`${k.seed} ${flat[i]}: written ${want[i]}, rules ${a[i]}, C ${b[i]}`);
}
const tape = await loadTape({ wasm: fs.readFileSync(at('../live/src/forth/forth.wasm')), source: fs.readFileSync(at('../live/src/forth/likeness.fth'), 'utf8') });
let n = 0;
for (let i = 0; i < 1000; i++) { const s = sim.newJourney('parity-' + i), want = sim.likeness(s.summary, s.core); if (tape.likeness(s.summary, s.core) !== want || c.likeness(s.summary, s.core) !== want) fail('likeness of world ' + i); n++; }
console.log(`PARITY OK C kernel ${cases.length}/${cases.length} journeys, Forth and C ${n}/${n} likenesses, against the rules`);
