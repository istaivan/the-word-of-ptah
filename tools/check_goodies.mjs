// check_goodies.mjs: v0.50 has no PDF goodies. This row is not a pass for something nobody looked at: it reads what a player is told, and fails if
// any of it promises a download that is not there, or if a PDF is in the game that no one has listed.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), bad = [];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const pdfs = walk(path.join(root, 'live')).filter((f) => /\.pdf$/i.test(f));
for (const f of pdfs) bad.push('a PDF nobody listed: ' + path.relative(root, f));
const told = ['README.md', 'itch_description.txt', 'live/index.html', 'live/src/say.js', 'live/src/words.js'].map((f) => path.join(root, f));
for (const f of told) { if (!fs.existsSync(f)) { bad.push('missing: ' + path.relative(root, f)); continue; } if (/\bPDFs?\b|\bgoodies\b|\bartbook\b/i.test(fs.readFileSync(f, 'utf8'))) bad.push(path.relative(root, f) + ' promises one'); }
for (const b of bad) console.log('  not ok: ' + b);
console.log(bad.length ? 'GOODIES FAIL ' + bad.length : `GOODIES OK none in this cut, and none promised in ${told.length} places`);
process.exit(bad.length ? 1 : 0);
