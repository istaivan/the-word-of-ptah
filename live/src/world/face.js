/**
 * face.js — THE WORD OF PTAH (v0.51 — staged by gemini)
 *
 * Pure, deterministic planet-face catalogue from a civilization seed.
 * Same eight trait counts still drive play; the face deepens what the
 * Speaker sees (body palette, sky, 0-3 orbiting moons, one-sentence
 * opening oddity, and an invented place-name for the Hall / Journey shelf).
 *
 * Authored fresh in this tree during the Honest AI Jam window.
 * Zero external dependencies; safe to import from sim, visit, shell, or world.
 *
 * Exports:
 *   BODY_KINDS
 *   hashSeed(seed)
 *   faceFor(seed) -> {
 *     seed, seedHash, name,
 *     body, bodyLabel,
 *     sky, globe, moons, oddity
 *   }
 */

export const BODY_KINDS = Object.freeze([
  'rock',
  'water-world',
  'ice',
  'garden',
  'dust',
]);

/** FNV-1a 32-bit hash matching live/src/sim.js hashSeed. */
export function hashSeed(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    return (seed >>> 0) || 0x9e3779b9;
  }
  let h = 2166136261;
  const s = String(seed ?? '');
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  }
  return (h >>> 0) || 0x9e3779b9;
}

