// journeyui.js: the shelf of journeys on the glass. journey.js holds the rules, this draws.
// Two doors. From the title it opens what was kept. From the pause it keeps the run you are in.
import { el, openPanel } from './panel.js';
import { NAME_MAX } from './journey.js';

const SAY = {
  name: 'Give the journey a name first.',
  taken: 'That name is already on the shelf.',
  full: 'The shelf is full. Clear a journey to make room.',
  text: 'That text is not a journey, or part of it is missing.',
  broken: 'This journey will not open.',
  absent: 'That journey is no longer on the shelf.',
  large: 'This journey is too large to keep.',
  failed: 'The journey could not be kept.',
  state: 'The journey could not be kept.',
  volatile: 'This browser will not store files here. The journey lasts until you close the page. To carry it away, use Copy out on the shelf.',
};
const when = (iso) => { const d = new Date(iso); return Number.isNaN(+d) ? '' : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); };
const isField = (node) => !!(node && node.matches && node.matches('textarea'));

/**
 * The title's door. Resolves with { id, name, state, row } or null.
 * describe(row) gives one line about a journey, from the small row the game kept beside it.
 */
export function showShelf(host, shelf, { describe = () => '' } = {}) {
  return new Promise((resolve) => {
    let at = 0, armed = null, rows = [];
    const list = el('ol', { class: 'sh-shelf' });
    const said = el('p', { class: 'sh-say', role: 'status' });
    const tray = el('div', { class: 'sh-tray' });
    const panel = openPanel(host, { label: 'Journeys', cls: 'sh-card', onKey, onClose: (r) => resolve(r || null) });
    const say = (why) => { said.textContent = SAY[why] || why || ''; };
    const home = () => panel.root.focus({ preventScroll: true });

    function draw() {
      rows = shelf.rows();
      at = Math.max(0, Math.min(at, rows.length - 1));
      list.replaceChildren(...rows.map((r, i) => el('li', { class: i === at ? 'sh-on' : '' },
        el('button', { type: 'button', class: 'sh-open', disabled: r.broken, onclick: () => { at = i; load(); } },
          el('strong', { text: r.name }), el('span', { text: r.broken ? SAY.broken : r.row ? describe(r.row) : '' }), el('time', { text: when(r.savedAt) })),
        el('button', { type: 'button', disabled: r.broken, onclick: () => { at = i; carry(); } }, 'Copy out'),
        el('button', { type: 'button', class: armed === r.id ? 'sh-armed' : '', onclick: () => { at = i; clear(); home(); } }, armed === r.id ? 'Clear it for good?' : 'Clear'))));
      if (!rows.length) list.append(el('li', { class: 'sh-small', text: 'Nothing is kept yet. Begin a visit, then pause to keep the journey.' }));
    }
    function load() {
      const r = rows[at];
      if (!r) return;
      const got = shelf.load(r.id);
      if (got.ok) panel.close(got); else { draw(); say(got.why); }
    }
    function clear() {
      const r = rows[at];
      if (!r) return;
      if (armed !== r.id) { armed = r.id; say(''); draw(); return; }
      armed = null;
      const gone = shelf.erase(r.id);
      draw();
      say(gone ? `${r.name} is cleared.` : 'The journey could not be cleared.');
    }
    function carry() {
      const r = rows[at], text = r && shelf.exportText(r.id);
      if (!text) return;
      const box = el('textarea', { readonly: true, rows: '4', 'aria-label': `${r.name}, as text` });
      box.value = text;
      tray.replaceChildren(el('p', { class: 'sh-small', text: 'Copy this text, then bring it in on another machine.' }), box);
      box.focus();
      box.select();
      const copying = navigator.clipboard && navigator.clipboard.writeText(text);
      const byHand = () => say('Press Ctrl+C to copy.');
      if (copying) copying.then(() => say(`${r.name} is on the clipboard.`), byHand); else byHand();
    }
    function bring() {
      const box = el('textarea', { rows: '4', 'aria-label': 'Paste a journey' });
      let over = false;
      const go = el('button', { type: 'button', class: 'sh-go', onclick: () => {
        const r = shelf.importText(box.value, { replace: over });
        if (r.ok) {
          tray.replaceChildren();
          draw();
          at = Math.max(0, rows.findIndex((x) => x.id === r.id));
          draw();
          say(r.kept === 'volatile' ? 'volatile' : 'The journey is on the shelf.');
          home();
          return;
        }
        if (r.why === 'taken') { over = true; go.textContent = 'Replace the one on the shelf?'; }
        say(r.why);
      } }, 'Put it on the shelf');
      // Other text is another journey: the answer to "replace it?" does not carry over.
      box.addEventListener('input', () => { over = false; go.textContent = 'Put it on the shelf'; });
      tray.replaceChildren(el('p', { class: 'sh-small', text: 'Paste a journey copied out of another browser.' }), box, go);
      box.focus();
    }
    function onKey(k, ev) {
      if (isField(ev.target)) {
        if (k !== 'Escape') return false;
        tray.replaceChildren();
        home();
        return true;
      }
      const letter = k.length === 1 ? k.toLowerCase() : k;
      const was = armed;
      if (letter !== 'x' && k !== 'Delete') armed = null;
      if (k === 'Escape') { if (was) draw(); else panel.close(null); return true; }
      if (k === 'ArrowDown') { at++; draw(); return true; }
      if (k === 'ArrowUp') { at--; draw(); return true; }
      if (k === 'Enter' || k === ' ') { load(); return true; }
      if (letter === 'x' || k === 'Delete') { clear(); return true; }
      if (letter === 'c') { carry(); return true; }
      if (letter === 'b') { bring(); return true; }
      if (was) draw();
      return false;
    }

    panel.root.append(el('h2', { text: 'Journeys' }), list, said, tray, el('footer', { class: 'sh-foot' },
      el('button', { type: 'button', onclick: bring }, 'Bring one in ', el('kbd', { text: 'B' })),
      el('button', { type: 'button', onclick: () => panel.close(null) }, 'Back ', el('kbd', { text: 'Esc' })),
      el('span', { class: 'sh-small', text: '↑ ↓ choose · Enter open · C copy out · X clear' })));
    draw();
  });
}

