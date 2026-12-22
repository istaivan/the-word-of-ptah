// places.classic.js: where a visit happens, and what on the ground shows each trait. Pure: whole numbers, no page, no clock.
// A classic script and a Node module at once: it sets globalThis.PTAH_PLACES, so it also runs from a file:// page.
// (places.js re-exports the same names for code that imports.)
(function (root) {
  'use strict';

  const TRAITS = ['stone', 'water', 'grain', 'song', 'salt', 'shade', 'flight', 'stillness'];   // the sim's order
  const SITES = ['tidal-landing', 'wind-court'];
  const CONFERENCE_PLACE = 'station-hearing-room';
  const PLACES = [...SITES, CONFERENCE_PLACE];
  const VISITS = 12;

  // Every number a player could be asked to learn is here.
  const RULE = {
    silent: 10,      // a count under this is state 0: the thing is failing. (The sim silences a trait left under 10.)
                     // A count of exactly 0 is more than failing: the thing has fallen, and is flagged silent.
    some: 90,        // under this, state 1
    much: 170,       // under this, state 2; at or over it, state 3
    near: 16,        // only when no first plate is given: a thing has gone over within this of the Core's count
  };

  // FNV-1a over the text of the seed. Unsigned 32-bit. It is its own small hash: it never touches the sim's stream,
  // so choosing a site cannot change a journey.
  function hashSeed(seed) {
    let h = 0x811c9dc5;
    const s = String(seed);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i) & 0xff; h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }

  /** The site of a visit. Fixed by the seed. Any journey of twelve sees both sites. */
  function placeFor(visitNo, seed) {
    const h = hashSeed(seed), mask = (1 << VISITS) - 1;
    let bits = h & mask;                                   // one bit a visit
    if (bits === 0 || bits === mask) bits ^= 2;            // all twelve alike: the second visit goes to the other site
    const v = (((Math.trunc(visitNo) - 1) % VISITS) + VISITS) % VISITS;
    return SITES[(bits >>> v) & 1];
  }

  // kit: a sprite from Astra's kit (assets/sprites/<id>.png). drawn: plain shapes drawn by placeview.js, because
  // the kit has nothing that looks like it. Nothing in the kit is asked to mean what it does not look like.
  const kit = (id) => ({ id, from: 'kit' });
  const drawn = (id) => ({ id, from: 'drawn' });
  const TRAIT_THINGS = {
    stone:     { 'tidal-landing': kit('landing-steps'),  'wind-court': kit('strata-windbreak'), core: drawn('cast-paving') },
    water:     { 'tidal-landing': kit('tide-staff'),     'wind-court': drawn('rain-jar'),       core: drawn('metered-standpipe') },
    grain:     { 'tidal-landing': drawn('drying-rack'),  'wind-court': drawn('drying-rack'),    core: drawn('ration-bin') },
    song:      { 'tidal-landing': kit('wind-resonator'), 'wind-court': kit('wind-resonator'),   core: drawn('tone-post') },
    salt:      { 'tidal-landing': kit('salt-fans'),      'wind-court': drawn('salt-cones'),     core: drawn('brine-tank') },
    shade:     { 'tidal-landing': kit('cliff-shelter'),  'wind-court': kit('woven-canopy'),     core: kit('orbital-glazing') },
    flight:    { 'tidal-landing': drawn('roost-pole'),   'wind-court': drawn('roost-pole'),     core: drawn('beacon-mast') },
    stillness: { 'tidal-landing': drawn('still-pool'),   'wind-court': drawn('still-pool'),     core: drawn('lamp-standard') },
  };
  // Not a trait: the chair they put out for the Speaker at every visit (claude's words). It is always there. The kit's
  // one chair is a station swivel chair, plainly the Core's, so this one is drawn.
  const CHAIR = drawn('put-out-chair');
  // The instrument a plate is read at, on site; and where the plate is stapled, in the room.
  const INSTRUMENT = { 'tidal-landing': 'tide-staff', 'wind-court': 'rain-jar', [CONFERENCE_PLACE]: 'minute-takers-tray' };

  // Where each thing stands on the 1280 x 720 painting: the ground point, and a scale for a kit sprite (its own
  // 480 px) or a drawn thing (drawn about 100 px tall at scale 100). Whole numbers; scale is in hundredths.
  const LAYOUT = {
    'tidal-landing': {
      stone: [660, 470, 36], water: [300, 452, 40], grain: [1000, 505, 150], song: [870, 565, 34],
      salt: [170, 430, 34], shade: [1120, 650, 46], flight: [520, 345, 130], stillness: [740, 665, 170],
      chair: [600, 650, 150],
    },
    'wind-court': {
      stone: [1110, 650, 40], water: [330, 620, 170], grain: [520, 565, 170], song: [705, 580, 34],
      salt: [900, 625, 170], shade: [935, 535, 46], flight: [1165, 470, 160], stillness: [520, 695, 170],
      chair: [770, 705, 150],
    },
    [CONFERENCE_PLACE]: { tray: [352, 436, 26] },
  };

  const stateOf = (count) => (count < RULE.silent ? 0 : count < RULE.some ? 1 : count < RULE.much ? 2 : 3);
  // Gone over (claude's rule, adopted 21:36): the count stands nearer to the Core's than to its own first plate.
  // Both marks are on every trait's bar, so a player can see it coming. A trait that began near the Core has not
  // gone over, because it still stands on its first plate. Without a first plate, nearness to the Core decides.
  const goneOver = (world, core, first) =>
    (Number.isInteger(first) ? Math.abs(world - core) < Math.abs(world - first) : Math.abs(world - core) <= RULE.near);

  /**
   * For each trait at a site: the thing to draw, its state 0 to 3, and whether it has gone over to the Core's thing.
   * `first` (the first plate) is optional. Without it, nearness alone decides. The hearing room has no trait things.
   */
  function thingsFor(place, world, core, first) {
    if (!SITES.includes(place)) return [];
    return TRAITS.map((trait, i) => {
      const row = TRAIT_THINGS[trait], w = world[i] | 0, c = core[i] | 0;
      const over = goneOver(w, c, first ? first[i] : undefined);
      const [x, y, scale] = LAYOUT[place][trait];
      // silent: the count is exactly 0. In the sim a trait that falls silent is 0 for good, and no summary says so.
      return { trait, state: stateOf(w), silent: w === 0, over, thing: over ? row.core : row[place], wild: row[place], core: row.core, x, y, scale };
    });
  }

  const api = { TRAITS, SITES, PLACES, CONFERENCE_PLACE, VISITS, RULE, TRAIT_THINGS, CHAIR, INSTRUMENT, LAYOUT, hashSeed, placeFor, stateOf, goneOver, thingsFor };
  root.PTAH_PLACES = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
