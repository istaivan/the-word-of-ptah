// journey.js: the kept journey. Pure: no DOM, no Phaser, no storage of its own.
// The game hands over a plain state object and a small "row" for the shelf to draw. What is inside the
// state is the game's business; what this file promises is that it comes back exactly, or not at all.
//
// Rules, each one paid for by an earlier house game:
//   - JSON drops a function, a Map and a Set without a word, so a state that would not survive is refused
//     at the moment it is kept, with the path of the first bad value.
//   - The last good file is copied to .bak before the new one is written. A file that will not open
//     opens its .bak.
//   - There is no separate index to fall out of step: the shelf is whatever files are there.
// The sum at the end of a file finds a cut-short or scrambled file. It is not a lock against editing.

export const SCHEMA = 1;
export const MAX_JOURNEYS = 8;
export const NAME_MAX = 16;
const TAG = 'PTAH1.';                      // a journey carried as text between browsers
const MAX_TEXT = 2 * 1024 * 1024;
const fileOf = (id) => 'journey/' + id;
const bakOf = (id) => 'journey-bak/' + id;

export function sum(text) {                // FNV-1a over UTF-16 code units, 32 bits, as eight hex digits
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h = Math.imul(h ^ (c & 255), 0x01000193);
    h = Math.imul(h ^ (c >>> 8), 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** The path of the first value JSON would lose or change, or null when the state is plain. */
export function firstNotPlain(v, path = 'state', seen = new Set()) {
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return null;
  if (typeof v === 'number') return Number.isFinite(v) && !Object.is(v, -0) ? null : path;
  if (typeof v !== 'object' || seen.has(v)) return path;
  const isArray = Array.isArray(v);
  const proto = Object.getPrototypeOf(v);
  if (!isArray && proto !== Object.prototype && proto !== null) return path;
  seen.add(v);
  // A hole in an array reads back as null, so walk by index and not by key.
  const keys = isArray ? Array.from(v, (_, i) => i) : Object.keys(v);
  for (const k of keys) {
    const bad = firstNotPlain(v[k], isArray ? `${path}[${k}]` : `${path}.${k}`, seen);
    if (bad) return bad;
  }
  seen.delete(v);
  return null;
}

export function cleanName(name) {
  return String(name ?? '').normalize('NFC').replace(/[\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
}
export function idOf(name) {
  const n = cleanName(name).toLocaleLowerCase('en');
  if (!n) return null;
  const safe = n.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  // Two names that differ only in letters the file name cannot hold must not share a file.
  return safe === n ? safe : `${safe || 'j'}_${sum(n)}`;
}

function seal(env) {
  const body = JSON.stringify(env);
  return body + '\n' + sum(body);
}
function unseal(text, accepts) {
  if (typeof text !== 'string' || text.length > MAX_TEXT) return null;
  const cut = text.lastIndexOf('\n');
  if (cut < 0 || sum(text.slice(0, cut)) !== text.slice(cut + 1)) return null;
  let e;
  try { e = JSON.parse(text.slice(0, cut)); } catch (_) { return null; }
  if (!e || typeof e !== 'object' || e.schema !== SCHEMA) return null;
  if (typeof e.name !== 'string' || cleanName(e.name) !== e.name || idOf(e.name) !== e.id) return null;
  if (!e.state || typeof e.state !== 'object') return null;
  try { if (!accepts(e.state)) return null; } catch (_) { return null; }
  return e;
}

const toText = (s) => {
  let bin = '';
  for (const b of new TextEncoder().encode(s)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromText = (s) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

/**
 * store:   what store.js makes.
 * accepts: the game's own test of a state read from disk. Return false to refuse one from another cut.
 * now:     injected so a check can hold the clock still.
 */
export function makeShelf(store, { max = MAX_JOURNEYS, version = '', accepts = () => true, now = () => new Date().toISOString() } = {}) {
  const open = (id) => unseal(store.get(fileOf(id)), accepts) || unseal(store.get(bakOf(id)), accepts);
  const ids = () => [...new Set([...store.keys('journey/'), ...store.keys('journey-bak/')].map((k) => k.slice(k.indexOf('/') + 1)))];

  function put(env) {
    const prev = store.get(fileOf(env.id));
    const text = seal(env);
    if (text.length > MAX_TEXT) return { ok: false, why: 'large' };
    if (unseal(prev, accepts)) store.set(bakOf(env.id), prev);
    const how = store.set(fileOf(env.id), text);
    if (store.get(fileOf(env.id)) !== text) return { ok: false, why: 'failed' };
    return { ok: true, id: env.id, kept: how };       // kept: 'ok', or 'volatile' for this sitting only
  }

  const shelf = {
    max,
    /** Oldest journey first, so a row does not move under the cursor when it is kept again. */
    rows() {
      return ids().map((id) => {
        const e = open(id);
        if (e) return { id, name: e.name, born: e.born, savedAt: e.savedAt, version: e.version, row: e.row, broken: false };
        return { id, name: id, born: '', savedAt: '', version: '', row: null, broken: true };
      }).sort((a, b) => (a.born < b.born ? -1 : a.born > b.born ? 1 : a.id < b.id ? -1 : 1));
    },
    has: (id) => ids().includes(id),
    full: () => ids().length >= max,
    load(id) { const e = open(id); return e ? { ok: true, id, name: e.name, state: e.state, row: e.row, savedAt: e.savedAt } : { ok: false, why: shelf.has(id) ? 'broken' : 'absent' }; },
    /** A first keep. A taken name and a full shelf are refused, never resolved by overwriting. */
    create(name, state, row = null) {
      const clean = cleanName(name), id = idOf(clean);
      if (!id) return { ok: false, why: 'name' };
      if (shelf.has(id)) return { ok: false, why: 'taken', id };
      if (shelf.full()) return { ok: false, why: 'full' };
      const bad = firstNotPlain(state) || firstNotPlain(row, 'row');
      if (bad) return { ok: false, why: 'state', at: bad };
      const t = now();
      return put({ schema: SCHEMA, version, id, name: clean, born: t, savedAt: t, row, state });
    },
    /** Keep again in a journey that already has its place. */
    update(id, state, row = null) {
      const e = open(id);
      if (!e) return { ok: false, why: shelf.has(id) ? 'broken' : 'absent' };
      const bad = firstNotPlain(state) || firstNotPlain(row, 'row');
      if (bad) return { ok: false, why: 'state', at: bad };
      return put({ ...e, version, savedAt: now(), row, state });
    },
    erase(id) { store.del(fileOf(id)); store.del(bakOf(id)); return !shelf.has(id); },
    exportText(id) { const e = open(id); return e ? TAG + toText(seal(e)) : null; },
    importText(text, { replace = false } = {}) {
      const t = String(text ?? '').replace(/\s+/g, '');
      if (!t.startsWith(TAG) || t.length > MAX_TEXT) return { ok: false, why: 'text' };
      let e = null;
      try { e = unseal(fromText(t.slice(TAG.length)), accepts); } catch (_) { /* not ours */ }
      if (!e) return { ok: false, why: 'text' };
      if (shelf.has(e.id)) { if (!replace) return { ok: false, why: 'taken', id: e.id }; } else if (shelf.full()) return { ok: false, why: 'full' };
      return put(e);
    },
  };
  return shelf;
}
