// v0.52 (claude): the same labels in plain English. Copilot's own wording is kept in swarm/staging/copilot/v051-glass/say-v051.js.
// say-v051.js: the plain words v0.51 adds to the glass, in say.js's shape: labels and what just happened. Nobody speaks
// these; what people say is claude's (words). Staged by copilot for the primary to merge into SAY or import beside it.
// Checked by check-say.mjs. No number from the rubric is here, so a retune cannot make a label false.
const OFFICE = { plates: 'the Plates', garden: 'the Garden', threshold: 'the Threshold' };
const NAME = { plates: 'Justina', garden: 'Hortensia', threshold: 'Cardea' };

export const SAY_V051 = {
  // ── the two doors on the Journey (H8, H9: Field = you are a governor; Cabinet = you are the President) ──
  doors: {
    title: 'Two doors',
    field: { label: 'Play as a governor', says: 'You are a governor. You travel from world to world and report to President Claudia.' },
    first: 'Begin',                                                 // claude: while there is only one door it needs no name
    cabinet: { label: 'Play as Claudia', door: 'Play as Claudia', says: 'You are President Claudia. You manage all three governors, and you send Carmenta to each world.' },
    cabinetShut: 'You can play as President Claudia after one good world as a governor.',
    keys: 'F the field · C the cabinet · Esc back',
  },
  // ── which governor you are, in the field: chosen once, in fiction, at the start of a tour ──
  seat: {
    ask: 'Which office is yours, this tour?',
    option: (g) => `Governor of ${OFFICE[g]}`,
    kept: (g) => `You are ${NAME[g]}, Governor of ${OFFICE[g]}, until the tour ends.`,
    caption: (g) => `${NAME[g]} (you)`,                               // under your own head on the visit glass (claude, H9)
  },
  // ── the head on the visit glass (H9: at most one) ──
  face: {
    speaker: 'Carmenta',                          // cabinet
    alt: { speaker: 'Carmenta, envoy of the Core, in a plain uniform with a gold star and four silver on each shoulder', plates: 'Justina, Governor of the Plates', garden: 'Hortensia, Governor of the Garden', threshold: 'Cardea, Governor of the Threshold', claudia: 'President Claudia' },
  },
  // ── a tour, and where you are in it ──
  tour: {
    world: (name, kind) => (kind ? `${name} · ${kind}` : name),
    nth: (n) => `World ${n} of this tour`,
    next: 'Go on to the next world', nextKey: 'Enter',
    training: (n, of) => `Practice visit ${n} of ${of}`,
    train: 'Start the four practice visits',                           // claude
    trainingNote: 'These are practice visits. The score does not count.',
    rest: 'Go on to a new world',
    marks: (n) => (n === 0 ? '' : `You have ${n === 1 ? 'one mark' : n === 2 ? 'two marks' : 'three marks'}. At three marks the tour ends`),
    cabinetMarks: (n) => (n === 0 ? '' : `You and your governors have ${n === 1 ? 'one mark' : n === 2 ? 'two marks' : 'three marks'}. At three marks the tour ends`),   // claude: the mark is everybody's there
    whose: (g) => `${NAME[g]} looks after this world`,                  // cabinet: whose world this is
  },
  // ── how a posting ended: what the glass says before anyone speaks. Kind; no verdict words ──
  ended: {
    pleased: 'President Claudia is pleased. You can go on to another world.',
    concerned: 'This world did not do well enough. Next come four short practice visits, and then a new world.',
    mark: 'This world ended in very bad shape, so you get a mark. At three marks the tour ends.',
    failed: 'The practice did not go well enough, so you get a mark. At three marks the tour ends.',
    hall: 'That is your third mark, so this tour is over. Your best score goes into the Hall.',
    noWall: 'That is your third mark, so this tour is over.',                             // claude: when the wall has twenty better
    cabinet: {
      hall: 'That is the third mark, so this tour is over. Your best score goes into the Hall.', noWall: 'That is the third mark, so this tour is over.',   // claude
      pleased: (g) => `${NAME[g]}’s world is doing well. You can go on to another one.`, concerned: (g) => `${NAME[g]}’s world did not do well enough. Next come four short practice visits, and then a new world.`,
      mark: (g) => `${NAME[g]}’s world ended in very bad shape, so you all get a mark. At three marks the tour ends.`, failed: 'The practice did not go well enough, so you all get a mark. At three marks the tour ends.' },
  },
  // ── the Hall and the Journey shelf ──
  hall: {
    stamp: (world, kind) => (world ? (kind ? `${world} · ${kind}` : world) : ''),     // beside the initials: the best world of the tour
    fact: 'Best world',
    tour: (worlds) => (worlds === 1 ? 'One world' : `${worlds} worlds`),
    shelf: (r) => `${r.world ? r.world + ' · ' : ''}visit ${r.visit}, life ${r.life}`,
    again: 'You can start a new tour whenever you like.',
  },
};
export const OFFICES = OFFICE, NAMES = NAME;
