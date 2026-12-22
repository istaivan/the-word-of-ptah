// verify_asar_v051.mjs — v0.51 drop-in replacement for tools/verify_asar.mjs (staged by opencode).
// Fixes the hardcoded 8-face check so Copilot's H9 speaker.webp (9th face) passes, and verifies
// v0.51's new modules (career.js, posting.js, world/face.js, glass-pages.js) are packed in app.asar.
//   node tools/verify_asar.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const asar = require('@electron/asar');
const file = path.join(ROOT, 'dist-desktop', 'win-unpacked', 'resources', 'app.asar');
if (!fs.existsSync(file)) { console.log('ASAR MISSING', file); process.exit(1); }
const list = asar.listPackage(file).map((p) => p.split(path.sep).join('/'));
const has = (p) => list.includes(p);
const V = fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim();
const ver = asar.extractFile(file, path.join('live', 'src', 'version.js')).toString();
const count = (re) => list.filter((p) => re.test(p)).length;

const hasSpeakerOnDisk = fs.existsSync(path.join(ROOT, 'live', 'src', 'faces', 'speaker.webp'));
const wantFaces = hasSpeakerOnDisk ? 9 : 8;
const hasGlassPages = has('/live/src/shell/glass-pages.js') || has('/live/src/glass-pages.js');

const checks = [
  ['index.html', has('/live/index.html')],
  ['the rules and the page', ['sim', 'visit', 'speech', 'words', 'scenes', 'views', 'career', 'posting'].every((f) => has(`/live/src/${f}.js`)) && hasGlassPages],
  ['desktop main', has('/desktop/main.cjs')],
  ['version ' + V, ver.includes(`VERSION = '${V}'`)],
  ['the planet: three.js, world and v0.51 faces', has('/live/src/world/world.js') && has('/live/src/world/face.js') && has('/live/src/world/vendor/three.module.min.js') && has('/live/src/world/vendor/three-LICENSE.txt')],
  ['the places: Phaser and three paintings', has('/live/src/places/vendor/phaser.min.js') && has('/live/src/places/vendor/PHASER_LICENSE.md') && count(/^\/live\/src\/places\/assets\/backdrops\/.*\.webp$/) === 3],
  ['80 recordings, as Opus', count(/^\/live\/assets\/music\/.*\.opus$/) === 80],
  ['no second copy of the music', !list.some((p) => p.endsWith('.ogg') || p.endsWith('.mp3'))],
  ['200 MIDIs and their licences', count(/^\/live\/src\/midi\/.*\.mid$/) === 200 && has('/live/src/midi/LICENSES.md')],
  ['the Forth', has('/live/src/forth/forth.wasm') && has('/live/src/forth/likeness.fth')],
  ['the FITS plates', has('/live/src/plate/fits.js') && has('/live/src/plate/plate.js')],
  [`the faces (${wantFaces} webp${hasSpeakerOnDisk ? ', incl. speaker.webp' : ''})`, count(/^\/live\/src\/faces\/.*\.webp$/) === wantFaces && (!hasSpeakerOnDisk || has('/live/src/faces/speaker.webp'))],
  ['none of the team\'s papers', !list.some((p) => p.startsWith('/swarm'))],
];

let ok = true;
for (const [n, v] of checks) { console.log(`${v ? 'ok ' : 'NOT'} ${n}`); if (!v) ok = false; }
console.log(`ASAR ${ok ? 'OK' : 'FAIL'} · ${list.length} entries`);
process.exit(ok ? 0 : 1);
