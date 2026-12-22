// splash.js: the opening pages on the glass. flow.js decides, this draws.
// v0.51 (opencode): optional quiet Cabinet door button (C) in the existing footer when `cabinet: true`.
// v0.51 (cursor-b harvest): door labels from Copilot's SAY_V051.
// v0.52: X / Z step the dots (same attract habit as Riders of the Nine Planes); click a dot to jump.
import { el, openPanel } from './panel.js';
import { flowStart, flowStep } from './flow.js';
import { SAY_V051 } from '../say.js';

/**
 * pages: [{ id, ms, label, draw(node) }]. The title is first. HOW THIS WAS MADE precedes LINE COUNT; LINE COUNT is last, by house custom (Riders onward).
 * still: hold the page where it is (a capture, or a player who asked for less motion).
 * cabinet: when true, show the quiet second door ("Cabinet C") beside Begin (Field).
 * Resolves with 'start', 'cabinet', 'journeys' or 'hall', and closes itself.
 */
export function showSplash(host, pages, { page = 0, still = false, cabinet = false } = {}) {
  return new Promise((resolve) => {
    let st = { ...flowStart(), page };
    let drawn = -1;
    const body = el('div', { class: 'sh-page' });
    const dots = el('nav', { class: 'sh-dots', 'aria-label': 'Pages' });
    const key = (k) => { const was = st; step({ type: 'key', key: k }); return st !== was; };
    const panel = openPanel(host, { label: 'Opening pages', cls: 'sh-splash', onKey: key, onClose: (out) => { clearInterval(timer); resolve(out); } });
    pages.forEach((p, i) => dots.append(el('button', { type: 'button', 'aria-label': p.label || p.id, title: p.label || p.id, onclick: () => step({ type: 'page', page: i }) })));
    const doors = SAY_V051 && SAY_V051.doors;
    const fieldLabel = cabinet ? ((doors && doors.field && doors.field.label) || 'The field') : ((doors && doors.first) || 'Begin');
    const cabinetLabel = (doors && doors.cabinet && (doors.cabinet.door || doors.cabinet.label)) || 'The cabinet, as Claudia';
    panel.root.append(body, el('footer', { class: 'sh-foot' },
      el('button', { type: 'button', class: 'sh-go', title: (cabinet && doors && doors.field && doors.field.says) || '', onclick: () => key('Enter') }, fieldLabel + ' ', el('kbd', { text: 'Enter' })),
      cabinet ? el('button', { type: 'button', title: (doors && doors.cabinet && doors.cabinet.says) || '', onclick: () => key('c') }, cabinetLabel + ' ', el('kbd', { text: 'C' })) : null,
      el('button', { type: 'button', onclick: () => key('j') }, 'Journeys ', el('kbd', { text: 'J' })),
      el('button', { type: 'button', onclick: () => key('h') }, 'Hall ', el('kbd', { text: 'H' })),
      el('span', { class: 'sh-pages-keys', 'aria-label': 'Turn pages' }, el('kbd', { text: 'Z' }), ' back · ', el('kbd', { text: 'X' }), ' next'),
      dots));

    function step(event) {
      st = flowStep(st, pages, event);
      if (st.out) { panel.close(st.out); return; }
      if (st.page === drawn) return;
      drawn = st.page;
      body.replaceChildren();
      body.dataset.page = pages[drawn].id;
      body.scrollTop = 0;
      pages[drawn].draw(body);
      [...dots.children].forEach((d, i) => { if (i === drawn) d.setAttribute('aria-current', 'page'); else d.removeAttribute('aria-current'); });
    }

    // On a touch screen there are no X and Z keys: a sideways swipe turns the page.
    let from = null;
    body.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') from = [e.clientX, e.clientY]; });
    body.addEventListener('pointerup', (e) => {
      if (!from) return;
      const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) step({ type: 'key', key: dx < 0 ? 'x' : 'z' });
    });
    body.style.touchAction = 'pan-y';

    let last = performance.now();
    const timer = setInterval(() => {
      const t = performance.now(), ms = Math.min(t - last, 500);
      last = t;
      if (!still && !document.hidden && panel.onTop && !body.contains(document.activeElement)) step({ type: 'tick', ms });
    }, 200);
    step({ type: 'page', page });
  });
}
