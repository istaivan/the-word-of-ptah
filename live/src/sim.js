// sim.js: the rules of THE WORD OF PTAH. Pure, deterministic, no page, no clock, whole numbers only.
// SIM.md says what the rules mean and who decided them. This file is the JavaScript twin of the C kernel: every
// division cuts toward zero as C's does, every draw is xorshift32, and parity.mjs writes the cases both must pass.
//
// A state is plain data. It can be kept in a Journey as it stands.

export const TRAITS = ['stone', 'water', 'grain', 'song', 'salt', 'shade', 'flight', 'stillness'];
export const WORDS = ['Warmth', 'a Bend', 'a Mending', 'the Heir'];
export const TROUBLES = ['want', 'glut', 'rift', 'fading'];      // the word at the same place is the one that fits
export const READINGS = ['plates', 'garden', 'threshold'];
export const VISITS = 12;
const N = 8;

export const TUNE = {
  core: [200, 48, 168, 72, 148, 32, 184, 56],   // what we look like, give or take 8
  startLow: 440, startHigh: 560,                // how like us a world may be when we first meet it
  reach: [2, 3, 5, 8],                          // how many traits a word touches
  accent: [72, 56, 44, 40],                     // how far each touched trait moves toward the Core, in 256ths
  strength: 96,                                 // the most a word can add or take
  heal: [30, 30, 40, 170],                      // life a fitting word gives back
  miss: 50,                                     // life lost when a word lands on the wrong trait
  toll: 6,                                      // life lost for each point of a trouble left alone, in quarters
  rift: 10,                                     // life lost each generation to every lean still broken
  lean: 4,                                      // a change passes a quarter of itself to the trait that leans on it
  recall: 6,                                    // in a silent generation the world takes back a sixth of itself
  settle: 3,                                    // after a word, a third of the change becomes what it is
  recover: 10,                                  // each generation a world regains a tenth of its missing life
  tip: 10, lost: 100,                           // a trait below this falls silent for good, and takes this much life with it
  slack: 7, stapled: 2,                         // sixteenths of an unwelcome change a summary leaves out, before and after stapling
  blur: 14,                                     // past this error, trouble is put down to the wrong trait
  confer: 8,                                    // past this error, a plate read calls a conference
  desk: 10,                                     // life lost while the Plates staple every original
  hand: 8,                                      // how far every trait moves toward us when the Garden puts it right, in 256ths
};

export const div = (a, b) => (a / b) | 0;       // toward zero, as C does it
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const abs = (v) => (v < 0 ? -v : v);

export function hashSeed(seed) {                // FNV-1a over the text of the seed
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) || 0x9e3779b9;               // xorshift cannot leave zero
}
function draw(s, n) {                           // 0 .. n-1
  let x = s.rng | 0;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  s.rng = x >>> 0;
  return s.rng % n;
}

export function likeness(a, b) {
  let num = 0, den = 0;
  for (let i = 0; i < a.length; i++) { num += abs(a[i] - b[i]); den += a[i] + b[i]; }
  return den === 0 ? 1000 : 1000 - div(1000 * num, den);
}

// ── a generation ──────────────────────────────────────────────────────────────────────────────────

/**
 * Where the first trouble falls. It is always a want, the plainest trouble with the plainest word. It falls where we have
 * more than they do, so the first summary is a little off, and where they can bear it, so a first silence is a lesson and
 * not a loss. From the drawn trait onward, the first that will do; if none will, the fullest of those we have more of.
 */
function firstPlace(s, from, force) {
  let best = -1;
  for (let i = 0; i < N; i++) {
    const t = (from + i) % N;
    if (s.world[t] >= s.core[t]) continue;
    if (s.world[t] - force >= TUNE.tip + 10) return t;
    if (best < 0 || s.world[t] > s.world[best]) best = t;
  }
  return best < 0 ? from : best;
}

/** The next trouble comes. Its whole effect on the traits and on life is here. */
function trouble(s) {
  // Always four draws, so the same seed brings the same troubles whatever the Speaker does.
  const k = draw(s, 16), light = draw(s, 24), grave = draw(s, 64);
  let trait = draw(s, N);
  const kind = s.visit === 1 ? 0 : k < 5 ? 0 : k < 10 ? 1 : k < 13 ? 2 : 3;
  // Most troubles are light and would pass. About one in three is not.
  const force = s.visit === 1 ? 28 + div(light, 2) : 10 + light + s.visit + (grave < 22 ? 24 + grave : 0);
  if (s.visit === 1) trait = firstPlace(s, trait, force);
  if (kind === 0) s.world[trait] = clamp(s.world[trait] - force, 0, 255);
  if (kind === 1) s.world[trait] = clamp(s.world[trait] + force, 0, 255);
  if (kind === 2) s.broken[trait] = 1;
  if (kind === 3) s.life = clamp(s.life - force, 0, 1000);
  s.trouble = { kind, trait, force, left: 4 };  // left: quarters of the trouble not yet met
}

