// placeview.js: the module the game imports. The scene itself is in placeview.classic.js (a plain script, so that a
// file:// page can load it too). Assets and Phaser are found beside this file.
import './places.classic.js';
import './placeview.classic.js';
const BASE = new URL('.', import.meta.url).href;
/** mountPlace(el) -> { ready, set(place, world, core, first?), readAt(trait), snapshot(), canvas(), dispose() } */
export const mountPlace = (el, opts = {}) => globalThis.PTAH_PLACEVIEW.mountPlace(el, { base: BASE, ...opts });