/** Independent deterministic xorshift32 PRNG. */
function makeRng(uint32Seed) {
  let x = (uint32Seed >>> 0) || 0x9e3779b9;
  const next = () => {
    x ^= (x << 13) >>> 0;
    x ^= x >>> 17;
    x ^= (x << 5) >>> 0;
    return (x >>> 0);
  };
  return {
    u32: next,
    float: () => next() / 4294967296,
    int: (n) => next() % n,
    pick: (arr) => arr[next() % arr.length],
  };
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function shiftRgb(rgb, dr, dg, db) {
  return [
    clamp01(rgb[0] + dr),
    clamp01(rgb[1] + dg),
    clamp01(rgb[2] + db),
  ];
}

function rgbToHex(rgb) {
  const r = Math.round(clamp01(rgb[0]) * 255);
  const g = Math.round(clamp01(rgb[1]) * 255);
  const b = Math.round(clamp01(rgb[2]) * 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

function rgbToInt(rgb) {
  const r = Math.round(clamp01(rgb[0]) * 255);
  const g = Math.round(clamp01(rgb[1]) * 255);
  const b = Math.round(clamp01(rgb[2]) * 255);
  return (r << 16) | (g << 8) | b;
}

// ============================================================================
// Invented place-name syllables (freshly authored for v0.51; 24 * 24 = 576+ stems)
// ============================================================================
const NAME_LEAD = Object.freeze([
  'Al', 'Bel', 'Cal', 'Dor', 'El', 'Fen',
  'Gal', 'Hal', 'Ir', 'Jor', 'Kel', 'Lor',
  'Mar', 'Nel', 'Or', 'Pel', 'Quen', 'Ral',
  'Sol', 'Tal', 'Ul', 'Vel', 'Wen', 'Yor',
]);

const NAME_MID = Object.freeze([
  'a', 'e', 'i', 'o', 'u', 'ae', 'ia', 'or',
  'en', 'al', 'is', 'un', 'ar', 'em', 'ol', 'in',
]);

const NAME_TAIL = Object.freeze([
  'ra', 'ven', 'lin', 'dor', 'tis', 'mon',
  'sae', 'kel', 'nor', 'veth', 'ris', 'pol',
  'mar', 'len', 'cor', 'thas', 'wyn', 'bel',
  'tor', 'san', 'vel', 'mir', 'dros', 'fenn',
]);

const NAME_EPITHET = Object.freeze([
  'Reach', 'Drift', 'Shallow', 'Fold', 'Hollow', 'Step',
  'Loom', 'Brink', 'Bight', 'Vale', 'Spire', 'Rest',
]);

function buildName(rng) {
  const lead = rng.pick(NAME_LEAD);
  const tail = rng.pick(NAME_TAIL);
  const style = rng.int(10);
  if (style < 5) {
    // Clean two-part lyrical name, e.g. "Pelris", "Veldor", "Talven"
    return lead + tail;
  }
  if (style < 8) {
    // Three-syllable flowing name, e.g. "Soliamon", "Oranor"
    const mid = rng.pick(NAME_MID);
    return lead + mid + tail;
  }
  // Hyphenated or two-word survey name, e.g. "Kel-Reach", "Marven Fold"
  const ep = rng.pick(NAME_EPITHET);
  return style === 8 ? `${lead}${tail} ${ep}` : `${lead}-${ep}`;
}

// ============================================================================
// Tame body catalogue (5 kinds: rock, water-world, ice, garden, dust)
// Each defines observatory sky, globe palette accents, and gentle atmospheric feel.
// Never overrides trait legibility or likeness brass-grid progression.
// ============================================================================
const BODY_PROFILES = Object.freeze({
  rock: {
    label: 'Basalt & Ridge',
    skyTop: [0.035, 0.048, 0.088],
    skyBottom: [0.085, 0.105, 0.165],
    starTint: [0.64, 0.74, 0.90],
    reticleTint: [0.22, 0.30, 0.44],
    keyTint: [1.0, 0.94, 0.84],
    rimTint: [0.46, 0.68, 0.96],
    airTint: [0.36, 0.56, 0.88],
    landLow: [0.32, 0.27, 0.25],
    landHigh: [0.76, 0.46, 0.31],
    shore: [0.54, 0.42, 0.33],
    basin: [0.13, 0.16, 0.23],
    water: [0.12, 0.48, 0.72],
    grain: [0.52, 0.66, 0.26],
    cloudTint: [0.95, 0.94, 0.92],
    cloudOpacityBias: 0.0,
    iceCaps: 0.12,
    ringChance: 0.18,
  },
  'water-world': {
    label: 'Open-Sea World',
    skyTop: [0.025, 0.062, 0.105],
    skyBottom: [0.055, 0.135, 0.205],
    starTint: [0.62, 0.86, 0.96],
    reticleTint: [0.18, 0.38, 0.52],
    keyTint: [0.96, 0.97, 1.0],
    rimTint: [0.34, 0.82, 0.96],
    airTint: [0.24, 0.70, 0.96],
    landLow: [0.22, 0.34, 0.36],
    landHigh: [0.48, 0.56, 0.44],
    shore: [0.64, 0.74, 0.76],
    basin: [0.06, 0.20, 0.34],
    water: [0.08, 0.60, 0.84],
    grain: [0.36, 0.74, 0.48],
    cloudTint: [0.94, 0.98, 1.0],
    cloudOpacityBias: 0.14,
    iceCaps: 0.18,
    ringChance: 0.12,
  },
  ice: {
    label: 'Frost-Rim World',
    skyTop: [0.032, 0.052, 0.112],
    skyBottom: [0.082, 0.122, 0.220],
    starTint: [0.78, 0.88, 1.0],
    reticleTint: [0.26, 0.38, 0.58],
    keyTint: [0.92, 0.96, 1.0],
    rimTint: [0.60, 0.84, 1.0],
    airTint: [0.56, 0.78, 0.98],
    landLow: [0.46, 0.54, 0.66],
    landHigh: [0.80, 0.87, 0.95],
    shore: [0.74, 0.86, 0.94],
    basin: [0.14, 0.24, 0.38],
    water: [0.24, 0.62, 0.86],
    grain: [0.42, 0.72, 0.64],
    cloudTint: [0.92, 0.97, 1.0],
    cloudOpacityBias: 0.06,
    iceCaps: 0.68,
    ringChance: 0.34,
  },
  garden: {
    label: 'Terraced Garden',
    skyTop: [0.028, 0.064, 0.082],
    skyBottom: [0.072, 0.132, 0.142],
    starTint: [0.72, 0.90, 0.82],
    reticleTint: [0.20, 0.38, 0.38],
    keyTint: [1.0, 0.96, 0.86],
    rimTint: [0.46, 0.84, 0.72],
    airTint: [0.34, 0.72, 0.66],
    landLow: [0.24, 0.38, 0.25],
    landHigh: [0.56, 0.64, 0.32],
    shore: [0.58, 0.62, 0.44],
    basin: [0.09, 0.20, 0.26],
    water: [0.14, 0.56, 0.72],
    grain: [0.56, 0.80, 0.32],
    cloudTint: [0.98, 0.98, 0.94],
    cloudOpacityBias: 0.08,
    iceCaps: 0.10,
    ringChance: 0.15,
  },
  dust: {
    label: 'Amber Dust World',
    skyTop: [0.072, 0.046, 0.062],
    skyBottom: [0.155, 0.102, 0.108],
    starTint: [0.95, 0.84, 0.72],
    reticleTint: [0.42, 0.30, 0.28],
    keyTint: [1.0, 0.88, 0.72],
    rimTint: [0.88, 0.62, 0.46],
    airTint: [0.84, 0.56, 0.38],
    landLow: [0.46, 0.29, 0.21],
    landHigh: [0.84, 0.58, 0.34],
    shore: [0.78, 0.64, 0.46],
    basin: [0.24, 0.16, 0.16],
    water: [0.26, 0.50, 0.58],
    grain: [0.68, 0.68, 0.30],
    cloudTint: [0.98, 0.88, 0.76],
    cloudOpacityBias: -0.04,
    iceCaps: 0.05,
    ringChance: 0.28,
  },
});

// ============================================================================
// Moon descriptors (0-3 small companions, orbit décor only)
// ============================================================================
const MOON_PALETTES = Object.freeze([
  { color: [0.76, 0.74, 0.70], crater: [0.52, 0.50, 0.47] }, // chalk stone
  { color: [0.70, 0.79, 0.88], crater: [0.45, 0.56, 0.68] }, // rime ice
  { color: [0.82, 0.66, 0.52], crater: [0.58, 0.42, 0.32] }, // ochre silt
  { color: [0.64, 0.72, 0.68], crater: [0.40, 0.48, 0.44] }, // sea-glass slate
  { color: [0.84, 0.78, 0.62], crater: [0.60, 0.54, 0.40] }, // pale brass-sand
]);

const MOON_NAMES = Object.freeze([
  'Pebble', 'Lintel', 'Cinder', 'Rime', 'Mote', 'Spindle',
  'Shale', 'Fallow', 'Wick', 'Silt', 'Chime', 'Tallow',
]);

function buildMoons(rng, bodyKind) {
  // Pleasant distribution across 0, 1, 2, 3 moons
  const roll = rng.int(12);
  let count = roll < 2 ? 0 : roll < 6 ? 1 : roll < 10 ? 2 : 3;
  // Ice and dust worlds slightly favor an extra companion; water-worlds stay calm
  if (bodyKind === 'water-world' && count === 3 && rng.int(2) === 0) count = 2;

  const moons = [];
  const usedNames = new Set();
  for (let i = 0; i < count; i++) {
    let mName = rng.pick(MOON_NAMES);
    while (usedNames.has(mName)) mName = rng.pick(MOON_NAMES);
    usedNames.add(mName);
    const pal = rng.pick(MOON_PALETTES);
    const tintShift = (rng.float() - 0.5) * 0.08;
    const color = shiftRgb(pal.color, tintShift, tintShift * 0.7, -tintShift * 0.5);
    const crater = shiftRgb(pal.crater, tintShift, tintShift * 0.7, -tintShift * 0.5);
    moons.push({
      name: mName,
      radius: 0.11 + rng.float() * 0.11 - i * 0.015,
      orbitRadius: 2.52 + i * 0.46 + rng.float() * 0.18,
      inclination: (rng.float() - 0.5) * 0.75,
      ascNode: rng.float() * Math.PI * 2,
      phase: (i * 2.1) + rng.float() * 1.4,
      speed: (0.16 + rng.float() * 0.18) * (i % 2 === 0 ? 1 : -0.85),
      color,
      colorHex: rgbToHex(color),
      colorInt: rgbToInt(color),
      crater,
      hasRing: i === 0 && rng.float() < 0.14,
    });
  }
  return moons;
}

// ============================================================================
// Opening-brief oddities (one friendly sentence; optional soft trouble hint)
// Trait indices match sim.js TRAITS:
//   0:stone, 1:water, 2:grain, 3:song, 4:salt, 5:shade, 6:flight, 7:stillness
// ============================================================================
const ODDITIES = Object.freeze([
  { id: 'hushed-tide',     text: 'Its northern tides pause for a quiet quarter-hour at dusk, as if listening for a bell.', softBias: { trait: 1 } },
  { id: 'amber-sill',      text: 'Warm ochre dust drifts down from the high ridges each autumn and settles cleanly on every sill.', softBias: { trait: 0 } },
  { id: 'salt-chime',      text: 'Shallow shoreline pans grow thin salt needles that hum softly whenever the offshore breeze turns.', softBias: { trait: 4 } },
  { id: 'lantern-flocks',  text: 'Migrating flocks trace slow figure-eights above the tidal stairs before choosing where to roost.', softBias: { trait: 6 } },
  { id: 'double-dusk',     text: 'Long twilight arcs linger across the western valleys, giving every harvest a second, cooler light.', softBias: { trait: 5 } },
  { id: 'echo-terraces',   text: 'Stepped limestone basins carry a spoken greeting three ridges farther than anyone expects.', softBias: { trait: 3 } },
  { id: 'glass-calm',      text: 'Before a storm, the inland flats turn so still that birds fly above their own reflection.', softBias: { trait: 7 } },
  { id: 'sweet-barley',    text: 'The terraced grain ripens in two colours—pale gold on the sunward slope, silver-green in the lee.', softBias: { trait: 2 } },
  { id: 'ring-shadow',     text: 'At midday a faint band of sky-dust lays a cool ribbon across the southern pastures.', softBias: { trait: 5 } },
  { id: 'singing-wells',   text: 'Deep cisterns answer the rising tide with a low chord that the locals use to tell the hour.', softBias: { trait: 3 } },
  { id: 'frost-fern',      text: 'Morning rime curls into fern-shaped plates along the harbour steps and melts without a puddle.', softBias: { trait: 4 } },
  { id: 'kite-bridges',    text: 'Woven wind-banners span the narrow gorges so walkers can hear how brisk the ridge wind runs.', softBias: { trait: 6 } },
  { id: 'warm-springs',    text: 'Clear mineral pools steam gently in the cool air, keeping the market terraces green past winter.', softBias: { trait: 1 } },
  { id: 'chalk-cairns',    text: 'Every crossroads carries a neat stack of white river stones left by travellers passing in peace.', softBias: { trait: 0 } },
  { id: 'quiet-bell',      text: 'A broad bronze bell hangs over the landing pier, rung only when a guest arrives unhurried.', softBias: { trait: 7 } },
  { id: 'reed-looms',      text: 'Tall shoreline reeds bend together in slow waves that look like woven cloth from orbit.', softBias: { trait: 2 } },
  { id: 'silver-mist',     text: 'A thin sea-mist rises at dawn and clears by noon, leaving every roof washed and bright.', softBias: { trait: 1 } },
  { id: 'star-mirrors',    text: 'Shallow brine pools on the plateau mirror the constellations so clearly that sailors chart by them.', softBias: { trait: 4 } },
]);

/**
 * Derive the complete, deterministic planet face for `seed`.
 */
export function faceFor(seed) {
  const seedHash = hashSeed(seed);
  // Mix with a fixed salt so face draws never correlate with sim.js trouble draws
  const rng = makeRng((seedHash ^ 0x6d2b79f5) >>> 0);

  const body = rng.pick(BODY_KINDS);
  const prof = BODY_PROFILES[body];
  const name = buildName(rng);

  // Subtle per-seed hue drift (+/- 0.045) so even two worlds of the same body feel distinct
  const dr = (rng.float() - 0.5) * 0.08;
  const dg = (rng.float() - 0.5) * 0.07;
  const db = (rng.float() - 0.5) * 0.08;

  const skyTop = shiftRgb(prof.skyTop, dr * 0.35, dg * 0.35, db * 0.35);
  const skyBottom = shiftRgb(prof.skyBottom, dr * 0.45, dg * 0.45, db * 0.45);
  const starTint = shiftRgb(prof.starTint, dr * 0.4, dg * 0.4, db * 0.4);
  const reticleTint = shiftRgb(prof.reticleTint, dr * 0.3, dg * 0.3, db * 0.3);
  const airTint = shiftRgb(prof.airTint, dr * 0.5, dg * 0.5, db * 0.5);

  const hasRing = rng.float() < prof.ringChance;
  const ring = hasRing
    ? {
        inner: 2.18 + rng.float() * 0.14,
        outer: 2.52 + rng.float() * 0.24,
        color: shiftRgb(prof.shore, 0.08, 0.06, 0.04),
        colorInt: rgbToInt(shiftRgb(prof.shore, 0.08, 0.06, 0.04)),
        colorHex: rgbToHex(shiftRgb(prof.shore, 0.08, 0.06, 0.04)),
        tiltX: 1.18 + (rng.float() - 0.5) * 0.35,
        tiltZ: (rng.float() - 0.5) * 0.38,
        opacity: 0.22 + rng.float() * 0.16,
      }
    : null;

  const moons = buildMoons(rng, body);
  const oddity = rng.pick(ODDITIES);

  return {
    seed: String(seed ?? ''),
    seedHash,
    name,
    body,
    bodyLabel: prof.label,
    sky: {
      top: rgbToHex(skyTop),
      bottom: rgbToHex(skyBottom),
      topInt: rgbToInt(skyTop),
      bottomInt: rgbToInt(skyBottom),
      starTint: rgbToInt(starTint),
      starHex: rgbToHex(starTint),
      reticleTint: rgbToInt(reticleTint),
      keyTint: rgbToInt(prof.keyTint),
      rimTint: rgbToInt(prof.rimTint),
      airTint,
    },
    globe: {
      landLow: shiftRgb(prof.landLow, dr, dg, db),
      landHigh: shiftRgb(prof.landHigh, dr, dg, db),
      shore: shiftRgb(prof.shore, dr * 0.6, dg * 0.6, db * 0.6),
      basin: shiftRgb(prof.basin, dr * 0.5, dg * 0.5, db * 0.5),
      water: shiftRgb(prof.water, dr * 0.5, dg * 0.5, db * 0.5),
      grain: shiftRgb(prof.grain, dr * 0.5, dg * 0.5, db * 0.5),
      cloudTint: prof.cloudTint.slice(),
      cloudTintInt: rgbToInt(prof.cloudTint),
      cloudOpacityBias: prof.cloudOpacityBias,
      iceCaps: prof.iceCaps,
      ring,
    },
    moons,
    oddity: {
      id: oddity.id,
      text: oddity.text,
      softBias: oddity.softBias ? { ...oddity.softBias } : null,
    },
  };
}
