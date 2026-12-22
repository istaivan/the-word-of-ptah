// views.js: the pictures, and the only file that names them. land.mjs --with sets what is here; the game plays without any.
//
// orbit:  the world from far off, drawn from the summary: what the Speaker was told.
//         (el) -> { set(world, core, { life }), pulse(word), resize(), dispose(), look }; look turns and zooms it, for gaze.js
// ground: the place the Speaker stands in, drawn from the true counts: what is there.
//         { mountPlace, placeFor(visitNo, seed), CONFERENCE_PLACE }, and
//         mountPlace(el) -> { set(place, world, core, first), readAt(trait), dispose() }; first is the first plate
// plate:  the survey plate, put up over the orbit when one line of it is read.
//         { mountPlateStrip(el) -> { set({ counts, summary, revealedTrait, visit, seed }), resize(), dispose() }, encodePlate, decodePlate }
//         The plate is a FITS file. One is written when a plate is read, and the strip is drawn from what is read back out of it.
// faces:  a folder of small heads for the voices, and one portrait.
//
// cabinet: two hundred old pieces as MIDI, for the music bar's second shelf.
//         { tracks, contexts }
//
// forth:  the survey's own instrument: likeness.fth, run by a Forth machine in Wasm. The likeness on the glass comes out of it.
//         { likeness(a, b), source }
// lines:  the line count, which tools/linecount.py writes for every version. The last opening page.
//
// When the books are wrong, orbit and ground disagree, and a player who looks around can see it.
const HERE = { orbit: true, ground: true, plate: true, faces: true, cabinet: true, forth: true, lines: true };
export const VIEWS = {
  orbit: HERE.orbit && (() => import('./world/world.js').then((m) => m.mountWorld)),
  ground: HERE.ground && (() => Promise.all([import('./places/placeview.js'), import('./places/places.js')]).then(([v, p]) => ({ ...p, ...v }))),
  plate: HERE.plate && (() => Promise.all([import('./world/plate_strip.js'), import('./plate/plate.js')]).then(([strip, file]) => ({ ...strip, ...file }))),
  faces: HERE.faces && new URL('./faces/', import.meta.url).href,
  cabinet: HERE.cabinet && (() => import('./cabinet.js').then((m) => m.CABINET)),
  forth: HERE.forth && (async () => {
    const at = (f) => new URL(`./forth/${f}`, import.meta.url).href, [{ loadTape }, source] = await Promise.all([import('./forth/tape.js'), fetch(at('likeness.fth')).then((r) => { if (!r.ok) throw new Error(`likeness.fth ${r.status}`); return r.text(); })]);
    return loadTape({ wasm: at('forth.wasm'), source });
  }),
  lines: HERE.lines && (() => import('./linecount.js').then((m) => m.TALLY)),
};
