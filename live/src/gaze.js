// gaze.js: a hand on the world. Drag to turn it, the wheel or two fingers to come closer, and a way to have it fill the
// screen with the name of each trait hung where it shows. It changes nothing but the view.
import { el } from './shell/panel.js';

const TURN = 0.0062, STEP = 0.09;             // radians for each pixel, and for each press of an arrow

/**
 * frame:  the element the picture hangs in. show(fn): calls fn with the picture when there is one (visit.js, hang()).
 * traits: their names. tell(i): one line about a trait. pick(i): the player has pointed at one.
 */
export function mountGaze(frame, { show, traits, tell, pick }) {
  let wide = false, raf = 0, moved = 0, gap = 0;
  const hands = new Map();
  const look = (fn) => show((v) => { if (v.look) fn(v.look); });
  const names = traits.map((t, i) => el('button', { type: 'button', class: 'v-name', tabindex: '-1', onclick: () => { pick(i); said.textContent = tell(i); mark(i); } }, t));
  const said = el('p', { class: 'v-tell', role: 'status' });
  const opener = el('button', { type: 'button', class: 'v-look', title: 'Look closer (L)', onclick: () => widen(!wide) });
  const layer = el('div', { class: 'v-names' }, ...names);
  const hint = el('p', { class: 'v-hint', text: 'Drag to turn · wheel to come closer · double-click to come back' });
  frame.append(layer, said, hint, opener);
  const mark = (i) => names.forEach((n, k) => n.classList.toggle('v-on', k === i));

  function widen(on) {
    if (on === wide) return;
    let can = false;
    look((l) => { can = true; l.whole(on); if (!on) l.zoom(0); });
    if (on && !can) return;
    wide = on;
    document.body.classList.toggle('gazing', on);
    opener.replaceChildren(on ? 'Back to the visit ' : 'Look closer ', el('kbd', { text: on ? 'Esc' : 'L' }));
    said.textContent = '';
    mark(-1);
    cancelAnimationFrame(raf);
    if (on) follow();
  }
  /** The names keep to their places as the world turns under them. One that is round the back is faint. */
  function follow() {
    if (!wide) return;
    let here = false;
    look((l) => {
      here = true;
      const W = frame.clientWidth, H = frame.clientHeight, spots = l.where().map((p) => ({ x: p.x * W, y: p.y * H, hidden: p.hidden }));
      // Names that would lie on each other move apart, up and down, a little at a time.
      for (let round = 0; round < 6; round++) for (let a = 0; a < spots.length; a++) for (let b = a + 1; b < spots.length; b++) {
        const p = spots[a], q = spots[b], dy = q.y - p.y;
        if (Math.abs(q.x - p.x) < 84 && Math.abs(dy) < 32) { const push = (32 - Math.abs(dy)) / 2, way = dy < 0 ? -1 : 1; p.y -= push * way; q.y += push * way; }
      }
      spots.forEach((p, i) => {
        const n = names[i];
        n.style.left = `${Math.max(46, Math.min(W - 46, p.x))}px`;
        n.style.top = `${Math.max(64, Math.min(H - 60, p.y))}px`;
        n.classList.toggle('v-behind', p.hidden);
      });
    });
    if (!here) { widen(false); document.body.classList.remove('gazing'); wide = false; return; }   // the picture was taken down
    raf = requestAnimationFrame(follow);
  }

  const onName = (ev) => ev.target.closest && ev.target.closest('button');
  frame.addEventListener('pointerdown', (ev) => {
    if (onName(ev) || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    hands.set(ev.pointerId, [ev.clientX, ev.clientY]);
    frame.setPointerCapture(ev.pointerId);
    moved = gap = 0;
    look((l) => l.hold(true));
    frame.classList.add('v-held');
  });
  frame.addEventListener('pointermove', (ev) => {
    const was = hands.get(ev.pointerId);
    if (!was) return;
    const dx = ev.clientX - was[0], dy = ev.clientY - was[1];
    hands.set(ev.pointerId, [ev.clientX, ev.clientY]);
    moved += Math.abs(dx) + Math.abs(dy);
    if (hands.size === 2) {                   // two fingers: the distance between them
      const [a, b] = [...hands.values()], now = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (gap) look((l) => l.zoom(l.zoom() + (now - gap) / 260));
      gap = now;
    } else look((l) => l.turn(dx * TURN * (1 - Math.max(0, l.zoom()) * 0.55), dy * TURN * (1 - Math.max(0, l.zoom()) * 0.55)));
  });
  const lift = (ev) => {
    if (!hands.delete(ev.pointerId)) return;
    gap = 0;
    if (hands.size) return;
    look((l) => l.hold(false));
    frame.classList.remove('v-held');
  };
  frame.addEventListener('pointerup', lift);
  frame.addEventListener('pointercancel', lift);
  frame.addEventListener('wheel', (ev) => {
    let here = false;
    look((l) => { here = true; l.zoom(l.zoom() - ev.deltaY * (ev.deltaMode === 1 ? 33 : 1) * 0.0011); });
    if (here) ev.preventDefault();            // the wheel is for the world while the pointer is on it
  }, { passive: false });
  frame.addEventListener('dblclick', (ev) => { if (!onName(ev)) look((l) => l.home()); });
  opener.append('Look closer ', el('kbd', { text: 'L' }));

  return {
    get wide() { return wide; },
    widen,
    /** Keys, while the world fills the screen. Returns true when it has used one. */
    key(k) {
      if (!wide) return false;
      const by = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[k];
      if (by) look((l) => l.turn(...by));
      else if (k === '+' || k === '=') look((l) => l.zoom(l.zoom() + 0.12));
      else if (k === '-') look((l) => l.zoom(l.zoom() - 0.12));
      else if (k === '0' || k === 'Home') look((l) => l.home());
      else if (k === 'Escape' || k === 'l' || k === 'L' || k === 'Enter') widen(false);
      return true;                            // nothing is said or done to the world by accident while looking at it
    },
  };
}
