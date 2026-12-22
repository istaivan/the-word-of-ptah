// voice.js: the spoken line, if a voice pack is there. It never changes the words on the glass.
//
//   const voice = mountVoice({ base: new URL('./voice/', import.meta.url).href, map: VOICE_MAP, store });
//   voice.say(line.id);
//
// A line with no clip is silence, not an error: no network, no console noise, no block on the text.
// The SFX slider on the music bar is the voice's volume too; mute silences it. Nothing here adds a control.
let deck = null;
const tried = new Set();

/** The music bar keeps `sound` in the same store; read it at the moment of speaking, not at mount. */
function heard(store) {
  try { return { sfx: 0.7, muted: false, ...(store && store.getJSON && store.getJSON('sound') || {}) }; }
  catch (_) { return { sfx: 0.7, muted: false }; }
}

export function mountVoice({ base = '', map = {}, store = null, audio = null, duck = null } = {}) {
  if (typeof window === 'undefined') return { say() {}, stop() {}, ready: false };
  if (audio === null) audio = new Audio();
  audio.preload = 'auto';
  let batch = null;
  let playing = false;
  const queue = [];

  function level() {
    const h = heard(store);
    audio.muted = !!h.muted;
    audio.volume = 1;                               // the voice sits in front of the music; the bar ducks
  }
  function setDuck(on) { if (duck) duck(on ? 0.18 : 1); }
  function pump() {
    if (playing) return;
    const src = queue.shift();
    if (!src) { setDuck(false); return; }
    level();
    if (audio.muted) { pump(); return; }
    playing = true;
    setDuck(true);
    audio.src = src;
    const p = audio.play();
    if (p && p.catch) p.catch(() => { tried.add(src); playing = false; pump(); });
  }
  audio.addEventListener('ended', () => { playing = false; pump(); });

  function say(id) {
    if (!id || !map || !Object.prototype.hasOwnProperty.call(map, id)) return false;
    const src = base + map[id];
    // Every say() in one draw is one sequence. The next draw replaces it, so two voices do not talk at once.
    if (!batch) {
      batch = [];
      queueMicrotask(() => {
        const ids = batch;
        batch = null;
        queue.length = 0;
        try { audio.pause(); } catch (_) { /* already quiet */ }
        playing = false;
        queue.push(...ids);
        pump();
      });
    }
    batch.push(src);
    return true;
  }

  function stop() {
    batch = null;
    queue.length = 0;
    playing = false;
    setDuck(false);
    try { audio.pause(); } catch (_) { /* already quiet */ }
  }
  return { say, stop, audio, ready: true };
}

/** A map made from a folder of `<speaker>/<moment>.opus` clips, keyed by the line id that names it. */
export function mapFrom(lists) {
  const map = {};
  for (const [id, file] of Object.entries(lists || {})) map[id] = file;
  return map;
}

export const voiceTried = () => [...tried];
