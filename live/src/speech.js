// speech.js: who says what, and when. Pure. It reads a journey and hands back lines; it never changes one.
//
// Nothing is remembered between calls. A line follows from the seed, the visit and the moment, so a journey taken up
// again says what it said before, and two people sent to the same world hear the same things.
import { LINES, SCENES, SHEET } from './words.js';
import { TRAITS, TROUBLES, TUNE, WORDS, div, likeness } from './sim.js';
import { pickEnding, pickScene } from './scenes.js';
import { named } from './say.js';

// Who the player is. null is 0.50's Speaker, and then every choice below is 0.50's exactly. In the field it is one of the three
// governors; at the cabinet it is Claudia. Nobody is spoken to in their own voice, or about themselves as if they were not there.
// Where the player's own character must speak (her report, her reading of it, the room) the line stays, and the glass says "you".
const OF = { justina: /\bJustina\b/, hortensia: /\bHortensia\b/, cardea: /\bCardea\b/, claudia: /\b(Claudia|President|Speaker)\b/ };
const TO_THEM = /^(field\.seat\.|cabinet\.)|\.yours$/;         // moments written to the one who is named in them
export function mayHear(l, as) {
  if (!as) return true;
  if (l.speaker === as) return false;
  if (TO_THEM.test(l.when)) return true;
  return !OF[as].test(l.text);
}
const others = (...who) => (as) => who.filter((w) => w !== as);

export const WHO = {
  // name, office, and, in plain words, what they are for in this game
  claudia: ['Claudia', 'President of the Core', 'the President'], justina: ['Justina', 'Governor of the Plates', 'who writes the reports'],
  hortensia: ['Hortensia', 'Governor of the Garden', 'who likes to help'], cardea: ['Cardea', 'Governor of the Threshold', 'who likes to wait'],
  // v0.51 (Copilot harvest): the Speaker's head is now on the glass when a line names her
  speaker: ['Carmenta', 'envoy of the Core', 'who carries the word'],
};
export const HOLDS = { plates: 'justina', garden: 'hortensia', threshold: 'cardea' };
const GRAVE = 45;          // a trouble told at this toll or more is spoken of as a grave one
const LOW = 350, NEAR = 720;

// Ids in a block differ only in their last letters, and this sum alone would leave them nearly in order. The last steps stir it.
function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
/** Every line for a moment, in an order this seed shuffles once. */
function inOrder(seed, when, who, as, own) {
  // At the cabinet, a moment that 0.50 gave only to Claudia has lines of its own.
  const at = as === 'claudia' && LINES.some((l) => l.when === 'cabinet.' + when) ? 'cabinet.' + when : when;
  return LINES.filter((l) => l.when === at && (!who || who.includes(l.speaker)) && ((own && l.speaker === as) || mayHear(l, as))).map((l) => [hash(`${seed}/${l.id}`), l]).sort((a, b) => a[0] - b[0] || (a[1].id < b[1].id ? -1 : 1)).map((p) => p[1]);
}
/** What kind of a reading it was. */
const plate = (r) => (r.truth === 0 && r.told !== 0 ? 'read.silent' : r.truth === r.told ? 'read.true' : 'read.off');
/** One line for a moment. n walks along the shuffled list, so a moment that comes round again has something new to say. */
export function line(seed, when, n = 0, { who = null, not = null, as = null, own = false } = {}) {
  const all = inOrder(seed, when, who, as, own);
  for (let i = 0; i < all.length; i++) { const l = all[(n + i) % all.length]; if (l.speaker !== not) return l; }
  return null;
}

/**
 * What the visit knows, with what came before it. times(moment) is how often this journey has come to that moment already,
 * so that each time brings the next line and not the same one. v is PTAH_TEST.state(), j is PTAH_TEST.save().
 */
export function recall(v, j, as = null) {
  const past = j.history;
  const times = {
    said: (word) => past.filter((h) => h.act.word === word).length,
    read: (when) => past.filter((h) => h.act.read && plate(h.act.read) === when).length,
    grave: () => past.filter((h) => div(h.told.force * TUNE.toll, 4) >= GRAVE).length,
    told: (kind, trait) => past.filter((h) => h.told.kind === kind && (kind === 3 || h.told.trait === trait)).length,
  };
  return { ...v, as, did: howItWent(j), likeTold: likeness(v.summary, v.core), times };
}