/**
 * The pause's door. bound is the id this run already has, or null for a first keep.
 * Resolves with { ok, id, kept } or { ok: false, why }, and with null when the player turned back.
 * A bound journey is kept again without asking.
 */
export function keepJourney(host, shelf, { bound = null, state, row = null, suggest = '' }) {
  if (bound) {
    const r = shelf.update(bound, state, row);
    // A shelf cleared in another tab must not cost the player the run: then ask for a name again.
    if (r.ok || (r.why !== 'absent' && r.why !== 'broken')) return Promise.resolve(r);
  }
  return new Promise((resolve) => {
    let kept = null;
    const said = el('p', { class: 'sh-say', role: 'status' });
    const box = el('input', { type: 'text', maxlength: String(NAME_MAX), 'aria-label': 'Name of the journey', autocomplete: 'off', spellcheck: 'false' });
    box.value = suggest;
    const onKey = (k) => { if (k === 'Escape') panel.close(kept); else if (k === 'Enter') keep(); else return false; return true; };
    const panel = openPanel(host, { label: 'Keep this journey', cls: 'sh-card', onKey, onClose: (r) => resolve(r || null) });

    function keep() {
      if (kept) { panel.close(kept); return; }
      const r = shelf.create(box.value, state, row);
      if (!r.ok) { said.textContent = SAY[r.why]; box.focus(); return; }
      if (r.kept !== 'volatile') { panel.close(r); return; }
      kept = r;                              // say so before leaving: the player has to know it will not last
      said.textContent = SAY.volatile;
      box.disabled = true;
      panel.root.focus({ preventScroll: true });
    }

    panel.root.append(el('h2', { text: 'Keep this journey' }), box, said, el('footer', { class: 'sh-foot' },
      el('button', { type: 'button', class: 'sh-go', onclick: keep }, 'Keep ', el('kbd', { text: 'Enter' })),
      el('button', { type: 'button', onclick: () => panel.close(kept) }, 'Back ', el('kbd', { text: 'Esc' }))));
    // The key that opened this panel has not delivered its letter yet. Take focus now and the letter lands in the name.
    setTimeout(() => { if (box.isConnected) { box.focus(); box.select(); } }, 0);
  });
}
