// hall.js: twenty places, ranked by one whole number. Pure.
// The Hall does not know how a visit is scored. It is handed the number and the few figures worth
// showing beside it. It starts empty: every row on it was played on this machine.

export const PLACES = 20;
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-. ';
const KEY = 'hall';

export function cleanInitials(who) {
  const s = [...String(who ?? '').toUpperCase()].filter((c) => LETTERS.includes(c)).join('');
  return s.slice(0, 3).padEnd(3, ' ');
}
const cleanScore = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0);
function cleanRow(r) {
  if (!r || typeof r !== 'object' || !cleanScore(r.score)) return null;
  const facts = {};
  if (r.facts && typeof r.facts === 'object') {
    for (const [k, v] of Object.entries(r.facts).slice(0, 8)) if (typeof v === 'string' || Number.isFinite(v)) facts[k] = v;
  }
  return { who: cleanInitials(r.who), score: r.score, facts, at: typeof r.at === 'string' ? r.at : '' };
}

export function makeHall(store, { places = PLACES, now = () => new Date().toISOString() } = {}) {
  const read = () => {
    const list = store.getJSON(KEY, []);
    // Array.sort is stable: of two equal scores, the one that was there first keeps the higher place.
    return (Array.isArray(list) ? list : []).map(cleanRow).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, places);
  };
  return {
    places,
    rows: read,
    /** The place this score would take, 1-based, or 0 when it takes none. A tie goes below the row it ties. */
    placeFor(score) {
      const s = cleanScore(score);
      if (!s) return 0;
      const at = read().filter((r) => r.score >= s).length + 1;
      return at <= places ? at : 0;
    },
    record(who, score, facts = {}) {
      const row = cleanRow({ who, score, facts, at: now() });
      const place = this.placeFor(score);
      if (!row || !place) return { place: 0, kept: 'ok' };
      const list = read();
      list.splice(place - 1, 0, row);
      return { place, kept: store.setJSON(KEY, list.slice(0, places)) };
    },
  };
}

// The rotary entry as a pure step, so a key, a click, a touch and a gamepad all take the same road.
export function initialsStart(last = '') {
  const s = cleanInitials(last || 'AAA');
  return { slots: [...s], at: 0, done: false };
}
export function initialsStep(st, key) {
  if (st.done) return st;
  const slots = st.slots.slice();
  const turn = (d) => { slots[st.at] = LETTERS[(LETTERS.indexOf(slots[st.at]) + d + LETTERS.length) % LETTERS.length]; return { ...st, slots }; };
  if (key === 'ArrowUp') return turn(1);
  if (key === 'ArrowDown') return turn(-1);
  if (key === 'ArrowLeft' || key === 'Backspace') return { ...st, at: Math.max(0, st.at - 1) };
  if (key === 'ArrowRight') return { ...st, at: Math.min(2, st.at + 1) };
  if (key === 'Enter') return slots.join('').trim() ? { ...st, done: true } : st;
  const c = String(key).toUpperCase();
  if (c.length === 1 && LETTERS.includes(c)) { slots[st.at] = c; return { ...st, slots, at: Math.min(2, st.at + 1) }; }
  return st;
}