/** A trait that changed passes part of the change to the trait that leans on it, unless that lean is broken. */
function leanOn(s) {
  const d = s.world.map((v, i) => v - s.heard[i]);   // everything since the last summary: the word, the years, the trouble
  for (let i = 0; i < N; i++) if (!s.broken[i]) s.world[s.leans[i]] = clamp(s.world[s.leans[i]] + div(d[i], TUNE.lean), 0, 255);
  for (let i = 0; i < N; i++) if (s.lost[i]) s.world[i] = 0;     // what is silent stays silent
}

/**
 * A trait still too low when the years pass falls silent. Nothing in the game brings it back. It is judged here and not
 * when trouble strikes, so that nothing is ever lost before the Speaker has had a visit in which to say something.
 */
function tip(s) {
  for (let i = 0; i < N; i++) {
    if (!s.lost[i] && s.world[i] < TUNE.tip) { s.lost[i] = 1; s.life = clamp(s.life - TUNE.lost, 0, 1000); }
    if (s.lost[i]) s.world[i] = 0;
  }
}

/**
 * The governor writes the summary. It is made from the last summary and not from the plate. A change toward what we
 * are like is written down whole. A change away from it is written down a little short, because at home that line is
 * the one that gets questions. Nobody lies. But the shortfall only ever runs one way, so it never cancels: it rolls.
 */
function summarise(s) {
  const slack = s.visit === 1 ? TUNE.stapled : s.slack;          // the first is written with the plate still on the desk
  for (let i = 0; i < N; i++) {
    const change = s.world[i] - s.heard[i];
    const away = change < 0 ? s.summary[i] <= s.core[i] : s.summary[i] >= s.core[i];
    s.summary[i] = clamp(s.summary[i] + change - (away ? div(change * slack, 16) : 0), 0, 255);
    s.heard[i] = s.world[i];
  }
  // Where the books are wrong about a trait, its trouble is noticed on the trait that leans on it.
  const { kind, trait, force } = s.trouble;
  s.told = { kind, trait: abs(s.world[trait] - s.summary[trait]) <= TUNE.blur ? trait : s.leans[trait], force: force - div(force * slack, 16) };
}

const lifeCap = (s) => 1000 - 60 * s.lost.reduce((a, b) => a + b, 0);

export function newJourney(seed) {
  const s = {
    seed: String(seed), rng: hashSeed(seed), visit: 1, done: false, life: 1000, startLikeness: 0,
    core: [], world: [], first: [], self: [], summary: [], heard: [], leans: [],
    broken: Array(N).fill(0), lost: Array(N).fill(0), slack: TUNE.slack, hush: 0,
    trouble: null, told: null, act: null, conference: null, history: [],
  };
  s.core = TUNE.core.map((c) => c + draw(s, 17) - 8);
  for (let t = 0; t < 32; t++) {                // a world neither a twin of ours nor a stranger to every measure
    // Where we are full it tends to be spare, and where we are spare, full.
    s.world = s.core.map((c) => { const k = draw(s, 8), v = draw(s, 80); return k < 5 ? (c > 110 ? 28 : 140) + v : 60 + v + (k - 5) * 30; });
    s.startLikeness = likeness(s.world, s.core);
    if (s.startLikeness >= TUNE.startLow && s.startLikeness <= TUNE.startHigh) break;
  }
  s.leans = TUNE.core.map((_, i) => (i + 1 + draw(s, N - 1)) % N);
  s.first = s.world.slice();                    // the first plates, read whole and true on the day we arrived
  s.self = s.world.slice();                     // what the world is when nobody is speaking
  s.summary = s.world.slice();
  s.heard = s.world.slice();
  trouble(s);
  leanOn(s);
  summarise(s);
  return s;
}

// ── the one act ───────────────────────────────────────────────────────────────────────────────────

const traitOf = (s, trait) => {
  const i = typeof trait === 'string' ? TRAITS.indexOf(trait) : trait;
  return Number.isInteger(i) && i >= 0 && i < N ? i : s.told.trait;
};
/** Moves v toward goal by 256ths, and by one at the least. */
const toward = (v, goal, share) => { const d = goal - v; return d === 0 ? v : v + (div(d * share, 256) || (d < 0 ? -1 : 1)); };