/** How the word went, from the kept journey: the right word for the problem, and on the trait that has it. null when no word was used. */
export function howItWent(j) {
  if (!j.act || j.act.word < 0) return null;
  return { fits: j.act.word === j.trouble.kind, lands: j.act.trait === j.trouble.trait, told: !!j.told && j.act.trait === j.told.trait };
}

/**
 * As the visit opens: the governor's report of the problem, and advice from one other person. Claudia weighs it up, Hortensia would
 * help, and Cardea would wait. s.been is true for somebody who has finished a journey before.
 */
export function atOpening(s) {
  const n = s.visitNo - 1, as = s.as || null;
  const { trouble, trait, toll } = s.told, kind = TROUBLES.indexOf(trouble);
  const report = line(s.seed, kind === 3 ? 'brief.fading' : `brief.${trouble}.${trait}`, s.times.told(kind, TRAITS.indexOf(trait)), { as, own: true });
  const moment = s.hush ? 'hush' : s.visitNo === 1 ? (s.been ? 'again' : hash(s.seed) % 2 ? 'begin' : 'visit.first') : s.visitNo === s.visits ? 'visit.last' : s.life < LOW ? 'world.low' : s.likeTold >= NEAR ? 'world.near' : toll >= GRAVE ? 'toll.grave' : 'toll.light';
  return [report, line(s.seed, moment, n, { who: others('claudia', 'hortensia', 'cardea', 'speaker')(as), as })];
}
/** After the one act, one voice: what they think of it. The glass has already said what happened. */
export function afterAct(s) {
  const as = s.as || null, n = s.visitNo - 1;
  if (s.visit.spoken) {
    const when = !s.did || !s.did.lands ? 'did.missed' : s.did.fits ? 'did.solved' : 'did.partly';
    return [line(s.seed, when, n, { who: others('claudia', 'hortensia', 'cardea', 'speaker')(as), as })];
  }
  if (!s.read) return [];
  const when = plate(s.read), k = s.times.read(when);
  // The reports are Justina's, so she answers first, and then the others in turn. When the player is Justina, somebody speaks to her about it.
  if (as === 'justina') return [line(s.seed, k % 2 ? when : when + '.yours', k >> 1, { who: ['claudia', 'hortensia', 'cardea'], as })];
  return [k % 2 ? line(s.seed, when, k >> 1, { who: others('claudia', 'hortensia', 'cardea', 'speaker')(as), as }) : line(s.seed, when, k >> 1, { who: ['justina'], as })];
}

/** The scene for the room that is open, with the three things it knows filled in. j is the kept journey; tour is for scenes.js. */
export function scene(j, tour = null) {
  // What was heard before follows from the journey itself, by walking back through it.
  const heard = [];
  for (let k = 0; k < j.history.length; k++) {
    const h = j.history[k];
    if (h.reading < 0) continue;
    heard.push(pickScene({ ...j, history: j.history.slice(0, k), summary: h.summary, conference: { trait: h.act.trait, told: h.act.read.told, truth: h.act.read.truth } }, heard, tour));
  }
  const id = pickScene(j, heard, tour), c = j.conference, raw = SCENES[id];
  const fill = (t) => t.replaceAll('{trait}', named(TRAITS[c.trait])).replaceAll('{told}', c.told).replaceAll('{truth}', c.truth);
  const say = (list) => list.map(([speaker, text]) => ({ speaker, text: fill(text) }));
  return {
    id, title: raw.title, open: say(raw.open), answer: say(raw.answer),
    positions: Object.entries(raw.positions).map(([reading, text]) => ({ reading, speaker: HOLDS[reading], text: fill(text) })),
    close: Object.fromEntries(Object.entries(raw.close).map(([r, l]) => [r, say(l)])),
  };
}

/** The last page: two sentences on what the journey showed, the real idea behind it, and Claudia. */
export function ending(j, as = null) {
  const e = pickEnding(j);
  const idea = e.books !== 'true' ? SHEET.named.leaning : e.outcome === 'changed' ? SHEET.named.changed : SHEET.named.likeness;
  return { ...e, sheet: [SHEET.books[e.books], SHEET.outcome[e.outcome]], idea, line: line(j.seed, 'end.' + e.outcome, 0, { as }) };
}
