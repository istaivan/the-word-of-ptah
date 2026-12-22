// guide.js: the first visit, shown one step at a time on the real screen. It never takes the keyboard or covers a control: the player can act at
// any moment, and the guide follows. It is shown once on this machine for a governor, and once for the President.
import { el } from './shell/panel.js';

/**
 * host: where the card hangs (the picture of the planet, which needs no reading). parts: name -> the node a step is about.
 * store: remembers that it has been seen. on: called when it opens or closes.
 */
export function mountGuide({ host, parts, store }) {
  const title = el('strong'), count = el('small'), text = el('p');
  const next = el('button', { type: 'button', class: 'v-guide-next', onclick: () => step(at + 1) });
  const skip = el('button', { type: 'button', onclick: () => stop() }, 'Skip the guide');
  const card = el('aside', { class: 'v-guide', role: 'status', 'aria-label': 'Guide to the first visit' }, el('header', {}, title, count), text, el('footer', {}, next, skip));
  let steps = [], at = -1, lit = null, key = '';
  const light = (node) => { if (lit) lit.classList.remove('v-lit'); lit = node || null; if (lit) lit.classList.add('v-lit'); };
  function stop() { if (at < 0) return; at = -1; light(null); card.remove(); document.body.classList.remove('guiding'); if (key) store.set(key, 'seen'); }
  function step(n) {
    if (n >= steps.length) { stop(); return; }
    at = n;
    const s = steps[n], last = n === steps.length - 1;
    title.textContent = s.title; count.textContent = `${n + 1} of ${steps.length}`; text.textContent = s.text;
    next.hidden = !!s.act; next.replaceChildren(...(last ? ['Close'] : ['Next ', el('kbd', { text: 'Enter' })]));
    light(parts[s.part] && parts[s.part]());
    card.classList.toggle('v-guide-low', !!s.after);            // after the act the picture above shows the original record: leave it free
    if (s.after && parts.after) parts.after().before(card); else host.prepend(card);
    document.body.classList.add('guiding');
    // On a narrow screen the card stands in the page above the picture, and covers nothing. It is brought into view, with what it is about below it.
    if (window.innerWidth <= 900 || window.innerHeight <= 500) card.scrollIntoView({ block: 'start' });
  }
  return {
    get on() { return at >= 0; },
    seen: (k) => store.get(k) === 'seen',
    start(list, k = '') { steps = list; key = k; step(0); },
    /** The player has acted: go to the step that waits for that, wherever the guide had got to. */
    acted() { if (at < 0) return; const n = steps.findIndex((s) => s.after); if (n < 0) stop(); else if (at < n) step(n); },
    /** Enter, while the visit has no other use for it. */
    enter() { if (at < 0 || steps[at].act) return false; step(at + 1); return true; },
    stop,
  };
}

/** The steps for this visit. t: what is true of it now. Every sentence is checked against the rules in sim.js. */
export function firstVisit(t) {
  return [
    ...(t.cabinet ? [{ part: 'heads', title: 'You are President Claudia', text: `Your three governors each look after some worlds. The gold ring shows whose world this is: ${t.whose}’s. You decide, and Carmenta goes there for you.` }] : []),
    { part: 'top', title: 'The two numbers that matter', text: 'Life shows how well the people are. Keep it high. Likeness shows how much this world has become like the Core. Keep it low.' },
    { part: 'traits', title: 'Eight traits', text: 'These eight bars describe the world, as the report gives them. The white line is where each trait was when we first arrived. The gold line is the Core.' },
    { part: 'problem', title: 'One problem on each visit', text: `This time there is too little ${t.trait}. If you do not fix it, it will cost about ${t.toll} life.` },
    { part: 'fit', title: 'You can use one word', text: 'Each button says what its word is for. Warmth raises a trait that is too low, so it fits this problem. It also pulls 2 traits toward the Core: they become a little more like it.' },
    { part: 'none', title: 'Or use no word', text: 'Then nothing is pulled toward the Core, and you see one original record. The report is a copy, and copies can be wrong. But the problem stays.' },
    { part: 'acts', title: 'Your turn', text: 'Choose one of the five buttons. There is no clock, and you cannot lose the game on the first visit.', act: true },
    { part: 'said', title: 'What happened', text: 'Read what your choice did. Then go to the next visit, thirty years later. After twelve visits you get a score.', after: true },
  ];
}
