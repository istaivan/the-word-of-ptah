// places.js: the module the game imports. The rules themselves are in places.classic.js, which is the same code as a
// plain script so that a file:// page can load it too.
import './places.classic.js';
const P = globalThis.PTAH_PLACES;
export const { TRAITS, SITES, PLACES, CONFERENCE_PLACE, VISITS, RULE, TRAIT_THINGS, INSTRUMENT, LAYOUT, hashSeed, placeFor, stateOf, goneOver, thingsFor } = P;
