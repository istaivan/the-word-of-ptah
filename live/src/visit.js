// visit.js: v0.51 multi-posting tour (Field episodic campaign + Cabinet team rotation), planet faces,
// tutorial/honesty glass, and soft Hall — keeping the v0.50 itch spine (one act a visit, quiet glass).
// Staged by opencode in swarm/staging/opencode/v051-wire/visit.js (additive; does not overwrite live/).
import { TRAITS, TUNE, WORDS, hashSeed } from './sim.js';
import { makeSurface } from './ptah-test.js';
import { VERSION } from './version.js';
import { MEANS, SAY, SAY_V051, named } from './say.js';
import { mountVoice } from './voice.js';
import { VOICE_MAP } from './voice-map.js';
import { WHO, afterAct, atOpening, ending, line as speak, recall, scene, HOLDS } from './speech.js';
import { TRACKS, SCENES } from './tracks.js';
import { VIEWS } from './views.js';
import { makeStore } from './shell/store.js';
import { makeShelf } from './shell/journey.js';
import { makeHall } from './shell/hall.js';
import { el, openPanel, panelsOpen } from './shell/panel.js';
import { showSplash } from './shell/splash.js';
import { drawHall, enterHall, showHall } from './shell/hallui.js';
import { keepJourney, showShelf } from './shell/journeyui.js';
import { mountMusicBar } from './shell/musicbar.js';
import { mountGaze } from './gaze.js';
import { MADE } from './made.js';
import { GOVERNORS, newCareer, judgePosting, visitsFor } from './career.js';
import { faceFor } from './world/face.js';
import { CAPTION, afterPosting, atCabinetDoor, atNextWorld, atTourOpening, playerOf } from './posting.js';
import { TUTORIAL, HONESTY } from './glass-pages.js';
import { firstVisit, mountGuide } from './guide.js';
import { drawSplashPage } from './shell/splash-art.js';
import { buildCabinetStrip } from './crest/cabinet-strip.js';
import { makeCrest } from './crest/crest.js';

const SPLASH_ART_BASE = new URL('./shell/art/', import.meta.url).href;

const ask = new URLSearchParams(location.search);
const FACTS = [{ key: 'world', label: SAY_V051.hall.fact }, { key: 'life', label: 'Life' }, { key: 'words', label: 'Words said' }];
const fits = (j) => Array.isArray(j.world) && j.world.length === TRAITS.length && Array.isArray(j.history) && Number.isInteger(j.rng) && Number.isInteger(j.visit) && !!j.trouble && typeof j.seed === 'string';

function hang(frame, name, load, mount) {
  const mark = `has-${name}`;
  let up = null;
  const down = (e) => { up = null; frame.replaceChildren(); document.body.classList.remove(mark); console.warn(`${name}: put away.`, e); };
  const show = (fn) => { if (up) try { fn(up); } catch (e) { down(e); } };
  if (!load) return { show, ready: Promise.resolve() };
  document.body.classList.add(mark);
  return { show, ready: load().then((m) => { up = mount(m, frame); }).catch(down) };
}

