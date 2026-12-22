// flow.js: the order of the opening pages, as a pure step. Page 0 is the title.
// Left alone, the pages turn by themselves and come back to the title. Any page can start a visit.
// v0.51 (opencode): adds 'cabinet' door on key 'c'/'C' beside 'start' (Field), 'journeys', 'hall'.
// v0.52 (Douglas): same attract situation as Riders of the Nine Planes — X walks the dot deck
// forward and wraps to the title; Z walks it backward (also wraps). Arrows / PageUp / PageDown keep working.

export function flowStart() { return { page: 0, held: 0, out: null }; }

/**
 * pages: [{ id, ms }]. ms is how long a page stays up when nobody touches anything.
 * event: { type: 'tick', ms } | { type: 'key', key } | { type: 'page', page }
 * out is set once, when the flow hands over: 'start', 'cabinet', 'journeys' or 'hall'.
 */
export function flowStep(st, pages, event) {
  if (st.out || !pages.length) return st;
  const go = (page) => ({ ...st, page: (page + pages.length) % pages.length, held: 0 });
  if (event.type === 'tick') {
    const held = st.held + Math.max(0, event.ms);
    return pages.length > 1 && held >= (pages[st.page].ms || 9000) ? go(st.page + 1) : { ...st, held };
  }
  if (event.type === 'page') return go(event.page);
  switch (event.key) {
    case 'x': case 'X':
    case 'ArrowRight': case 'PageDown': return go(st.page + 1);
    case 'z': case 'Z':
    case 'ArrowLeft': case 'PageUp': return go(st.page - 1);
    case 'Escape': case 'Home': return go(0);
    case 'Enter': case ' ': return { ...st, out: 'start' };
    case 'c': case 'C': return { ...st, out: 'cabinet' };
    case 'j': case 'J': return { ...st, out: 'journeys' };
    case 'h': case 'H': return { ...st, out: 'hall' };
    default: return st;
  }
}
