// say.js: the plain words on the glass: labels, instructions, and what just happened. Nobody speaks these.
// v0.52 (Douglas, 11 December): straightforward English. One name for one thing, everywhere:
//   report = what the governors were told     original = the record made on the spot     problem = this visit's trouble
//   word = one of the four kinds of help       life, likeness to the Core = the two numbers the player looks after
// What people say comes from words.js by way of speech.js.
export { SAY_V051, OFFICES as V051_OFFICES, NAMES as V051_NAMES } from './say-v051.js';

/** What each trait means in daily life there. The eight names are the rules' own; the second word is for the reader. */
export const MEANS = { stone: 'building', water: '', grain: 'food', song: 'music', salt: 'trade', shade: 'shelter', flight: 'travel', stillness: 'rest' };
export const named = (t) => (MEANS[t] ? `${t} (${MEANS[t]})` : t);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const THIRTY = 'Thirty years have passed.';

export const SAY = {
  title: 'The Word of Ptah', sub: 'Evercookie Saga III',
  opening: 'You come from the Core, a large and powerful civilisation. You are sent to help smaller worlds. Every time you help one, it becomes a little more like the Core. Keep each world alive, and keep it different.',
  credit: 'Made for the Honest AI Jam · © 2026 Douglas P. Stoothoff · Claudia by anabology',
  // The rules on one page, for the pause.
  howTitle: 'How to play',
  how: [
    'You visit a world twelve times, thirty years apart. Each visit has one problem.',
    'You do one thing on each visit. Use one of the four words to fix the problem, or use no word and check one original record.',
    'A word helps, and it also makes the world more like the Core. Pick the word that fits the problem. A wrong word fixes only part of it.',
    'The reports you are given slowly become wrong, because each one is copied from the last. If you use a word on the wrong trait, the world loses 50 life.',
    'Your score is the life that is left, multiplied by how much of its difference from the Core the world has kept.',
  ],
  keys: '1 to 4 use a word · 5 use no word and check an original record · ↑ ↓ choose a trait · Enter go on · L look at the planet · T show how likeness is measured · Esc pause',
  // The header
  life: 'Life', likeness: 'Likeness to the Core', high: 'keep it high', low: 'keep it low', of: 'of 1000',
  // The eight traits
  legend: 'The eight traits of this world, according to the report. Choose one, then act.',
  key: { now: 'now, according to the report', first: 'when we first arrived', core: 'the Core' },
  affects: (t) => `affects ${t}`,
  mark: { want: 'too low', glut: 'too high', rift: 'link broken', fading: 'named in the report' },
  checked: (v, now) => (v === now ? 'checked on this visit' : `checked on visit ${v}`),
  row: (t, other, first, told, core) => `${cap(named(t))}: ${told} now, according to the report. ${first} when we first arrived. ${core} in the Core. A change in ${t} also changes ${other} a little.`,
  // The problem
  trouble: {
    want: (t) => `Problem: there is too little ${named(t)}.`,
    glut: (t) => `Problem: there is too much ${named(t)}.`,
    rift: (t, other) => `Problem: the link between ${named(t)} and ${named(other)} is broken. This costs 10 life on every visit until it is repaired.`,
    fading: (t) => `Problem: the whole population is shrinking. The report points to ${named(t)}.`,
  },
  toll: (n) => `If you do not fix it, it will cost about ${n} life.`,
  words: { Warmth: 'Raises a trait that is too low. Pulls 2.', 'a Bend': 'Lowers a trait that is too high. Pulls 3.', 'a Mending': 'Repairs a broken link. Pulls 5.', 'the Heir': 'Helps a shrinking population. Pulls 8.' },
  pulls: (n) => `Pulls ${n === 8 ? 'all 8' : n} traits toward the Core.`,
  hush: 'You promised this world a visit without words. You can still check a record.',
  silence: (t) => `Use no word. Check the original record for ${named(t)}`,
  silenceSays: 'Pulls nothing toward the Core, and shows whether the report is right. The problem stays.',
  // What the one act did
  spoke: (w, t) => `You used ${w} on ${named(t)}.`,
  sent: (who, w, t) => `${who} used ${w} on ${named(t)}, as you asked.`,
  /** fits: the right word for the problem. lands: on the trait that has it. life: what it did to life. told: the player followed the report. */
  did: ({ fits, lands, life, told }) => (lands
    ? (fits ? `It worked. The problem is solved.${life > 0 ? ` Life went up by ${life}.` : ''}` : 'It was the wrong word for this problem, so only half of it is solved.')
    : `The problem was somewhere else${told ? ': the report was wrong' : ''}.${life === null ? ' Life went down.' : life < 0 ? ` Life went down by ${-life}.` : ''} ${fits ? 'Half' : 'Most'} of the problem remains.`),
  pulled: (traits) => (traits.length === 8 ? 'All eight traits were pulled toward the Core.' : `${cap(list(traits))} were pulled toward the Core.`),
  read: (t, told, truth) => `You checked the original record for ${named(t)}. ` + (told === truth ? `It says ${truth}, the same as the report.`
    : truth === 0 ? `The report said ${told}. The original says 0: it has disappeared, and it cannot come back. The report has been corrected.`
      : `The report said ${told}. The original says ${truth}. The report has been corrected.`),
  stays: (n) => `The problem was not fixed. It will cost about ${n} life.`,
  eased: (n) => `Today’s problem will cost about ${Math.ceil(n / 4)} life.`,
  decided: {
    plates: 'You decided to attach the original to every report from now on.', garden: 'You decided to correct the mistake.',
    threshold: 'You decided to leave this world alone. On the next visit you cannot use a word.',
  },
  world: (name) => `This world is called ${name}.`,
  next: 'Go to the next visit', last: 'Finish the last visit',
  years: (d) => `${THIRTY} ` + (d < 0 ? `This world lost ${-d} life.` : d > 0 ? `This world gained ${d} life.` : 'Life did not change.'),
  // The conference
  room: 'You found a mistake in the report. The governors disagree about what to do. Listen to them, then choose.',
  hear: 'Hear the three suggestions', back: 'Back to the visit',
  readings: { plates: 'Attach the originals', garden: 'Correct the mistake', threshold: 'Leave them alone' },
  costs: {
    plates: () => 'Future reports will be much more accurate. Costs 10 life now.',
    garden: (t, gone) => `${gone ? `Nothing can bring ${t} back, but today’s problem` : `Moves ${t} halfway back to what it was when we first arrived. Today’s problem`} will do at most a quarter of its damage. Pulls every trait slightly toward the Core.`,
    threshold: () => 'This world returns to its own ways faster. You cannot use a word on the next visit.',
  },
  staple: 'Compare report and original, visit by visit', stapled: (t) => `${cap(named(t))}: what the reports said, and what was true`,
  table: { visit: 'visit', told: 'report', truth: 'original' },
  // The instrument
  tape: 'How likeness is measured',
  tapeSays: 'This is the real program that compares this world with the Core. It is written in Forth, an old programming language. Below it are the numbers it was given, and its answer, out of 1000.',
  tapeRan: (world, core, n) => `this world (report)  ${world.join(' ')}\nthe Core             ${core.join(' ')}\nlikeness             ${n}`,
  // Pages about the making
  made: 'How this was made',
  madeBy: 'Directed by Douglas P. Stoothoff. The code was written by AI models, at his word. The logbook in the FULL download says which of them did what, and what they got wrong.',
  madeOf: (n, total) => `How this was made · ${n} · ${total}`,
  lines: 'Line count',
  linesSub: (v, h) => `v${v} · same tally as the logbook · ${h}`,
  // The end of a world
  end: 'the twelve visits are over', coached: 'the four training visits are over', dead: 'nobody is left',
  score: 'Score', sum: (life, kept) => `Life left: ${life} of 1000. Difference from the Core kept: ${kept} of 1000. Multiply the two and you have the score.`,
  told: (a, b) => (a === b ? `Likeness to the Core at the end: ${b} of 1000, and the report has it right.` : `Likeness to the Core at the end: ${b} of 1000. The report says ${a}.`),
  door: 'From now on you can also play as President Claudia, from the title page.',
  finish: 'Finish the tour', goOn: 'Go on',
};
