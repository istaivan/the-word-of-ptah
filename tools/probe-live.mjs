// v0.52 (claude): the same checks, with the plain words the glass now uses. Each changed pattern is listed in swarm/reports/v052-prose.md.
// probe-live.mjs: plays whole journeys through the page in live/.   node tools/probe-live.mjs --live live
// probe-thin.mjs: puts the thin path together in a temp folder with land.mjs and plays it through the glass.
//   node probe-thin.mjs [--shots <folder>] [--live <folder already in the shape of live/>]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Q, shotsFrom, sleep, tally, withChrome } from './chrome.mjs';

const t = tally(), { check } = t, argv = process.argv;
const given = argv.includes('--live') ? path.resolve(argv[argv.indexOf('--live') + 1]) : null;
const root = given || fs.mkdtempSync(path.join(os.tmpdir(), 'ptah-thin-'));
const land = (...a) => { try { return execFileSync(process.execPath, [path.join(import.meta.dirname, 'land.mjs'), root, '--quiet', ...a], { encoding: 'utf8' }); } catch (e) { return String(e.stdout); } };
if (!given) {
  check('land: it lands', /^LANDED \d+ files/.test(land()));
  check('land: landing the same files again is no clash', /^LANDED/.test(land()));
  const f = path.join(root, 'src/say.js'), was = fs.readFileSync(f);
  fs.writeFileSync(f, '// somebody else’s');
  check('land: a file somebody changed is listed and left alone', /NOT LANDED[\s\S]*src\/say\.js/.test(land()) && fs.readFileSync(f, 'utf8').startsWith('// somebody'));
  fs.writeFileSync(f, was);
}

