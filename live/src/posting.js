// posting.js: what is said between worlds. Pure. It reads a finished journey and the career, and hands back lines; it changes neither.
//
// The end of a posting can be good, middling, hard, or a world with nobody left in it, and a line that is true of one is
// false of another. So every line that is true only sometimes is listed under ONLY with when, and is never said otherwise.
// It reads marks, mode, governor and lastResult, which both career modules in staging have by the same names.
//
// Who is speaking depends on who the player is (Douglas, 11 December, 06:19). In the field the player is one of the three
// governors: Claudia judges, and another governor remembers the last world. At the cabinet the player is Claudia: the
// governors speak to her, and nobody judges the President but the minutes.
import { LINES } from './words.js';                                          // v0.52: plain English; which line is true when is below
import { pickEnding } from './scenes.js';
import { HOLDS, mayHear } from './speech.js';

/** Who the player is: the name speech.js calls `as`. */
export const playerOf = (career, playMode = 'field') => (playMode === 'cabinet' ? 'claudia' : HOLDS[career.governor]);
const MANY = 3;              // more words than this is a good many (the same line scenes.js draws)
const CHANGED = 600;         // under this much of themselves kept, the last page says they are very nearly ours
const PLEASED_KEPT = 500;    // career.mjs: kept under this is not a pleased posting

/** What is true of a finished journey. j is the kept journey, PTAH_TEST.save(). */
export function facts(j) {
  const { kept, books } = pickEnding(j), spoken = j.history.filter((h) => h.act.word >= 0).length;
  return { life: j.life, kept, books, gone: j.life === 0, spoken, quiet: j.history.length - spoken, read: j.history.filter((h) => h.act.read).length };
}

export const RESTING = [];

// f: the facts of the world just left. t: { pleased: how many postings on this tour pleased her, this one too }.
const ONLY = {
  'claudia.posting.mark.gone.p01': (f, t) => !t.hall,                          // "we can talk about your mark another day"
  'claudia.posting.hall.p02': (f, t) => t.pleased > 0 && t.wall,               // "your best world goes on the score list. It was a good one"
  'claudia.posting.hall.none.p02': (f, t) => t.wall,                           // "your best score goes on the list all the same"
};

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
/** One true line for a moment. said holds each id already said on this tour; the least said comes first, so nothing repeats until it must. */
function one(tour, when, said, f, t, c, as, who) {
  const times = (l) => said.filter((id) => id === l.id).length;
  const all = LINES.filter((l) => l.when === when && mayHear(l, as) && (!who || who.includes(l.speaker)) && !RESTING.includes(l.id) && (!ONLY[l.id] || ONLY[l.id](f, t, c)));
  if (!all.length) return null;
  return all.map((l) => [times(l), hash(`${tour}/${l.id}`), l]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][2];
}

/**
 * What is said when a posting or a training ends, in order: the judgement, then where the player goes next.
 * before and after are the career on each side of judgePosting(); hall is its answer. playMode is 'field' or 'cabinet'.
 * wall is whether the best score of the tour takes a place in the Hall, which has twenty.
 * tour names the tour and does not change during it (the first world's seed will do). said is every id already said on it.
 */
export function afterPosting({ tour, said = [], journey, before, after, hall = false, playMode = 'field', pleasedOnTour = 0, wall = true }) {
  const f = facts(journey), result = after.lastResult, trained = before.mode === 'training', t = { wall, hall, pleased: pleasedOnTour + (result === 'pleased' ? 1 : 0) };
  const as = playerOf(before, playMode), here = [HOLDS[before.governor]], next = [HOLDS[after.governor]];
  const out = [], say = (when, who) => { const l = one(tour, when, [...said, ...out.map((x) => x.id)], f, t, after, as, who); if (l) out.push(l); };
  if (playMode === 'cabinet') {
    // The governor whose world it was speaks, and then the one whose world is next.
    if (result === 'mark') say(f.gone ? 'cabinet.gone' : 'cabinet.mark', here);
    if (hall) { say('cabinet.rises', here); return out; }
    if (result === 'pleased') {
      say(trained ? 'cabinet.trained' : f.kept < CHANGED ? 'cabinet.pleased.changed' : 'cabinet.pleased', here);
      say('cabinet.next', next);
    } else if (!f.gone) {
      if (result === 'concerned') say('cabinet.concerned', here);
      // The career says whether she stays or moves on. The line only follows it.
      if (after.governor === before.governor) say('cabinet.stay', here); else say('cabinet.next', next);
    }
    return out;
  }
  if (result === 'mark' && f.gone) say('posting.mark.gone');

  if (hall) { say(t.pleased ? 'posting.hall' : 'posting.hall.none'); return out; }
  if (result === 'pleased') {
    say(trained ? 'training.end' : f.kept < CHANGED ? 'posting.pleased.changed' : 'posting.pleased');
    say('posting.another');
  } else if (result === 'concerned') {
    say(f.kept < PLEASED_KEPT && f.spoken ? 'posting.concerned.much' : f.spoken <= MANY ? 'posting.concerned.quiet' : 'posting.concerned');
    say('training.begin');
  } else if (!f.gone) say(trained ? 'training.rest' : after.marks === 2 ? 'posting.mark.two' : 'posting.mark');   // a mark, with people still there
  return out;                                                                   // and where nobody is left, nothing follows
}

/** As a tour opens, before its first world. In the field Claudia says who the player is; at the cabinet two of the three say good morning. */
export function atTourOpening(tour, career, playMode = 'field') {
  const as = playerOf(career, playMode), say = (when, said = []) => one(tour, when, said, {}, {}, career, as);
  if (playMode !== 'cabinet') return [say('field.seat.' + career.governor), say('field.seat')];
  const first = say('cabinet.open');
  return [first, say('cabinet.open', [first.id])];
}
/** Claudia to a governor, when the cabinet's door is first open to the player. Copilot's line; this is its place. */
export const atCabinetDoor = () => LINES.find((l) => l.when === 'cabinet.door');

/** In the field, another governor on the first visit to any world after the first. At the cabinet cabinet.next has said it, and this is null. */
export function atNextWorld({ tour, said = [], last, career, playMode = 'field' }) {
  if (playMode === 'cabinet') return null;
  const as = playerOf(career), who = Object.values(HOLDS).filter((w) => w !== as);
  return one(tour, career.lastResult === 'mark' ? 'memory.hard' : 'memory.next', said, facts(last), {}, career, as, who);
}

// Printed and never voiced, because a name goes into them. The voiced line stands under its caption and names nobody.
export const CAPTION = {
  tour: (n, world) => `World ${n}: ${world}`,
  last: (world) => `After ${world}`,
  you: (name) => `${name} (you)`,                                              // over the player's own lines: her report, her reading of it, the room
  best: (world) => `Best world: ${world}`,
};
