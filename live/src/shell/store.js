// store.js: one key-value store for everything the shell remembers.
// On itch every game shares an origin, so every key carries the game's prefix.
// A write never throws. When the browser refuses storage (private mode, a full quota, a blocked
// frame) the value is held for this sitting and the caller is told 'volatile', so the glass can say so.

export function memoryBackend() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    keys: () => [...m.keys()],
  };
}

function browserBackend() {
  // Reading window.localStorage itself can throw in a sandboxed frame.
  try {
    const ls = globalThis.localStorage;
    if (!ls) return null;
    return {
      getItem: (k) => ls.getItem(k),
      setItem: (k, v) => ls.setItem(k, v),
      removeItem: (k) => ls.removeItem(k),
      keys: () => Array.from({ length: ls.length }, (_, i) => ls.key(i)),
    };
  } catch (_) { return null; }
}

export function makeStore(prefix, backend = browserBackend()) {
  const held = new Map();      // key -> text, or null for a delete the backend refused
  const full = (k) => prefix + k;
  const store = {
    get(k) {
      if (held.has(k)) return held.get(k);
      if (!backend) return null;
      try { return backend.getItem(full(k)); } catch (_) { return null; }
    },
    set(k, text) {
      const v = String(text);
      if (backend) {
        try { backend.setItem(full(k), v); held.delete(k); return 'ok'; } catch (_) { /* hold it */ }
      }
      held.set(k, v);
      return 'volatile';
    },
    del(k) {
      held.delete(k);
      if (!backend) return 'ok';
      try { backend.removeItem(full(k)); return 'ok'; } catch (_) { held.set(k, null); return 'volatile'; }
    },
    keys(start = '') {
      const out = new Set();
      if (backend) {
        try { for (const k of backend.keys()) if (k && k.startsWith(prefix)) out.add(k.slice(prefix.length)); } catch (_) { /* held only */ }
      }
      for (const [k, v] of held) { if (v === null) out.delete(k); else out.add(k); }
      return [...out].filter((k) => k.startsWith(start)).sort();
    },
    getJSON(k, fallback = null) {
      try { const v = JSON.parse(store.get(k)); return v === null ? fallback : v; } catch (_) { return fallback; }
    },
    setJSON(k, v) { return store.set(k, JSON.stringify(v)); },
  };
  return store;
}