export function startGame(root, { views = VIEWS, probe = false, cabinet = null, tally = null } = {}) {
  const store = makeStore('ptah.');
  const shelf = makeShelf(store, { version: VERSION, accepts: fits });
  const hall = makeHall(store);
  const bar = mountMusicBar(document.body, { tracks: TRACKS, contexts: SCENES, cabinet, store, album: SAY.title, openLink: window.dpsDesktop && window.dpsDesktop.openListen ? (u, n) => window.dpsDesktop.openListen(u, n) : null });
  const voices = mountVoice({ base: new URL('../assets/voice/', import.meta.url).href, map: VOICE_MAP, store, duck: (f) => bar.duck(f) });
  let picturesUp = null;
  const game = makeSurface({ version: VERSION, onChange: () => draw(), ready: new Promise((ok) => { picturesUp = ok; }) });

  let playing = false, bound = null, pauses = 0;
  let chosen = null, chosenIn = '';
  let seen = '';
  let tape = null;
  let tour = newCareer('ptah-probe-1', GOVERNORS[0], ask.get('mode') === 'cabinet' ? 'cabinet' : 'field');
  const tapeReady = () => (views.forth ? views.forth().then((t) => { tape = t; }, (e) => console.warn('forth: put away.', e)) : Promise.resolve());

  // ── the glass (same minimal spine: one act a visit, no build/difficulty/weather toolbars) ──
  const visitNo = el('h2');
  const worldTag = el('span', { class: 'v-world' }), tableHeads = el('span', { class: 'v-table-heads' }), ring = makeCrest({ title: '' });
  ring.setAttribute('aria-hidden', 'true');
  const life = el('b'), like = el('button', { type: 'button', class: 'v-like', title: SAY.tape + ' (T)', onclick: () => showTape() });
  const said_ = el('div', { class: 'v-said', role: 'status' });
  const acts = el('div', { class: 'v-acts' });
  const orbitFrame = el('div', { class: 'v-orbit', 'aria-hidden': 'true' }), plateFrame = el('div', { class: 'v-plate', 'aria-hidden': 'true' }), groundFrame = el('div', { class: 'v-ground', 'aria-hidden': 'true' });
  const skyFrame = el('div', { class: 'v-sky' }, orbitFrame, plateFrame);
  const rows = TRAITS.map((t) => {
    const r = { pick: el('input', { type: 'radio', name: 'trait', value: t, onchange: () => { chosen = t; draw(); } }), fill: el('i'), first: el('u'), core: el('s'), num: el('output'), note: el('small') };
    r.node = el('label', { class: 'v-trait' }, r.pick, el('span', { class: 'v-trait-name' }, t, MEANS[t] ? el('i', { text: MEANS[t] }) : null), el('span', { class: 'v-bar' }, r.fill, r.first, r.core), r.num, r.note);
    return r;
  });
  const key = (text, colour, thin) => { const s = el('span', { text, class: thin ? 'v-thin' : '' }); s.style.setProperty('--c', colour); return s; };
  root.replaceChildren(
    el('header', { class: 'v-top' }, visitNo, worldTag, tableHeads, el('span', { class: 'v-life' }, SAY.life + ' ', life, ' ', el('small', { text: SAY.high })), el('span', { class: 'v-likeness' }, SAY.likeness + ' ', like, ' ', el('small', { text: SAY.low })), el('button', { type: 'button', onclick: pause }, 'Pause')),
    el('section', { class: 'v-left' }, groundFrame,
      el('fieldset', { class: 'v-traits' }, el('legend', { text: SAY.legend }), ...rows.map((r) => r.node)),
      el('div', { class: 'v-key' }, key(SAY.key.now, 'var(--sh-cool)'), key(SAY.key.first, 'var(--sh-ink)', true), key(SAY.key.core, 'var(--sh-lead)', true))),
    el('section', { class: 'v-right' }, skyFrame, said_, acts));
  const orbit = hang(orbitFrame, 'orbit', views.orbit, (mount, frame) => mount(frame));
  const ground = hang(groundFrame, 'ground', views.ground, (m, frame) => ({ view: m.mountPlace(frame), placeFor: m.placeFor, room: m.CONFERENCE_PLACE }));
  const plate = hang(plateFrame, 'plate', views.plate, (m, frame) => ({ strip: m.mountPlateStrip(frame), write: m.encodePlate, read: m.decodePlate, resize() { this.strip.resize(); } }));
  Promise.all([orbit.ready, ground.ready, plate.ready, tapeReady()]).then(() => { seen = ''; if (playing) draw(); picturesUp(true); });
  new ResizeObserver(() => [orbit, plate].forEach((p) => p.show((v) => v.resize && v.resize()))).observe(orbitFrame);

  const thing = el('span', { class: 'v-thing' });
  groundFrame.after(thing);
  groundFrame.addEventListener('pointermove', (ev) => {
    let trait = null;
    ground.show((g) => { trait = g.view.thingAt ? g.view.thingAt(ev.clientX, ev.clientY) : null; });
    const r = groundFrame.getBoundingClientRect();
    thing.textContent = trait || '';
    thing.style.left = `${groundFrame.offsetLeft + ev.clientX - r.left}px`;
    thing.style.top = `${groundFrame.offsetTop + ev.clientY - r.top}px`;
  });
  groundFrame.addEventListener('pointerleave', () => { thing.textContent = ''; });

  const gaze = mountGaze(skyFrame, {
    show: orbit.show, traits: TRAITS,
    tell: (i) => { const s = game.state(); return SAY.row(TRAITS[i], s.leans[i], s.first[i], s.summary[i], s.core[i]); },
    pick: (i) => { const s = game.state(); if (!s.visit.choices && !s.done) { chosen = TRAITS[i]; draw(); } },
  });

  const right = root.querySelector('.v-right');
  const guide = mountGuide({
    host: right, store,
    parts: {
      heads: () => tableHeads, top: () => root.querySelector('.v-top'), traits: () => root.querySelector('.v-traits'), problem: () => said_.querySelector('.v-problem'),
      fit: () => acts.querySelector('button'), none: () => acts.querySelector('.v-wide'), acts: () => acts, said: () => said_, after: () => acts,
    },
  });
  function showGuide() {
    const s = game.state(), key = atCabinet() ? 'guide-cabinet' : 'guide';
    if (probe || s.visitNo !== 1 || s.visit.choices || s.conference || tour.postingsCompleted || tour.mode === 'training' || s.told.trouble !== 'want' || guide.seen(key)) return;
    const steps = firstVisit({ cabinet: atCabinet(), whose: WHO[HOLDS[tour.governor]][0], trait: named(s.told.trait), toll: s.told.toll });
    guide.start(atCabinet() && guide.seen('guide') ? steps.slice(0, 1) : steps, key);
  }

  const activeAs = () => playerOf(tour, tour.playMode);
  const maxVisits = () => visitsFor(tour);
  const doorOpen = () => store.get('cabinet-door') === 'open';
  /** Who the player is, in plain words. A governor is never told it any other way before the first conference. */
  const youAre = () => `You are ${WHO[activeAs()].slice(0, 2).join(', ')}.`;
  const atCabinet = () => tour.playMode === 'cabinet';
  const marksSaid = () => { const t = (atCabinet() ? SAY_V051.tour.cabinetMarks : SAY_V051.tour.marks)(tour.marks | 0); return t && t + '.'; };
  /** At the cabinet: Claudia and her three governors in one row, and a brass rim round the one whose world this is. Nothing in the field. */
  function drawHeads() {
    const whose = atCabinet() && views.faces ? tour.governor : '';
    if ((tableHeads.dataset.whose || '') === whose) return;
    tableHeads.dataset.whose = whose;
    if (!whose) { tableHeads.replaceChildren(); return; }
    const row = buildCabinetStrip({ facesBase: views.faces, activeGovernor: whose });
    row.title = SAY_V051.tour.whose(whose); row.setAttribute('role', 'img'); row.setAttribute('aria-label', row.title);
    row.querySelectorAll('img').forEach((i) => { i.alt = ''; i.addEventListener('error', () => i.remove()); });
    tableHeads.replaceChildren(row);
  }

  function measure(a, b) {
    const ours = game.likeness(a, b);
    if (!tape) return ours;
    let theirs = null;
    try { theirs = tape.likeness(a, b); } catch (e) { console.warn('forth: put away.', e); tape = null; return ours; }
    if (theirs !== ours && !probe) { console.warn(`forth: put away. It says ${theirs} and the rules say ${ours}.`); tape = null; return ours; }
    return theirs;
  }
  function showTape() {
    if (!tape || !playing || panelsOpen()) return;
    const s = game.state(), panel = openPanel(document.body, { label: SAY.tape, cls: 'sh-card', onKey: (k) => { if (!['Escape', 'Enter', ' ', 't', 'T'].includes(k)) return false; panel.close(); return true; } });
    panel.root.append(el('h2', { text: SAY.tape }), el('p', { class: 'sh-small', text: SAY.tapeSays }), el('pre', { class: 'v-tape', text: tape.source.replace(/^\\.*\n/gm, '').trim() }),
      el('pre', { class: 'v-tape v-ran', text: SAY.tapeRan(s.summary, s.core, measure(s.summary, s.core)) }),
      el('footer', { class: 'sh-foot' }, el('button', { type: 'button', class: 'sh-go', onclick: () => panel.close() }, SAY.back + ' ', el('kbd', { text: 'Esc' }))));
  }

  function drawPictures(s) {
    const inRoom = !!s.conference && !s.conference.chosen, far = s.done ? s.world : s.summary;
    const training = tour.mode === 'training';
    const now = JSON.stringify([s.seed, s.visitNo, inRoom, far, s.world, s.core, s.read, s.life, tour.governor, training]);
    if (now === seen) return;
    seen = now;
    orbit.show((v) => v.set(far, s.core, { life: s.life, seed: s.seed, governor: tour.governor, training, inRoom }));
    document.body.classList.toggle('reading', !!s.read);
    if (s.read) plate.show((v) => {
      const file = v.write({ counts: s.world, visit: s.visitNo, seed: hashSeed(s.seed) }), original = v.read(file), i = TRAITS.indexOf(s.read.trait);
      window.PTAH_PLATE = file;
      v.strip.set({ counts: original.counts, summary: s.summary.map((n, k) => (k === i ? s.read.told : n)), revealedTrait: i, visit: original.visit, seed: original.seed });
    });
    ground.show((g) => {
      g.view.set(inRoom ? g.room : g.placeFor(s.visitNo, s.seed), s.world, s.core, s.first);
      // v0.51 (Copilot harvest by cursor-b): stones by the chair = worlds left well on this tour
      if (g.view.setTour) g.view.setTour(tour.pleasedStreak | 0);
    });
  }

  function draw() {
    const s = game.state();
    const limit = maxVisits();
    const curFace = faceFor(s.seed);
    const training = tour.mode === 'training';
    visitNo.textContent = training ? SAY_V051.tour.training(s.visitNo, limit) : `Visit ${s.visitNo} of ${limit}`;
    const epNum = (tour.postingsCompleted | 0) + 1;
    worldTag.title = curFace?.oddity?.text || '';
    worldTag.replaceChildren(ring, training ? curFace.name : CAPTION.tour(epNum, curFace.name));
    drawHeads();
    life.textContent = s.life;
    like.textContent = measure(s.summary, s.core);
    const spent = s.visit.choices > 0;
    const here = `${s.seed}/${s.visitNo}`;
    if (here !== chosenIn) { chosenIn = here; chosen = s.told ? s.told.trait : TRAITS[0]; }
    const read = lastRead();
    TRAITS.forEach((t, i) => {
      const r = rows[i], pc = (v) => `${(v * 100) / 255}%`;
      r.fill.style.width = pc(s.summary[i]);
      r.first.style.left = pc(s.first[i]);
      r.core.style.left = pc(s.core[i]);
      r.num.textContent = s.summary[i];
      const trouble = !spent && s.told && s.told.trait === t ? SAY.mark[s.told.trouble] : '';
      r.note.textContent = trouble || (read[t] ? SAY.checked(read[t], s.visitNo) : SAY.affects(s.leans[i]));
      r.node.classList.toggle('v-trouble', !!trouble);
      r.node.title = SAY.row(t, s.leans[i], s.first[i], s.summary[i], s.core[i]);
      r.pick.checked = t === chosen;
      r.pick.disabled = spent || s.done;
    });
    said_.replaceChildren(...lines(s, curFace));
    if (s.done) acts.replaceChildren();
    else if (spent) acts.replaceChildren(el('button', { type: 'button', class: 'v-next', onclick: pass }, (s.visitNo >= limit ? SAY.last : SAY.next) + ' ', el('kbd', { text: 'Enter' })));
    else acts.replaceChildren(...s.words.map((w, i) => el('button', { type: 'button', onclick: () => say(w) }, el('kbd', { text: String(i + 1) }), el('span', { text: w }), el('small', { text: SAY.words[w], title: SAY.pulls(TUNE.reach[i]) }))),
      el('button', { type: 'button', class: 'v-wide', onclick: hush }, el('kbd', { text: '5' }), el('span', { text: SAY.silence(chosen), title: SAY.silenceSays })));
    drawPictures(s);
  }

  const set = (t) => t.replace(/"([^"]*)"/g, '‘$1’').replaceAll("'", '’');
  const faceImg = (speaker, on) => {
    if (!views.faces) return null;
    const alt = (SAY_V051 && SAY_V051.face && SAY_V051.face.alt && SAY_V051.face.alt[speaker]) || '';
    const img = el('img', { src: `${views.faces}${speaker}${speaker === 'claudia' && on ? '-' + on : ''}.webp`, alt, width: '46', height: '46' });
    img.addEventListener('error', () => img.remove());
    return img;
  };
  const labelFor = (speaker) => {
    const base = WHO[speaker][0];
    return speaker === activeAs() ? CAPTION.you(base) : base;
  };
  const voice = (l, full = false, on = '') => { if (l) voices.say(l.id); return voiceEl(l, full, on); };
  const voiceEl = (l, full = false, on = '') => l && el('div', { class: 'v-voice' }, faceImg(l.speaker, on), el('p', {}, el('b', { text: labelFor(l.speaker) }), full && l.speaker !== activeAs() ? el('small', { text: ', ' + WHO[l.speaker][2] }) : null, ' ', el('q', { text: set(l.text) })));
  const plain = (text) => el('p', { class: 'v-plain', text });
  const fact = (text) => el('p', { text });
  // As a governor the player uses the word. As Claudia she sends the Speaker, whose head is beside it (H9).
  const spoke = (w, t) => (atCabinet() ? el('div', { class: 'v-voice v-speaker-act' }, faceImg('speaker'), el('p', { text: SAY.sent(SAY_V051.face.speaker, w, t) })) : fact(SAY.spoke(w, t)));
  function lines(s, curFace) {
    if (!s.told) return [];
    const early = s.visitNo < 3, heard = { ...recall(s, game.save(), activeAs()), been: hall.rows().length > 0 };
    // ── after the act: what it did, in plain words, and one voice ──
    if (s.visit.spoken) {
      // What the word did to life follows from the rules and the kept journey alone, so a journey taken up again says the same thing.
      const w = WORDS.indexOf(s.visit.spoken), at = TRAITS.indexOf(s.visit.trait), j = game.save(), cap = 1000 - 60 * j.lost.reduce((a, b) => a + b, 0), d = heard.did;
      const life = !d.lands ? (s.life > 0 ? -TUNE.miss : null) : d.fits && s.life < cap ? TUNE.heal[w] : 0;
      const touched = Array.from({ length: TUNE.reach[w] }, (_, i) => TRAITS[(at + i) % TRAITS.length]);
      return [spoke(s.visit.spoken, s.visit.trait), fact(SAY.did({ ...heard.did, life })), plain(SAY.pulled(touched)), ...afterAct(heard).map((l) => voice(l, early))];
    }
    if (s.read) {
      const did = s.conference && s.conference.chosen;
      return [fact(SAY.read(s.read.trait, s.read.told, s.read.truth)), did ? fact(SAY.decided[did]) : null,
        plain(did === 'garden' ? SAY.eased(s.told.toll) : SAY.stays(s.told.toll)), ...afterAct(heard).map((l) => voice(l, early))].filter(Boolean);
    }
    // ── before it: where you are, the problem, the report, and one piece of advice ──
    const firstHere = s.visitNo === 1, firstOfTour = firstHere && !tour.postingsCompleted;
    const where = firstHere ? plain([firstOfTour ? youAre() : '', SAY.world(curFace.name), tour.mode === 'training' ? SAY_V051.tour.trainingNote : ''].filter(Boolean).join(' ')) : null;
    // On the first visit of a tour Claudia says who is being sent; as Claudia, one of the three says good morning. Somebody who has been before is greeted as one.
    const welcome = firstOfTour && !heard.been ? atTourOpening(tour.tourId, tour, tour.playMode)[0] : null;
    const mem = firstHere && tour.lastJourney ? atNextWorld({ tour: tour.tourId, said: tour.said, last: tour.lastJourney, career: tour, playMode: tour.playMode }) : null;
    const [report, advice] = atOpening(heard);
    return [where, s.lifeBefore === null ? null : plain(SAY.years(s.life - s.lifeBefore)),
      el('p', { class: 'v-problem', text: `${SAY.trouble[s.told.trouble](s.told.trait, s.leans[TRAITS.indexOf(s.told.trait)])} ${SAY.toll(s.told.toll)}` }),
      s.hush ? plain(SAY.hush) : null, voice(report, early), voice(mem || welcome || advice, early)].filter(Boolean);
  }
  function lastRead() {
    const j = game.save(), out = {};
    for (const h of j.history) if (h.act.read) out[TRAITS[h.act.trait]] = h.visit;
    if (j.act && j.act.read) out[TRAITS[j.act.trait]] = j.visit;
    return out;
  }

  // ── the one act ──
  function say(word) {
    const r = game.speak(word, { trait: chosen });
    if (r.refused) return;
    orbit.show((v) => v.pulse && v.pulse(word));
    guide.acted();
  }
  async function hush() {
    const r = game.leave({ trait: chosen });
    if (r.refused) return;
    ground.show((g) => g.view.readAt && g.view.readAt(r.trait));
    guide.acted();
    if (r.conference) await room();
  }
  async function pass() {
    const s = game.state();
    if (s.visit.choices === 0) return;
    if (s.conference && !s.conference.chosen) { await room(); return; }
    const atTrainingEnd = tour.mode === 'training' && s.visitNo >= maxVisits();
    const r = game.next();
    if (r.refused) return;
    guide.stop();
    if (bound) { const k = keep(bound); if (k && k.ok === false) bound = null; }
    if (r.done || atTrainingEnd) await finish();
  }

  function room() {
    if (game.state().conference.chosen) return Promise.resolve();
    bar.scene('room');
    const c = game.state().conference;
    const sc = scene(game.save(), { heard: tour.scenesHeard, cabinet: tour.playMode === 'cabinet' });
    if (sc && sc.id && !tour.scenesHeard.includes(sc.id)) tour.scenesHeard.push(sc.id);
    return new Promise((resolve) => {
      let step = 'open';
      const body = el('div', { class: 'v-room' });
      const onKey = (k) => {
        if (step === 'open' && (k === 'Enter' || k === ' ')) positions();
        else if (step === 'open' && (k === 's' || k === 'S')) staple();
        else if (step === 'positions' && c.readings[Number(k) - 1]) take(c.readings[Number(k) - 1]);
        else if (step === 'close' && (k === 'Enter' || k === ' ' || k === 'Escape')) panel.close();
        else return false;
        return true;
      };
      const panel = openPanel(document.body, { label: 'Conference', cls: 'sh-card v-beside', onKey, onClose: () => { bar.scene('visit'); resolve(); } });
      const show = (...kids) => { body.replaceChildren(...kids); panel.root.scrollTop = 0; panel.root.focus({ preventScroll: true }); };
      const go = (text, fn) => el('button', { type: 'button', class: 'sh-go', onclick: fn }, text + ' ', el('kbd', { text: 'Enter' }));
      const history = el('div', { class: 'v-scroll' });
      const stapleB = el('button', { type: 'button', onclick: () => staple() }, SAY.staple + ' ', el('kbd', { text: 'S' }));
      function staple() {
        const h = game.staple();
        history.replaceChildren(el('p', { class: 'sh-small', text: SAY.stapled(h.trait) }), across(h.visits), voice(speak(c.trait + game.state().seed, 'room.staple', 0, { as: activeAs() }), false, 'room'));
        stapleB.disabled = true;
        panel.root.focus({ preventScroll: true });
      }
      function positions() {
        step = 'positions';
        const gone = c.truth === 0;
        show(...sc.positions.map((p) => el('button', { type: 'button', class: 'v-position', onclick: () => take(p.reading) },
          el('strong', {}, el('kbd', { text: String(c.readings.indexOf(p.reading) + 1) }), ' ' + SAY.readings[p.reading]), el('small', { text: SAY.costs[p.reading](c.trait, gone) }),
          el('span', { class: 'v-voice' }, faceImg(p.speaker), el('span', {}, el('b', { text: labelFor(p.speaker) }), ' ', el('q', { text: set(p.text) }))))), ...sc.answer.map((l) => voice(l, false, 'room')));
      }
      function take(reading) {
        if (game.choose(reading).refused) return;
        step = 'close';
        show(fact(SAY.decided[reading]), ...sc.close[reading].map((l) => voice(l, false, 'room')), el('footer', { class: 'sh-foot' }, go(SAY.back, () => panel.close())));
      }
      panel.root.append(el('h2', { text: sc.title }), body);
      show(plain(SAY.room), ...sc.open.map((l) => voice(l, false, 'room')), stapleB, history, el('footer', { class: 'sh-foot' }, go(SAY.hear, positions)));
    });
  }

  const cell = (v, off) => el('td', { text: String(v), class: off ? 'v-off' : '' });
  const line = (head, ...cells) => el('tr', {}, el('th', { text: head }), ...cells);
  const across = (visits) => el('table', { class: 'v-table' }, el('tbody', {}, line(SAY.table.visit, ...visits.map((v) => el('th', { text: String(v.visit) }))),
    line(SAY.table.told, ...visits.map((v) => cell(v.told))), line(SAY.table.truth, ...visits.map((v) => cell(v.truth, v.truth !== v.told)))));
  const down = (s) => el('table', { class: 'v-table' }, el('tbody', {}, line('', el('th', { text: SAY.table.told }), el('th', { text: SAY.table.truth })),
    ...TRAITS.map((t, i) => line(t, cell(s.summary[i]), cell(s.world[i], s.world[i] !== s.summary[i])))));

  function evaluateCurrentPosting(overrideEnd = null) {
    const s = game.state(), j = game.save(), curFace = faceFor(s.seed);
    const e = ending(j, activeAs());
    const words = j.history.filter((h) => h.act.word >= 0).length;
    const endData = overrideEnd ? { ...overrideEnd } : {
      life: s.life, kept: e.kept, dead: s.life === 0, score: s.score, wordsSpoken: words, worldName: curFace.name,
    };
    const before = tour;
    const res = judgePosting(before, endData);
    const postLines = afterPosting({
      tour: before.tourId, said: before.said, journey: j, before, after: res.career,
      hall: res.hall, playMode: before.playMode, pleasedOnTour: before.pleasedOnTour, wall: hall.placeFor(res.career.bestScore) > 0,
    });
    tour = {
      ...res.career,
      lastJourney: j,
      said: [...before.said, ...postLines.map((l) => l.id)],
    };
    return { s, j, e, curFace, before, res, postLines };
  }

  async function finish() {
    playing = false;
    gaze.widen(false);
    const coached = tour.mode === 'training';
    const { s, e, curFace, before, res, postLines } = evaluateCurrentPosting();
    const opensDoor = !coached && tour.playMode === 'field' && tour.lastResult === 'pleased' && !doorOpen();
    if (opensDoor) { store.set('cabinet-door', 'open'); postLines.push(atCabinetDoor()); }
    bar.scene(['alive', 'changed'].includes(e.outcome) ? 'end.well' : 'end.lost');
    const told = game.likeness(s.summary, s.core);
    const singleSeed = !!ask.get('seed') && tour.postingsCompleted === 1 && !res.hall;
    const V = SAY_V051.tour, E = atCabinet() ? SAY_V051.ended.cabinet : SAY_V051.ended, whose = before.governor;
    const nextLabel = res.hall || singleSeed ? SAY.goOn : res.offer === 'training' ? V.train : res.offer === 'rest-then-posting' ? V.rest : V.next;
    // What it comes to, in plain words, before anyone speaks. Where nobody is left the page does not talk about the player first.
    const said = (v) => (typeof v === 'function' ? v(whose) : v);
    const comesTo = res.hall ? (hall.placeFor(tour.bestScore) ? E.hall : E.noWall) : tour.lastResult !== 'mark' ? said(E[tour.lastResult])
      : !s.life || tour.marks > 1 ? marksSaid() : said(coached ? E.failed : E.mark);
    const nextLabelOn = res.offer === 'training' ? V.train : V.next;        // on a page opened for one named world, the tour is the second choice
    let wantHallEarly = singleSeed;
    await new Promise((resolve) => {
      const go = (k) => {
        if (k === 'h' || k === 'H') { wantHallEarly = true; panel.close(); return true; }
        if (singleSeed && (k === 'n' || k === 'N')) { wantHallEarly = false; panel.close(); return true; }
        if (k !== 'Enter' && k !== ' ' && k !== 'Escape') return false;
        panel.close(); return true;
      };
      const panel = openPanel(document.body, { label: 'The end of the journey', cls: 'sh-card', onKey: go, onClose: resolve });
      panel.root.append(
        el('h2', { text: `${curFace.name}: ${!s.life ? SAY.dead : coached ? SAY.coached : SAY.end}` }),
        el('p', { class: 'sh-score', 'data-label': SAY.score, 'aria-label': `${SAY.score} ${s.score.toLocaleString('en-US')}`, text: s.score.toLocaleString('en-US') }),
        el('p', { class: 'sh-small', text: SAY.sum(s.life, Math.min(e.kept, 1000)) }),
        el('p', { class: 'v-comes-to', text: comesTo }),
        el('div', { class: 'v-end' },
          el('div', { class: 'v-scroll' }, down(s)),
          el('div', {},
            ...[...e.sheet].reverse().map((text) => el('p', { text })), el('p', { class: 'sh-small', text: SAY.told(told, s.likeness) }),
            ...postLines.map((l) => voice(l, false, 'title')),
            !postLines.length ? voice(e.line, false, 'title') : null,
            opensDoor ? el('p', { class: 'v-comes-to', text: SAY.door }) : null,
            el('p', { class: 'sh-small', text: res.hall && res.hallWorld ? `${CAPTION.best(res.hallWorld)} · ${SAY_V051.hall.tour(tour.episodes.filter((x) => x.mode !== 'training').length)}` : e.idea }))),
        el('footer', { class: 'sh-foot' },
          el('button', { type: 'button', class: 'sh-go', onclick: () => panel.close() }, nextLabel + ' ', el('kbd', { text: 'Enter' })),
          singleSeed
            ? el('button', { type: 'button', onclick: () => { wantHallEarly = false; panel.close(); } }, nextLabelOn + ' ', el('kbd', { text: 'N' }))
            : (!res.hall ? el('button', { type: 'button', onclick: () => { wantHallEarly = true; panel.close(); } }, SAY.finish + ' ', el('kbd', { text: 'H' })) : null)));
    });

    const shelved = bound;                    // a tour that goes on goes on being kept; one that is over leaves the shelf
    bound = null;

    if (res.hall || wantHallEarly) {
      if (shelved) shelf.erase(shelved);
      const hallScore = tour.bestScore;
      const hallWorld = tour.bestWorld || curFace.name;
      const r = await enterHall(document.body, hall, store, hallScore, { world: hallWorld, life: tour.bestLife, words: tour.bestWords });
      if (r.place) await showHall(document.body, hall, { facts: FACTS, lit: r.place, foot: el('div', {}, voice(speak(s.seed, 'hall', 0, { as: activeAs() }), false, 'title'), el('p', { class: 'sh-small', text: SAY_V051.hall.again })) });
      if (!probe) title();
      return;
    }

    // Seamless next episode on the same tour (or 4-visit coaching block)
    const nextSeed = freshSeed();
    tour = { ...tour, seed: nextSeed };
    if (!probe) { begin(nextSeed, null, true); if (shelved) { bound = shelved; keep(bound); } }
  }

  // ── keeping, and the pause ──
  const rowNow = () => { const s = game.state(); return { visit: s.visitNo, life: s.life, world: faceFor(s.seed).name, tour: JSON.parse(JSON.stringify(tour)) }; };
  const keep = (id) => shelf.update(id, game.save(), rowNow());
  async function keepNow() {
    const r = await keepJourney(document.body, shelf, { bound, state: game.save(), row: rowNow() });
    if (r && r.ok) { bound = r.id; return true; }
    return false;
  }
  function pause() {
    if (!playing || panelsOpen()) return;
    const note = el('p', { class: 'sh-say', role: 'status' });
    const doKeep = async () => { if (await keepNow()) { const l = speak(String(pauses), 'keep', 0, { as: activeAs() }); note.replaceChildren('Saved. From now on this journey saves itself after every visit.', voice(l, false, 'pause')); } };
    const leaveIt = () => { panel.close(); playing = false; title(); };
    const howTo = () => {
      const p = openPanel(document.body, { label: SAY.howTitle, cls: 'sh-card', onKey: (k) => { if (k !== 'Escape' && k !== 'Enter' && k !== ' ') return false; p.close(); return true; } });
      p.root.append(el('h2', { text: SAY.howTitle }), el('ol', { class: 'v-how' }, ...SAY.how.map((text) => el('li', { text }))), el('p', { class: 'sh-small v-keys', text: SAY.keys }), el('footer', { class: 'sh-foot' }, el('button', { type: 'button', class: 'sh-go', onclick: () => p.close() }, 'Back ', el('kbd', { text: 'Esc' }))));
    };
    const onKey = (k) => { if (k === 'Escape' || k === 'p' || k === 'P') panel.close(); else if (k === 'h' || k === 'H') howTo(); else if (k === 'k' || k === 'K') doKeep(); else if (k === 't' || k === 'T') leaveIt(); else return false; return true; };
    const panel = openPanel(document.body, { label: 'Paused', cls: 'sh-card', onKey });
    panel.root.append(el('h2', { text: 'Paused' }), plain([atCabinet() ? youAre() : SAY_V051.seat.kept(tour.governor), marksSaid()].filter(Boolean).join(' ')), voice(speak(String(pauses++), 'pause', 0, { as: activeAs() }), false, 'pause'), el('p', { class: 'sh-small v-keys', text: SAY.keys }), note, el('footer', { class: 'sh-foot' },
      el('button', { type: 'button', class: 'sh-go', onclick: () => panel.close() }, SAY.back + ' ', el('kbd', { text: 'Esc' })),
      el('button', { type: 'button', onclick: howTo }, SAY.howTitle + ' ', el('kbd', { text: 'H' })),
      el('button', { type: 'button', onclick: doKeep }, 'Save this journey ', el('kbd', { text: 'K' })),
      el('button', { type: 'button', onclick: leaveIt }, bound ? 'To the title page ' : 'To the title page, without saving ', el('kbd', { text: 'T' }))));
  }

  // ── somebody sitting and thinking ──
  const PATIENCE = 45000;
  let idle = 0, remarked = '';
  const stir = () => { clearTimeout(idle); idle = setTimeout(remark, PATIENCE); };
  function remark() {
    const s = game.state(), here = `${s.seed}/${s.visitNo}`;
    if (!playing || panelsOpen() || document.hidden || s.done || s.visit.choices || remarked === here) return;
    remarked = here;
    const other = said_.querySelector('.v-voice:last-of-type');
    const l = voice(speak(s.seed, s.hush ? 'hush' : 'wait', s.visitNo - 1, { as: activeAs() }));
    if (other) other.replaceWith(l); else said_.append(l);
  }
  ['pointerdown', 'pointermove', 'keydown'].forEach((n) => window.addEventListener(n, stir, { passive: true }));

  // ── the opening (matches cursor's landed glass-pages layout: TUTORIAL after title, HONESTY after MADE, LINE COUNT last) ──
  const today = new Date().toDateString();
  const pages = [
    { id: 'title', ms: 12000, label: 'Title', draw: (n) => n.append(el('div', { class: 'v-title' }, views.faces ? el('img', { class: 'v-portrait', src: views.faces + 'portrait.webp', alt: 'President Claudia in dress uniform' }) : null, el('h1', { text: SAY.title }), el('p', { class: 'v-sub', text: SAY.sub }), el('p', { text: SAY.opening }), voice(speak(today, 'title')), el('p', { class: 'sh-small', text: `${SAY.credit}\u00a0· v${VERSION}` }))) },
    ...TUTORIAL.map((page) => ({ id: page.id, ms: Math.max(12000, page.body.join(' ').length * 32), label: page.title, draw: (n) => drawSplashPage(n, page, { artBase: SPLASH_ART_BASE }) })),
    { id: 'hall', ms: 10000, label: 'The Hall', draw: (n) => drawHall(n, hall, { facts: FACTS }) },
  ];
  const madeTotal = MADE.length + HONESTY.length + (tally && Array.isArray(tally.rows) ? 1 : 0);
  MADE.forEach((page, i) => pages.push({
    id: page.id, ms: 14000, label: `${SAY.made} · ${i + 1}`,
    draw: (n) => n.append(el('div', { class: 'sh-scroll v-made-page' }, el('p', { class: 'sh-small v-made-kicker', text: SAY.madeOf(i + 1, madeTotal) }), el('h2', { text: page.title }), ...page.body.map((text) => el('p', { class: 'v-made', text })), i === 0 ? el('p', { class: 'sh-small', text: SAY.madeBy }) : null)),
  }));
  HONESTY.forEach((page, i) => pages.push({
    id: page.id, ms: Math.max(12000, page.body.join(' ').length * 32), label: `${SAY.made} · ${MADE.length + i + 1}`,
    draw: (n) => {
      const wrap = el('div', { class: 'sh-scroll v-made-page' }, el('p', { class: 'sh-small v-made-kicker', text: SAY.madeOf(MADE.length + i + 1, madeTotal) }));
      n.append(wrap);
      drawSplashPage(wrap, page, { artBase: SPLASH_ART_BASE });
    },
  }));
  if (tally && Array.isArray(tally.rows)) pages.push({
    id: 'lines', ms: 16000, label: SAY.lines,
    draw: (n) => {
      const count = (v) => Number(v).toLocaleString('en-US');
      const row = (a, b, c, cls = '') => el('tr', { class: cls }, el('td', { text: a }), el('td', { text: b }), el('td', { text: c }));
      const files = tally.rows.reduce((t, r) => t + r.files, 0);
      n.append(el('div', { class: 'sh-scroll v-made-page' }, el('p', { class: 'sh-small v-made-kicker', text: SAY.madeOf(madeTotal, madeTotal) }), el('h2', { text: SAY.lines }), el('p', { class: 'sh-small', text: SAY.linesSub(tally.version || VERSION, tally.hash || '') }), el('p', { class: 'sh-small', text: SAY.madeBy }), el('div', { class: 'sh-scroll v-lines-wrap' }, el('table', { class: 'v-lines' }, el('thead', {}, el('tr', {}, ...['Language', 'Lines', 'Files'].map((text) => el('th', { text })))), el('tbody', {}, ...tally.rows.map((r) => row(r.lang, count(r.lines), count(r.files))), row('Written for this game', count(tally.hand), count(files), 'v-sum'), row('Grand total', count(tally.grand || tally.total), count(tally.files || files), 'v-sum'))))));
    },
  });

  async function title() {
    bar.scene('title');
    for (;;) {
      const out = await showSplash(document.body, pages, { cabinet: doorOpen() });
      if (out === 'cabinet' && !doorOpen()) continue;
      if (out === 'hall') { await showHall(document.body, hall, { facts: FACTS }); continue; }
      if (out === 'journeys') {
        const got = await showShelf(document.body, shelf, { describe: SAY_V051.hall.shelf });
        if (got) {
          // A journey from before there were tours has none beside it, and begins one.
          const seed = String(got.state.seed), t = got.row && got.row.tour;
          tour = t && GOVERNORS.includes(t.governor) ? t : newCareer(seed, GOVERNORS[hashSeed(seed) % GOVERNORS.length], 'field');
          begin(null, got, true);
          return;
        }
        continue;
      }
      const seed = newSeed();
      const gov = GOVERNORS[hashSeed(seed) % GOVERNORS.length];
      tour = newCareer(seed, gov, out === 'cabinet' || ask.get('mode') === 'cabinet' ? 'cabinet' : 'field');
      begin(seed, null, true);
      return;
    }
  }

  const freshSeed = () => crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
  const newSeed = () => ask.get('seed') || freshSeed();
  function begin(seed, kept = null, keepTour = false) {
    bound = kept ? kept.id : null;
    playing = true;
    chosenIn = '';
    seen = '';
    if (!keepTour && seed) tour = newCareer(seed, GOVERNORS[hashSeed(seed) % GOVERNORS.length], ask.get('mode') === 'cabinet' ? 'cabinet' : 'field');
    if (kept) game.load(kept.state); else game.start(seed);
    bar.scene('visit');
    stir();
    const s = game.state();
    if (s.done) finish(); else if (s.conference && !s.conference.chosen) room(); else showGuide();
  }

  window.addEventListener('keydown', (ev) => {
    if (!playing || (ev.repeat && !gaze.wide) || ev.ctrlKey || ev.metaKey || ev.altKey || panelsOpen()) return;
    const s = game.state(), onButton = ev.target && ev.target.matches && ev.target.matches('button');
    if ((ev.key === 'Enter' || ev.key === ' ') && onButton) return;
    if (gaze.key(ev.key)) { ev.preventDefault(); return; }
    const i = Number(ev.key);
    if (i >= 1 && i <= WORDS.length && s.words[i - 1]) say(s.words[i - 1]);
    else if (ev.key === '5') hush();
    else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { if (s.visit.choices) return; chosen = TRAITS[(TRAITS.indexOf(chosen) + (ev.key === 'ArrowDown' ? 1 : TRAITS.length - 1)) % TRAITS.length]; draw(); }
    else if (ev.key === 'Enter') { if (s.visit.choices || !guide.enter()) pass(); }
    else if (ev.key === 'l' || ev.key === 'L') gaze.widen(true);
    else if (ev.key === 't' || ev.key === 'T') showTape();
    else if (ev.key === 'Escape' || ev.key === 'p' || ev.key === 'P') pause();
    else return;
    ev.preventDefault();
  });

  window.PTAH_POSE = () => { let p = null; orbit.show((v) => { p = v.look ? v.look.pose() : null; }); return p; };
  async function pageCheck() {
    const out = [], check = (name, ok, detail) => out.push({ name, ok: !!ok, detail: String(detail) });
    const within = (p, ms = 12000) => Promise.race([p, new Promise((_, no) => { setTimeout(() => no(new Error('too slow')), ms); })]);
    const tried = async (name, fn) => { try { check(name, ...await within(fn())); } catch (e) { check(name, false, e.message || e); } };
    check('page_loads', !!root.querySelector('.v-top') && !!bar.root.isConnected, 'the visit and the music bar are up');
    for (const [name, picture] of [['orbit', orbit], ['ground', ground], ['plate', plate]]) { let up = false; picture.show(() => { up = true; }); check(name, up, up ? 'up' : 'not up'); }
    await tried('plate_fits', async () => {
      game.start('page-check'); window.PTAH_PLATE = null; game.leave();
      const f = window.PTAH_PLATE, told = game.state().read;
      return [f && f.length % 2880 === 0 && new TextDecoder().decode(f.slice(0, 9)) === 'SIMPLE  =' && !!told, f ? `${f.length} bytes written and read back` : 'no file'];
    });
    await tried('forth', async () => { const s = game.state(); return [tape && tape.likeness(s.summary, s.core) === game.likeness(s.summary, s.core), tape ? 'the likeness comes out of likeness.fth' : 'not running']; });
    await tried('faces', async () => { const img = new Image(); img.src = views.faces + 'portrait.webp'; await img.decode(); return [img.naturalWidth > 0, `portrait ${img.naturalWidth} wide`]; });
    await tried('recordings', async () => {
      if (!TRACKS.length) return [false, 'no list'];
      const a = new Audio(), files = Object.values(TRACKS[0].file);
      for (const f of files) { const ok = await new Promise((done) => { a.onloadedmetadata = () => done(true); a.onerror = () => done(false); a.src = f; }); if (!ok) continue;
        const known = Number.isFinite(a.duration);
        return [TRACKS.length === 80 && a.duration > 10 && (known || /^http/.test(location.protocol)), `${TRACKS.length} tracks; the first is ${known ? Math.round(a.duration) + ' s' : 'of a length the server does not say'}, ${f.split('.').pop()}`]; }
      return [false, 'the first track opens in neither format'];
    });
    await tried('cabinet', async () => { const t = cabinet && cabinet.tracks[0], r = t && await fetch(t.file), b = r && r.ok ? new Uint8Array(await r.arrayBuffer()) : []; return [cabinet && cabinet.tracks.length === 200 && b[0] === 77 && b[1] === 84, cabinet ? `${cabinet.tracks.length} pieces; the first is ${b.length} bytes` : 'no list']; });
    return out;
  }

  // Expose v0.51 career / face / soft-Hall hooks cleanly on PTAH_TEST for headless Chrome probes
  if (probe) {
    game.pageCheck = pageCheck;
    game.career = () => JSON.parse(JSON.stringify(tour));
    game.face = () => faceFor(game.state().seed);
    game.startCareer = (seed, governor = GOVERNORS[0], playMode = 'field') => {
      tour = newCareer(seed, governor, playMode);
      begin(seed, null, true);
      return game.career();
    };
    game.endPosting = (overrideEnd = null) => {
      const { res, postLines } = evaluateCurrentPosting(overrideEnd);
      if (res.hall) {
        hall.record('PRB', res.hallScore, { world: res.hallWorld || faceFor(game.state().seed).name, life: overrideEnd?.life ?? game.state().life, words: overrideEnd?.wordsSpoken ?? 0 });
      } else {
        const nextSeed = `${tour.tourId}-ep${tour.postingsCompleted + 1}`;
        tour = { ...tour, seed: nextSeed };
        begin(nextSeed, null, true);
      }
      return { res, career: game.career(), hallRows: hall.rows(), postLines: postLines.map((l) => l.id) };
    };
    window.PTAH_TEST = game;
    window.PTAH_IDLE = remark;
    begin('ptah-probe-1');
  } else {
    title();
  }
  return { game, hall, shelf, store, bar };
}

const cabinet = VIEWS.cabinet ? await VIEWS.cabinet().catch((e) => { console.warn('cabinet: put away.', e); return null; }) : null;
const tally = VIEWS.lines ? await VIEWS.lines().catch(() => null) : null;
startGame(document.getElementById('game'), { probe: ask.get('ptah_probe') === '1', cabinet, tally });
