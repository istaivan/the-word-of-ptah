// ptah-test.js: the sim behind the test surface OpenCode staged (window.PTAH_TEST), with the calls cursor added.
// The page and the checks drive the same journey through the same functions, so a pass means the game's own rules.
import * as sim from './sim.js';

const VECTORS = [
  [[0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], 1000], [[10, 20, 30, 40, 50, 60, 70, 80], [10, 20, 30, 40, 50, 60, 70, 80], 1000],
  [[255, 0, 0, 0, 0, 0, 0, 0], [0, 255, 0, 0, 0, 0, 0, 0], 0], [[12, 7, 0, 31, 5, 9, 2, 18], [10, 10, 10, 10, 10, 10, 10, 10], 647],
  [[40, 0, 3, 0, 25, 1, 0, 60], [20, 20, 20, 20, 20, 20, 20, 20], 443], [[1, 1, 1, 1, 1, 1, 1, 1], [255, 255, 255, 255, 255, 255, 255, 255], 8],
  [[3, 1, 4, 1, 5, 9, 2, 6], [2, 7, 1, 8, 2, 8, 1, 8], 648], [[100, 90, 80, 70, 60, 50, 40, 30], [30, 40, 50, 60, 70, 80, 90, 100], 693],
];

/** What anyone outside the rules may see. `world` is the truth: the glass shows `summary`, and says `told`. */
export function view(s) {
  const acted = !!s.act;
  return {
    seed: s.seed, visitNo: s.visit, visits: sim.VISITS, done: s.done,
    world: s.world.slice(), summary: s.summary.slice(), first: s.first.slice(), core: s.core.slice(),
    life: s.life, likeness: sim.likeness(s.world, s.core), score: sim.score(s),
    words: sim.wordsFor(s), hush: s.hush > 0,
    told: s.told && { trouble: sim.TROUBLES[s.told.kind], trait: sim.TRAITS[s.told.trait], force: s.told.force, toll: sim.div(s.told.force * sim.TUNE.toll, 4) },
    leans: s.leans.map((t) => sim.TRAITS[t]),   // each trait, and the one that leans on it
    visit: { choices: acted ? 1 : 0, spoken: acted && s.act.word >= 0 ? sim.WORDS[s.act.word] : null, left: acted && s.act.word < 0, trait: acted ? sim.TRAITS[s.act.trait] : null },
    lifeBefore: s.history.length ? s.history[s.history.length - 1].life : null,   // as it stood when the last visit ended
    read: acted && s.act.read ? { trait: sim.TRAITS[s.act.trait], ...s.act.read } : null,
    conference: s.conference && { trait: sim.TRAITS[s.conference.trait], told: s.conference.told, truth: s.conference.truth, off: s.conference.off, readings: sim.READINGS.slice(), chosen: s.conference.choice < 0 ? null : sim.READINGS[s.conference.choice] },
  };
}

/** The rules checking themselves where they run: in the page, and inside the desktop build. */
export function selfCheck() {
  const checks = [];
  const check = (name, ok, detail) => checks.push({ name, ok: !!ok, detail: String(detail) });
  // The names are the ones tools/probe_checks.json asks for, and OpenCode's protocol uses.
  const hits = VECTORS.filter(([a, b, want]) => sim.likeness(a, b) === want).length;
  check('likeness_contract', hits === VECTORS.length, `${hits}/${VECTORS.length} contract vectors`);
  const script = Array.from({ length: sim.VISITS }, (_, i) => [i % 5, (i % 3) - 1, i % 3]);
  const a = sim.playScript('self-check', script), b = sim.playScript('self-check', script);
  check('determinism', JSON.stringify(a.after) === JSON.stringify(b.after), `the same journey twice, ${a.after.length - 1} generations`);
  check('journey_ends', a.s.done && Number.isInteger(sim.score(a.s)), `score ${sim.score(a.s)}`);
  const s = sim.newJourney('self-check'), before = s.world.join();
  sim.leave(s);
  check('leave_is_silent', s.world.join() === before, 'eight counts unchanged');
  check('one_choice_only', sim.speak(s, 'Warmth').refused === 'spent' && sim.leave(s).refused === 'spent', 'a second act is refused');
  const t = sim.newJourney('self-check'), said = sim.speak(t, 'Warmth');
  check('speak_changes', said.price > 0 && t.world.join() !== before, `a word cost ${said.price} in a thousand`);
  check('likeness_reported', view(t).likeness === sim.likeness(t.world, t.core), view(t).likeness);
  return { ok: checks.every((c) => c.ok), checks };
}

/** onChange is called after every call that moves the journey, so the page can draw what the checks did. */
export function makeSurface({ version, seed = 'ptah-probe-1', onChange = () => {}, ready = Promise.resolve(true) }) {
  let s = sim.newJourney(seed);
  const moved = (r) => { onChange(s); return r; };
  return {
    version, ready, likeness: sim.likeness, selfCheck,
    start: (x = seed) => { s = sim.newJourney(x); return moved(view(s)); },
    state: () => view(s),
    speak: (word, { trait } = {}) => moved(sim.speak(s, word, trait)),
    leave: ({ trait } = {}) => moved(sim.leave(s, trait)),
    staple: () => sim.staple(s),
    choose: (reading) => moved(sim.choose(s, reading)),
    next: () => moved(sim.next(s)),
    /** The whole journey as plain data, for keeping, and back. */
    save: () => JSON.parse(JSON.stringify(s)),
    load: (kept) => { s = JSON.parse(JSON.stringify(kept)); return moved(view(s)); },
  };
}
