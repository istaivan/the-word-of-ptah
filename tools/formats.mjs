// formats.mjs: the battery's format row, run on the files the game itself loads.
import fs from 'node:fs';
import { decodePlate, encodePlate } from '../live/src/plate/plate.js';
import { readMidi } from '../live/src/shell/midi.js';
import * as sim from '../live/src/sim.js';
const bad = [];
let plates = 0, pieces = 0, notes = 0;
for (let i = 0; i < 300; i++) {
  const s = sim.newJourney('plate-' + i), f = encodePlate({ counts: s.world, visit: s.visit, seed: sim.hashSeed(s.seed) }), back = decodePlate(f);
  if (f.length % 2880 || back.counts.join() !== s.world.join() || back.seed !== sim.hashSeed(s.seed)) bad.push('plate ' + i); else plates++;
}
const dir = new URL('../live/src/midi/', import.meta.url);
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.mid'))) { try { const m = readMidi(fs.readFileSync(new URL(encodeURIComponent(f), dir))); if (!m.notes.length) throw new Error('no notes'); pieces++; notes += m.notes.length; } catch (e) { bad.push(f + ' ' + e.message); } }
if (pieces !== 200) bad.push('MIDI files: ' + pieces);
for (const b of bad.slice(0, 10)) console.log('  not ok: ' + b);
console.log(bad.length ? 'FORMATS FAIL ' + bad.length : `FORMATS OK FITS plates written and read ${plates}/300, MIDI read ${pieces}/200 (${notes} notes)`);
process.exit(bad.length ? 1 : 0);