await withChrome(root, async ({ base, send, run, until, key, type, click, size, shot, open, label, errors, onRequest }) => {
  const button = (text) => `[...document.querySelectorAll('button')].find((b) => b.textContent.includes(${JSON.stringify(text)}))`;
  const at = () => run(`${Q('.v-top h2')}.textContent`), said = () => run(`${Q('.v-said')}.innerText`);
  const lifeNow = () => run(`Number(${Q('.v-top b')}.textContent)`);
  const clear = () => run('!document.querySelector(".sh-panel")');
  await size(1280, 720);

  // ── a player arrives, always in the same world, so that a pass or a failure is never luck ──
  await open('index.html?seed=reed', `!!${Q('.sh-splash')}`);
  check('title: the name of the game is on it', /The Word of Ptah/.test(await run(`${Q('.v-title')}.innerText`)));
  check('title: the test surface is not left out for players', await run('window.PTAH_TEST === undefined'));
  await shot('1-title');
  await key('ArrowRight'); await shot('2-how');
  await key('Enter');
  check('visit: one key from the title to the first visit', await until(`!${Q('.sh-panel')}`) && await at() === 'Visit 1 of 12');
  const first = await said();
  check('visit: the summary says what and where, and what silence may cost', /Problem: there is too little/.test(first) && /cost about \d+ life/.test(first), first);
  check('voices: two people speak, and their offices are given', await run(`document.querySelectorAll('.v-voice').length`) === 2 && /Justina, who writes the reports/.test(first), first);
  check('visit: the trait it names is already chosen', first.includes(await run(`${Q('.v-trait input:checked')}.value`)));
  if (!fs.existsSync(path.join(root, 'src/musicdb.js'))) check('bar: with no recordings, no service is lit', await run(`[...document.querySelectorAll('.mb-services button')].every((b) => b.disabled)`));
  check('visit: four words and silence', await run(`document.querySelectorAll('.v-acts button').length`) === 5);
  await shot('3-visit');
  await key('Enter');
  check('visit: the years do not pass before an act', await at() === 'Visit 1 of 12');

  // ── the first silence ──
  await key('5');
  const m = /The report said (\d+)\. The original says (\d+)/.exec(await said());
  check('silence: the plate differs from what she was told', !!m && m[1] !== m[2], await said());
  check('silence: and the number on the glass is put right', m && await run(`${Q('.v-trait:has(input:checked) output')}.textContent`) === m[2]);
  check('glass: the way on is one line', await run(`${Q('.v-next')}.getBoundingClientRect().height`) < 50);
  await shot('4-plate');
  await key('1');
  check('visit: the one act is spent', /You checked the original record/.test(await said()) && await run(`document.querySelectorAll('.v-acts button').length`) === 1);
  await key('Enter');
  check('years: the next visit comes, and says what the years did', await at() === 'Visit 2 of 12' && /Thirty years have passed/.test(await said()), await said());

  // ── a word, by mouse, over a trait chosen by hand ──
  await click(`document.querySelectorAll('.v-trait')[3]`);
  await click(`document.querySelectorAll('.v-acts button')[0]`);
  check('word: it falls where it was sent', /You used Warmth on song/.test(await said()), await said());
  check('word: and the act is spent', await run(`${Q('.v-acts')}.innerText`).then((s) => /Go to the next visit/.test(s)));

  // ── keeping it ──
  await key('Escape');
  check('pause: it opens', await label() === 'Paused');
  await key('k'); await until(`document.activeElement === ${Q('.sh-panel input')}`);
  await type('first world'); await key('Enter');
  check('keep: the pause says it is kept', await until(`/Saved\./.test(document.body.innerText)`));
  await key('Escape');
  const mark = { at: await at(), life: await lifeNow(), said: await said() };
  await open('index.html?seed=reed', `!!${Q('.sh-splash')}`);
  await key('j'); await until(`!!${Q('.sh-open')}`); await shot('5-shelf'); await key('Enter'); await until(`!${Q('.sh-panel')}`);
  check('keep: after a reload the journey is where it was, act spent and all', await at() === mark.at && await lifeNow() === mark.life && await said() === mark.said, [mark, await said()]);
  await key('Enter');
  check('keep: it goes on', await at() === 'Visit 3 of 12');

  // ── the rest of it, silence for the most part, until the room opens and the twelve are done ──
  let rooms = 0;
  for (let i = 0; i < 80 && !/end of the journey/.test(await label() || ''); i++) {
    if (await label() === 'Conference') {
      rooms++;
      if (rooms === 1) {
        await key('Escape');
        check('room: it cannot be walked out of', await label() === 'Conference');
        await key('s');
        const years = await run(`(() => { const r = [...document.querySelectorAll('.v-table tr')].map((tr) => [...tr.children].slice(1).map((c) => Number(c.textContent))); const b = ${Q('.v-scroll')}; return { visits: r[0], told: r[1], truth: r[2], whole: b.scrollHeight <= b.clientHeight + 1, marked: document.querySelectorAll('.v-off').length }; })()`);
        check('room: stapling shows every visit so far, whole, with what was false marked', years.visits.length === Number((await at()).split(' ')[1]) && years.whole && years.marked === years.told.filter((v, i) => v !== years.truth[i]).length && years.marked >= 1, years);
        await shot('6-room');
        await key('3');
        check('room: no reading can be taken before the three are heard', await label() === 'Conference' && await run(`document.querySelectorAll('.v-table').length`) === 1);
        await key('Enter');
        check('room: three positions, and the dissent answered', await run(`document.querySelectorAll('.v-room button strong').length`) === 3 && await run(`document.querySelectorAll('.v-room .v-voice').length`) >= 2);
        const tall = await run(`(() => { const p = ${Q('.sh-panel')}; return [p.scrollHeight, p.clientHeight]; })()`);
        check('room: all of it is on one screen', tall[0] <= tall[1] + 1, tall);
        await shot('6-room-positions');
        await key('3'); await shot('6-room-close');
        check('room: something is said about the choice', await run(`document.querySelectorAll('.v-room .v-voice').length`) >= 2 && await label() === 'Conference');
        await key('Enter');
        check('room: a reading is adopted and the visit goes on', await clear());
        await key('Enter');
        if (await clear()) check('room: after the Threshold, no words', /a visit without words/.test(await said()) && await run(`document.querySelectorAll('.v-acts button').length`) === 1, await said());
      } else { await key('Enter'); await key('1'); await key('Enter'); }
      continue;
    }
    await key('5');
    if (await label() !== 'Conference') await key('Enter');
  }
  check('journey: it reached the room at least once on the way', rooms > 0, rooms);
  check('end: the last visit brings the end', await label() === 'The end of the journey', await label());
  await shot('7-end');
  const score = await run(`${Q('.sh-score')}.textContent`);
  check('end: the score, and what was told against what was true', /^[\d,]+$/.test(score) && await run(`document.querySelectorAll('.v-table tr').length`) === 9, score);
  await key('Enter');
  check('end: the score asks for a name', await until(`!!${Q('.sh-initials')}`));
  await type('jev'); await key('Enter');
  check('end: and the name is in the Hall, lit', await until(`!!${Q('.sh-lit')}`) && (await run(`${Q('.sh-lit')}.innerText`)).includes(score));
  check('end: Claudia has a word about it, and the Hall is still on one screen', await run(`document.querySelectorAll('.sh-panel .v-voice').length`) === 1 && await run(`(() => { const p = ${Q('.sh-panel')}; return p.scrollHeight <= p.clientHeight + 1; })()`));
  await shot('8-hall');
  await key('Escape');
  check('end: and then the title', await until(`!!${Q('.v-title')}`));
  check('end: the finished journey has left the shelf', await run(`Object.keys(localStorage).filter((k) => k.startsWith('ptah.journey')).length`) === 0);
  await key('Enter'); await until(`!${Q('.sh-panel')}`);
  check('again: a new journey starts at the beginning, and the Speaker is greeted as one who has been before', await at() === 'Visit 1 of 12' && /This is a different world|Welcome back|Another world\. You know/.test(await said()), await said());

  // ── the checks' own door ──
  await open('index.html?ptah_probe=1', '!!window.PTAH_TEST');
  check('probe: the surface is there, ready, and checks itself', await run(`window.PTAH_TEST.ready.then(() => window.PTAH_TEST.selfCheck().ok)`));
  await run(`window.PTAH_TEST.start('abc'); window.PTAH_TEST.speak('a Bend', { trait: 'salt' })`);
  check('probe: what a check does is drawn on the glass', /You used a Bend on salt/.test(await said()), await said());

  await run(`PTAH_TEST.start('abc')`);
  const thinking = await said(); await run('PTAH_IDLE()');
  check('waiting: a remark takes the second voice’s place, once', await said() !== thinking && await run(`document.querySelectorAll('.v-voice').length`) === 2 && await (async () => { const a = await said(); await run('PTAH_IDLE()'); return a === await said(); })(), await said());
  await run(`PTAH_TEST.speak('Warmth')`); await run('PTAH_IDLE()');
  check('waiting: and nobody remarks on a visit already spent', /You used Warmth/.test(await said()) && await run(`document.querySelectorAll('.v-voice').length`) === 1);

  // ── it fits ──
  for (const [w, h] of [[1280, 720], [960, 600], [640, 480], [390, 844]]) {
    await size(w, h); await open('index.html?ptah_probe=1', '!!window.PTAH_TEST'); await sleep(80);
    const f = await run(`(() => { const g = ${Q('#game')}, b = ${Q('.mb')}.getBoundingClientRect(); return { wide: document.documentElement.scrollWidth <= innerWidth && g.scrollWidth <= g.clientWidth, apart: g.getBoundingClientRect().bottom <= b.top + 1, whole: ${w} < 1000 || g.scrollHeight <= g.clientHeight + 1 }; })()`);
    check(`fit: ${w}x${h}`, Object.values(f).every(Boolean), f);
    await shot(`fit-${w}x${h}`);
  }
  check('no script error on any page', errors.length === 0, errors);

  // ── the pictures: stand-ins that write down what they were shown ──
  if (!given) {
  const hangUp = (text) => fs.writeFileSync(path.join(root, 'src/views.js'), text);
  const was = fs.readFileSync(path.join(root, 'src/views.js'), 'utf8');
  const log = `const log = (window.SEEN = []); const box = (el, c) => { const b = document.createElement('canvas'); b.style.cssText = 'width:100%;height:100%;background:' + c; el.append(b); log.push(['size', el.clientWidth, el.clientHeight]); };`;
  hangUp(`${log}
    export const VIEWS = {
      orbit: async () => (el) => { box(el, 'teal'); return { set: (w) => log.push(['orbit', w.join()]), pulse: (w) => log.push(['pulse', w]) }; },
      ground: async () => ({ CONFERENCE_PLACE: 'room', placeFor: (n, seed) => (n % 2 ? 'shore' : 'court'), mountPlace: (el) => { box(el, 'sienna'); return { set: (p, w) => log.push(['ground', p, w.join()]), readAt: (t) => log.push(['read', t]) }; } }),
    };`);
  await size(1280, 720);
  await open('index.html?ptah_probe=1', '!!window.PTAH_TEST'); await run('PTAH_TEST.ready');
  const last = (kind) => run(`SEEN.filter((s) => s[0] === '${kind}').at(-1)`), state = () => run('PTAH_TEST.state()');
  let s = await state();
  check('pictures: orbit is drawn from what was told', (await last('orbit'))[1] === s.summary.join() && s.summary.join() !== s.world.join());
  check('pictures: the ground is drawn from what is there', (await last('ground'))[2] === s.world.join() && (await last('ground'))[1] === 'shore');
  const frame = await run(`SEEN.filter((s) => s[0] === 'size')`);
  check('pictures: both frames have their size before they are filled, and the place is 16:9', frame.every((f) => f[1] > 200 && f[2] > 100) && frame.some((f) => Math.abs(f[1] / f[2] - 16 / 9) < 0.02), frame);
  const roomFor = `(() => { const g = ${Q('#game')}; return { g: [g.scrollHeight, g.clientHeight], wide: g.scrollWidth <= g.clientWidth }; })()`;
  const fit = await run(roomFor);
  check('pictures: the visit still fits one screen at 1280x720', fit.g[0] <= fit.g[1] + 1 && fit.wide, fit);
  await shot('pictures');
  const drawn = (await run('SEEN.length'));
  await key('ArrowDown');
  check('pictures: choosing a trait does not redraw them', await run('SEEN.length') === drawn);
  await key('1');
  check('pictures: a word is felt from orbit', (await last('pulse'))[1] === 'Warmth');
  for (let i = 0; i < 30 && await label() !== 'Conference'; i++) { await key('Enter'); await key('5'); }
  check('pictures: a plate read is looked at on the ground', (await last('read'))[0] === 'read');
  check('pictures: the conference sits in its own place, and the place can be seen', (await last('ground'))[1] === 'room' && await run(`${Q('.v-beside')}.getBoundingClientRect().left >= ${Q('.v-ground')}.getBoundingClientRect().right && ${Q('.v-beside')}.getBoundingClientRect().top >= ${Q('.v-top')}.getBoundingClientRect().bottom && ${Q('.v-beside')}.getBoundingClientRect().left <= ${Q('.v-orbit')}.getBoundingClientRect().left`));
  await shot('pictures-room');
  await key('Enter'); await shot('pictures-room-positions');
  const beside = await run(`(() => { const p = ${Q('.v-beside')}; return [p.scrollHeight, p.clientHeight]; })()`);
  check('pictures: the three positions fit beside the place', beside[0] <= beside[1] + 1, beside);
  await key('1'); await key('Enter');
  check('pictures: and then back to where the visit was', (await last('ground'))[1] !== 'room');
  for (const [w, h] of [[1920, 1080], [960, 600], [390, 844]]) { await size(w, h); await open('index.html?ptah_probe=1', '!!window.PTAH_TEST'); await run('PTAH_TEST.ready'); await sleep(80); const f = await run(roomFor); check(`pictures: ${w}x${h} does not spill sideways`, f.wide && (w < 1900 || f.g[0] <= f.g[1] + 1), f); await shot(`pictures-${w}`); }
  await size(1280, 720);

  // ── and pictures that fail ──
  for (const [what, orbit] of [['will not load', `() => import('./no-such-file.js')`], ['breaks as it is made', `async () => () => { throw new Error('no WebGL'); }`], ['breaks while it is up', `async () => (el) => { el.append('x'); return { set() { throw new Error('lost'); } }; }`]]) {
    hangUp(`export const VIEWS = { orbit: ${orbit}, ground: null };`);
    const before = errors.length;
    await open('index.html?ptah_probe=1', '!!window.PTAH_TEST'); await run('PTAH_TEST.ready');
    await key('1'); await key('Enter');
    check(`pictures: one that ${what} is put away and the game goes on`, await at() === 'Visit 2 of 12' && await run(`!document.body.classList.contains('has-orbit') && !${Q('.v-orbit')}.hasChildNodes()`) && errors.length === before, errors.slice(before));
  }

  }

  // ── and every real picture together: the whole game, start to finish ──
  const roomFor = `(() => { const g = ${Q('#game')}; return { g: [g.scrollHeight, g.clientHeight], wide: g.scrollWidth <= g.clientWidth }; })()`;
  if (!given) fs.writeFileSync(path.join(root, 'src/linecount.js'), `export const TALLY = { rows: [{ lang: 'JavaScript', lines: 5000, files: 20 }, { lang: 'Forth', lines: 27, files: 1 }], hand: 5027 };`);
  if (!given) { const all = land('--with', 'world,places,faces,cabinet,forth', '--over'); check('whole: it lands with every picture', /with world, places, faces, cabinet, forth/.test(all), all); }
  else if (!/orbit: true, ground: true, plate: true, faces: true, cabinet: true/.test(fs.readFileSync(path.join(root, 'src/views.js'), 'utf8'))) { console.log('  NOT RUN the whole game with its pictures: views.js does not have them all on'); return; }
  const before = errors.length, outside = [];
  onRequest((url) => { if (!url.startsWith(base) && !/^(data|blob):/.test(url)) outside.push(url); });
  await size(1280, 720);
  await open('index.html?seed=reed', `!!${Q('.sh-splash')}`); await until(`${Q('.v-portrait')}.naturalWidth > 0`); await shot('whole-1-title');
  if (fs.existsSync(path.join(root, 'src/linecount.js'))) {
    await key('ArrowLeft');
    const made = await run(`${Q('.sh-page')}.innerText`);
    // LINE COUNT is last; kicker says "How this was made · N · N". Credit line names AI models (SAY.madeBy on page, or linesSub era).
    check('whole: the last opening page is the line count, and it says who wrote the code',
      (/How this was made|What this is made of/.test(made) && /JavaScript/.test(made) && /Line count/i.test(made) && !/hand.?written/i.test(made))
      || (/written by AI models/.test(made) && /JavaScript/.test(made)), made.slice(0, 300));
    await shot('whole-0-made');
    await key('Escape');
  }
  const playing = () => run(`[...document.querySelectorAll('.mb-title, .mb-album')].map((e) => e.textContent).join(' ')`), atTitle = await playing();
  const recordings = fs.existsSync(path.join(root, 'src/musicdb.js'));
  check('whole: the bar names what is playing', recordings ? /#\d{4}/.test(await run(`${Q('.mb-tags')}.textContent`)) : /\| .+\d{4}/.test(atTitle), atTitle);
  if (recordings) check('whole: a recording sounds, with its links lit and the cabinet beside it', await until('[...document.querySelectorAll(".mb-services button")].every((b) => !b.disabled)') && await run(`${Q('.mb-swap')}.textContent`) === 'Cabinet');
  await key('Enter'); await until(`!${Q('.sh-panel')}`);
  if (!recordings) check('whole: the visit has music of its own', await playing() !== atTitle, [atTitle, await playing()]);
  check('whole: all three pictures are up', await until(`['has-orbit', 'has-ground', 'has-plate'].every((c) => document.body.classList.contains(c)) && ['.v-orbit', '.v-ground', '.v-plate'].every((f) => document.querySelector(f + ' canvas'))`, 12000));
  await sleep(1200); await shot('whole-2-visit');
  check('whole: every voice has a face', await run(`[...document.querySelectorAll('.v-voice')].every((v) => v.querySelector('img') && v.querySelector('img').naturalWidth > 0)`));
  const tight = await run(roomFor);
  check('whole: a visit fits one screen at 1280x720', tight.g[0] <= tight.g[1] + 1 && tight.wide, tight);
  // ── the Forth ──
  const likeNow = () => run(`Number(${Q('.v-like')}.textContent)`);
  const like0 = await likeNow();
  await key('t');
  check('forth: T opens the instrument, with its program and what it was given', await label() === 'How likeness is measured' && /: likeness \( a b -- n \)/.test(await run(`${Q('.v-tape')}.textContent`)) && new RegExp(`likeness +${like0}$`).test(await run(`${Q('.v-ran')}.textContent`)), await run(`${Q('.v-ran')}?.textContent`));
  check('forth: the instrument is all on one screen', await run(`(() => { const p = ${Q('.sh-panel')}; return p.scrollHeight <= p.clientHeight + 1; })()`));
  await shot('whole-tape');
  await key('Escape');

  // ── pointing at the ground ──
  const things = new Set(), g0 = await run(`(() => { const r = ${Q('.v-ground')}.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()`);
  for (let y = 0.45; y < 0.98; y += 0.07) for (let x = 0.05; x < 0.97; x += 0.06) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: g0[0] + g0[2] * x, y: g0[1] + g0[3] * y }); const w = await run(`${Q('.v-thing')}.textContent`); if (w) things.add(w); }
  check('ground: pointing at a thing names its trait, for five or more of the eight', things.size >= 5, [...things]);

  // ── a hand on the world ──
  const pose = () => run(`(() => { let p; const c = ${Q('.v-orbit canvas')}; return window.PTAH_POSE ? PTAH_POSE() : null; })()`);
  const centre = await run(`(() => { const r = ${Q('.v-sky')}.getBoundingClientRect(); return [r.x + r.width * 0.4, r.y + r.height / 2]; })()`);
  const mouse = (type, x, y, more = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', ...more });
  const drag = async (x, y, dx, dy) => { await mouse('mousePressed', x, y, { clickCount: 1 }); for (let i = 1; i <= 6; i++) { await mouse('mouseMoved', x + (dx * i) / 6, y + (dy * i) / 6, { buttons: 1 }); await sleep(16); } await mouse('mouseReleased', x + dx, y + dy, { clickCount: 1 }); await sleep(120); };
  const wheel = async (x, y, deltaY) => { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY }); await sleep(500); };
  const still0 = await pose();
  await drag(...centre, 120, 20);
  const turned = await pose();
  check('planet: a drag turns it', still0.slice(0, 4).some((v, i) => Math.abs(v - turned[i]) > 0.1), [still0, turned]);
  await wheel(...centre, -500);
  const closer = await pose();
  check('planet: the wheel comes closer', closer[4] > 0.4, closer[4]);
  await wheel(...centre, 2000);
  check('planet: and goes back, and stops', (await pose())[4] >= -0.31 && (await pose())[4] < 0, (await pose())[4]);
  check('planet: none of that spent the visit or moved the page', await run(`document.querySelectorAll('.v-acts button').length`) === 5 && await run(`${Q('#game')}.scrollTop`) === 0);
  await key('l'); await sleep(900);
  check('planet: L gives it the whole screen', await run(`(() => { const r = ${Q('.v-sky')}.getBoundingClientRect(), b = ${Q('.mb')}.getBoundingClientRect(); return r.width === innerWidth && Math.abs(r.bottom - b.top) <= 1; })()`));
  const seen8 = await run(`[...document.querySelectorAll('.v-name')].map((n) => { const r = n.getBoundingClientRect(); return [n.textContent, r.x > -40 && r.right < innerWidth + 40 && r.y > -20 && r.bottom < innerHeight, n.classList.contains('v-behind')]; })`);
  check('planet: all eight traits are named on it', seen8.length === 8 && seen8.every((n) => n[1]), seen8);
  const piled = await run(`(() => { const r = [...document.querySelectorAll('.v-name')].map((n) => n.getBoundingClientRect()); let k = 0; r.forEach((a, i) => r.slice(i + 1).forEach((b) => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 4 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 6) k++; })); return k; })()`);
  check('planet: no name lies on another', piled === 0, piled);
  await shot('gaze-1');
  await key('1');
  check('planet: nothing is said to the world by accident while looking', !/You say/.test(await said()));
  await click(`[...document.querySelectorAll('.v-name')].find((n) => !n.classList.contains('v-behind'))`);
  check('planet: a name pointed at tells about its trait', /according to the report/.test(await run(`${Q('.v-tell')}.textContent`)), await run(`${Q('.v-tell')}.textContent`));
  await wheel(640, 340, -650); await shot('gaze-2');
  await drag(640, 340, -320, 60); await shot('gaze-3');
  await key('Escape'); await sleep(300);
  check('planet: Escape goes back to the visit, unspent', await run(`!document.body.classList.contains('gazing')`) && await at() === 'Visit 1 of 12' && await run(`document.querySelectorAll('.v-acts button').length`) === 5 && await clear());

  const sky = `(() => { const r = ${Q('.v-sky')}.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); })()`, sky0 = await run(sky);
  await key('5'); await sleep(300);
  check('whole: the plate comes up when a line of it is read', await run(`getComputedStyle(${Q('.v-plate')}).visibility`) === 'visible');
  check('whole: the sky holds still', await run(sky) === sky0, [sky0, await run(sky)]);
  await shot('whole-3-plate');
  {
    // Read the plate here with nobody's code but this: the cards by hand, and the picture by counting what is lit.
    const file = Buffer.from(await run('[...PTAH_PLATE]')), cards = {};
    let p = 0; for (; ; p += 80) { const c = file.toString('latin1', p, p + 80), k = c.slice(0, 8).trim(); if (k === 'END' || p > 28800) break; if (c[8] === '=') cards[k] = c.slice(10).split('/')[0].trim(); }
    const data = Math.ceil((p + 80) / 2880) * 2880, w = Number(cards.NAXIS1), h = Number(cards.NAXIS2);
    const lit = Array.from({ length: w }, (_, x) => { let n = 0; for (let y = 0; y < h; y++) if (file[data + y * w + x]) n++; return n; });
    const shown = /original says (\d+)|It says (\d+), the same as the report/.exec((await said()).replace(/[’‘]/g, "'")), told = Number((shown || [])[1] || (shown || [])[2]);
    check('plate: it is a FITS file, by the standard’s own marks', cards.SIMPLE === 'T' && cards.BITPIX === '8' && cards.NAXIS === '2' && w === 8 && h === 256 && file.length % 2880 === 0, cards);
    check('plate: the number on the glass is in the file, in its header and in its picture', lit.includes(told) && lit.every((n, i) => n === Number(cards[`TRAIT${i + 1}`])), [told, lit]);
  }
  await key('Enter');
  check('whole: and goes down when the years pass', await run(`getComputedStyle(${Q('.v-plate')}).visibility`) === 'hidden');
  let sat = 0, worst = 0;
  for (let i = 0; i < 80 && !/end of the journey/.test(await label() || ''); i++) {
    if (await label() === 'Conference') {
      const over = async () => { const h = await run(`(() => { const p = ${Q('.sh-panel')}; return p.scrollHeight - p.clientHeight; })()`); worst = Math.max(worst, h); };
      sat++; await key('s'); await sleep(sat === 1 ? 500 : 60); await over(); if (sat === 1) await shot('whole-4-room');
      await key('Enter'); await over(); if (sat === 1) await shot('whole-5-positions');
      await key('1'); await over(); await key('Enter');
      continue;
    }
    const f = await run(roomFor); worst = Math.max(worst, f.g[0] - f.g[1]);
    await key(i % 3 === 1 ? '2' : '5');
    if (await label() !== 'Conference') await key('Enter');
  }
  check('whole: it plays to the end', /end of the journey/.test(await label() || ''), await label());
  check('whole: nothing on the way was taller than the screen', worst <= 1, worst);
  await sleep(200); await shot('whole-6-end');
  const last = await run(`(() => { const p = ${Q('.sh-panel')}; return p.scrollHeight - p.clientHeight; })()`);
  check('whole: the last page is all on one screen', last <= 1, last);
  check('whole: the pictures are still up at the end', await run(`['has-orbit', 'has-ground', 'has-plate'].every((c) => document.body.classList.contains(c))`));
  check('whole: nothing was asked of the network', outside.length === 0, outside);
  if (!given) {
    // Is the number on the glass the Forth's own? Change one figure in the program, and the glass has to change with it.
    const f = path.join(root, 'src/forth/likeness.fth'), program = fs.readFileSync(f, 'utf8'), bent = program.replace('1000 NUM @ 1000 *', '993 NUM @ 1000 *');
    const read = async () => { await open('index.html?ptah_probe=1', '!!window.PTAH_TEST'); await run('PTAH_TEST.ready'); await sleep(100); return [await likeNow(), await run('(() => { const s = PTAH_TEST.state(); return PTAH_TEST.likeness(s.summary, s.core); })()')]; };
    const [straight, rules] = await read();
    fs.writeFileSync(f, bent);
    const [crooked] = await read();
    fs.writeFileSync(f, program);
    check('forth: the likeness on the glass comes out of the running Forth', bent !== program && straight === rules && crooked === rules - 7, { straight, rules, crooked });
    fs.writeFileSync(f, program.replace(': likeness', ': likenesss'));
    const [without] = await read();
    fs.writeFileSync(f, program);
    check('forth: when it will not run, the rules’ own number stands', without === rules, { without, rules });
  }
  {
    await open('index.html?ptah_probe=1', '!!window.PTAH_TEST'); await run('PTAH_TEST.ready');
    const self = await run('PTAH_TEST.selfCheck()'), page = await run('PTAH_TEST.pageCheck()');
    const need = page.filter((c) => !c.ok && (recordings || c.name !== 'recordings'));
    check('whole: the page checks itself, piece by piece', self.ok && page.length >= 9 && need.length === 0, [...self.checks.filter((c) => !c.ok), ...need]);
  }
  check('whole: no script error', errors.length === before, errors.slice(before));
}, { shots: shotsFrom(argv) }).catch(t.stopped);
if (!given) fs.rmSync(root, { recursive: true, force: true });
t.done();
