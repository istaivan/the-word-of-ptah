// hallui.js: the Hall and the carving of three letters. hall.js holds the rules, this draws.
import { el, openPanel } from './panel.js';
import { initialsStart, initialsStep } from './hall.js';

const num = (v) => (typeof v === 'number' ? v.toLocaleString('en-US') : String(v));

/** facts: [{ key, label }], the figures this game wants beside a score. lit: the place to light up, 1-based. */
export function drawHall(node, hall, { facts = [], title = 'The Hall', lit = 0 } = {}) {
  const rows = hall.rows();
  const body = el('tbody');
  for (let i = 0; i < hall.places; i++) {
    const r = rows[i];
    body.append(el('tr', { class: r ? (i + 1 === lit ? 'sh-lit' : '') : 'sh-blank' },
      el('td', { text: String(i + 1).padStart(2, '0') }),
      el('td', { class: 'sh-who', text: r ? r.who : '···' }),
      el('td', { text: r ? num(r.score) : '·' }),
      ...facts.map((f) => el('td', { text: r && r.facts[f.key] != null ? num(r.facts[f.key]) : '' }))));
  }
  const heads = ['#', 'Who', 'Score', ...facts.map((f) => f.label)].map((text) => el('th', { text }));
  node.append(el('h2', { text: title }), el('table', { class: 'sh-hall' }, el('thead', {}, el('tr', {}, ...heads)), body));
  if (!rows.length) node.append(el('p', { class: 'sh-small', text: 'No one is carved here yet.' }));
}

/** foot: anything the game wants to say under the table. */
export function showHall(host, hall, opts = {}) {
  return new Promise((resolve) => {
    const leave = (k) => { if (k !== 'Escape' && k !== 'Enter' && k !== ' ') return false; panel.close(); return true; };
    const panel = openPanel(host, { label: 'The Hall', cls: 'sh-card', onKey: leave, onClose: resolve });
    drawHall(panel.root, hall, opts);
    if (opts.foot) panel.root.append(opts.foot);
    panel.root.append(el('footer', { class: 'sh-foot' }, el('button', { type: 'button', class: 'sh-go', onclick: () => panel.close() }, 'Back ', el('kbd', { text: 'Esc' }))));
  });
}

/** Asks for three letters. Resolves with them, or with null when the player would rather not. */
export function askInitials(host, { place = 0, score = 0, last = '' } = {}) {
  return new Promise((resolve) => {
    let st = initialsStart(last);
    const said = el('p', { class: 'sh-say', role: 'status' });
    const wheels = [0, 1, 2].map((i) => {
      // A clicked arrow would keep Enter for itself, and Enter has to carve. Hand the keyboard back.
      const turn = (k) => { st = { ...st, at: i }; press(k); panel.root.focus({ preventScroll: true }); };
      const letter = el('b');
      const node = el('div', { class: 'sh-wheel', onwheel: (e) => { e.preventDefault(); turn(e.deltaY < 0 ? 'ArrowUp' : 'ArrowDown'); } },
        el('button', { type: 'button', tabindex: '-1', 'aria-label': `Letter ${i + 1}, next`, onclick: () => turn('ArrowUp') }, '▲'), letter,
        el('button', { type: 'button', tabindex: '-1', 'aria-label': `Letter ${i + 1}, previous`, onclick: () => turn('ArrowDown') }, '▼'));
      return { letter, node };
    });
    const panel = openPanel(host, { label: 'Carve your initials', cls: 'sh-card sh-initials', onKey: (k) => { if (k === 'Escape') panel.close(null); else press(k); }, onClose: resolve });

    function press(k) {
      const was = st;
      st = initialsStep(st, k);
      if (st.done) { panel.close(st.slots.join('')); return; }
      said.textContent = k === 'Enter' && st === was ? 'Carve at least one letter.' : '';
      wheels.forEach((w, i) => { w.letter.textContent = st.slots[i] === ' ' ? '␣' : st.slots[i]; w.node.classList.toggle('sh-on', i === st.at); });
    }

    panel.root.append(
      el('h2', { text: place ? `Place ${place} of twenty` : 'The Hall' }), el('p', { class: 'sh-score', text: num(score) }),
      el('div', { class: 'sh-wheels' }, ...wheels.map((w) => w.node)), said,
      el('p', { class: 'sh-small', text: 'Type, or turn the letters with the arrow keys.' }),
      el('footer', { class: 'sh-foot' },
        el('button', { type: 'button', class: 'sh-go', onclick: () => press('Enter') }, 'Carve ', el('kbd', { text: 'Enter' })),
        el('button', { type: 'button', onclick: () => panel.close(null) }, 'Not this time ', el('kbd', { text: 'Esc' }))));
    press('');
  });
}

/** The end of a run: asks only when the score takes a place. Remembers the letters for next time. */
export async function enterHall(host, hall, store, score, facts = {}) {
  const place = hall.placeFor(score);
  if (!place) return { place: 0 };
  const who = await askInitials(host, { place, score, last: store.get('initials') || '' });
  if (who === null) return { place: 0, declined: true };
  store.set('initials', who);
  return { who, ...hall.record(who, score, facts) };
}