export const wordsFor = (s) => (s.done || s.hush ? [] : WORDS.slice());

/** Speak one word over one trait. With no trait named, it goes where the summary says the trouble is. */
export function speak(s, word, trait) {
  const w = WORDS.indexOf(word);
  if (s.done) return { refused: 'done' };
  if (s.act) return { refused: 'spent' };
  if (w < 0) return { refused: 'unknown word' };
  if (s.hush) return { refused: 'hush' };
  const t = traitOf(s, trait), before = s.world.slice(), life = s.life;
  const fits = w === s.trouble.kind, lands = t === s.trouble.trait;

  // What the word does. How much is judged from the summary, because the summary is what the Speaker was given.
  const short = s.first[t] - s.summary[t];
  const amount = clamp(abs(short), 12, TUNE.strength);
  if (w === 0) s.world[t] = clamp(s.world[t] + amount, 0, 255);
  if (w === 1) {                                // a Bend takes from one place and gives to the one that has least of its own
    let to = -1;
    for (let i = 0; i < N; i++) if (i !== t && !s.lost[i] && (to < 0 || s.summary[i] - s.first[i] < s.summary[to] - s.first[to])) to = i;
    const take = amount < s.world[t] ? amount : s.world[t];
    s.world[t] -= take;
    if (to >= 0) s.world[to] = clamp(s.world[to] + div(take, 2), 0, 255);
  }
  if (w === 2) s.broken[t] = 0;
  if (fits && lands) s.life = clamp(s.life + TUNE.heal[w], 0, lifeCap(s));
  if (!lands) s.life = clamp(s.life - TUNE.miss, 0, 1000);      // it fell where nobody had asked for it
  s.trouble.left = fits && lands ? 0 : fits || lands ? 2 : 3;   // even the wrong word is some help

  // What it costs. The traits it touches move toward ours.
  for (let i = 0, at = t; i < TUNE.reach[w]; i++, at = (at + 1) % N) s.world[at] = toward(s.world[at], s.core[at], TUNE.accent[w]);
  for (let i = 0; i < N; i++) if (s.lost[i]) s.world[i] = 0;
  // No word is free. Where what it gave and what it cost came out even, the trait least like ours takes a step our way.
  for (let k = 0; k < N && likeness(before, s.world) === 1000; k++) {
    let far = -1;
    for (let i = 0; i < N; i++) if (!s.lost[i] && (far < 0 || abs(s.core[i] - s.world[i]) > abs(s.core[far] - s.world[far]))) far = i;
    if (far >= 0) s.world[far] = toward(s.world[far], s.core[far], 1);
  }
  s.act = { word: w, trait: t, read: null };
  return { word, trait: TRAITS[t], before, after: s.world.slice(), price: 1000 - likeness(before, s.world), life: s.life - life };
}

/** Say nothing, and read one line of the original plate. The world is not touched. */
export function leave(s, trait) {
  if (s.done) return { refused: 'done' };
  if (s.act) return { refused: 'spent' };
  const t = traitOf(s, trait), told = s.summary[t], truth = s.world[t], off = truth - told;
  s.summary[t] = truth;                         // the plate is stapled over the number, for this trait
  s.act = { word: -1, trait: t, read: { told, truth } };
  if (abs(off) > TUNE.confer) s.conference = { trait: t, told, truth, off, choice: -1 };
  return { left: true, trait: TRAITS[t], told, truth, off, conference: !!s.conference };
}

/** In conference, before choosing: what was told and what was true of this trait, visit by visit. */
export function staple(s) {
  if (!s.conference) return { refused: 'no conference' };
  const t = s.conference.trait;
  // Where a plate was read, the summary has since been put right. What was told is kept with the act, and that is what goes here.
  const told = (h) => (h.act.read && h.act.trait === t ? h.act.read.told : h.summary[t]);
  return { trait: TRAITS[t], first: s.first[t], visits: [...s.history.map((h) => ({ visit: h.visit, told: told(h), truth: h.world[t] })), { visit: s.visit, told: s.conference.told, truth: s.conference.truth }] };
}

/** The Speaker adopts one governor's reading. Each is right about something and each costs something. */
export function choose(s, reading) {
  const c = typeof reading === 'string' ? READINGS.indexOf(reading) : reading;
  if (!s.conference) return { refused: 'no conference' };
  if (s.conference.choice >= 0) return { refused: 'spent' };
  if (!(c >= 0 && c < 3)) return { refused: 'unknown reading' };
  s.conference.choice = c;
  if (c === 0) {                                // Plates: staple the original to every summary from now on. It takes time.
    s.slack = TUNE.stapled;
    s.life = clamp(s.life - TUNE.desk, 0, 1000);
  }
  if (c === 1) {                                // Garden: we did this, so we put it right, now, with our own hand.
    const t = s.conference.trait;
    if (!s.lost[t]) s.world[t] = clamp(s.world[t] + div(s.first[t] - s.world[t], 2), 0, 255);
    if (s.trouble.left > 1) s.trouble.left = 1;
    for (let i = 0; i < N; i++) if (!s.lost[i]) s.world[i] = toward(s.world[i], s.core[i], TUNE.hand);
  }
  if (c === 2) s.hush = 2;                      // Threshold: say nothing next time either, and let the world have its voice back.
  return { reading: READINGS[c] };
}

/** A generation passes. */
export function next(s) {
  if (s.done) return { refused: 'done' };
  if (!s.act) return { refused: 'unspent' };
  if (s.conference && s.conference.choice < 0) return { refused: 'conference' };
  const spoke = s.act.word >= 0;
  s.history.push({
    visit: s.visit, world: s.world.slice(), summary: s.summary.slice(), life: s.life, likeness: likeness(s.world, s.core),
    trouble: { ...s.trouble }, told: { ...s.told }, act: { ...s.act }, reading: s.conference ? s.conference.choice : -1,
  });

  // What was left alone takes its toll.
  s.life = clamp(s.life - div(s.trouble.force * TUNE.toll * s.trouble.left, 16), 0, 1000);
  const open = s.broken.reduce((a, b) => a + b, 0);
  s.life = clamp(s.life - open * TUNE.rift, 0, 1000);
  // Left to itself, the world goes back toward what it is. Spoken to, it grows used to the change.
  for (let i = 0; i < N; i++) {
    if (spoke) s.self[i] += div(s.world[i] - s.self[i], TUNE.settle);
    else if (!s.lost[i]) s.world[i] += div(s.self[i] - s.world[i], s.hush ? div(TUNE.recall, 2) : TUNE.recall);
  }
  if (s.life > 0) s.life = clamp(s.life + div(lifeCap(s) - s.life, TUNE.recover), 0, 1000);
  tip(s);

  s.act = null;
  s.conference = null;
  if (s.hush) s.hush--;
  if (s.visit === VISITS || s.life === 0) { s.done = true; s.told = null; return { done: true, score: score(s) }; }
  s.visit++;
  trouble(s);
  leanOn(s);
  summarise(s);
  return { visit: s.visit };
}

/** How alive the world is, times how much of its difference from us it still has. 0 to 1,000,000. */
export function score(s) {
  const kept = div((1000 - likeness(s.world, s.core)) * 1000, 1000 - s.startLikeness);
  return s.life * clamp(kept, 0, 1000);
}

// ── for the twins ─────────────────────────────────────────────────────────────────────────────────

/** The whole state as whole numbers, in a fixed order, so that two languages can be compared. */
export const FLAT = ['rng', 'visit', 'done', 'life', 'startLikeness', 'likeness', 'score', 'slack', 'hush', 'troubleKind', 'troubleTrait', 'troubleForce', 'troubleLeft',
  ...['core', 'world', 'first', 'self', 'summary', 'heard', 'leans', 'broken', 'lost'].flatMap((k) => TRAITS.map((_, i) => k + i)), 'toldKind', 'toldTrait', 'toldForce'];
export function flat(s) {
  const t = s.trouble, told = s.told || { kind: -1, trait: -1, force: -1 };
  return [s.rng, s.visit, s.done ? 1 : 0, s.life, s.startLikeness, likeness(s.world, s.core), score(s), s.slack, s.hush, t.kind, t.trait, t.force, t.left,
    ...s.core, ...s.world, ...s.first, ...s.self, ...s.summary, ...s.heard, ...s.leans, ...s.broken, ...s.lost, told.kind, told.trait, told.force];
}

/**
 * Plays a script of acts and hands back the state after each generation. An act is three whole numbers:
 * [word, trait, reading]. word 0..3 speaks, 4 is silence. trait -1 takes the one the summary names. reading is what
 * the Speaker adopts if a conference opens. A word the hush forbids is silence.
 */
export function playScript(seed, acts) {
  const s = newJourney(seed), after = [flat(s)];
  for (const [word, trait, reading] of acts) {
    if (s.done) break;
    if (word < 4 && !s.hush) speak(s, WORDS[word], trait); else leave(s, trait);
    if (s.conference) choose(s, reading);
    next(s);
    after.push(flat(s));
  }
  return { s, after };
}
