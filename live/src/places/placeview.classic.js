// placeview.classic.js: a place drawn at the height of a person. A Phaser scene on a 2D canvas: the painting, the eight
// things that show the eight traits, and a small motion on the one thing a plate read looks at. No text on it.
// A classic script: it sets globalThis.PTAH_PLACEVIEW.mountPlace, and needs places.js loaded before it.
// Images are loaded as plain <img> elements and Phaser is asked for its canvas renderer, so the same file runs from
// http, from a file:// page and inside Electron. If Phaser or a painting cannot be had, mountPlace still returns and
// `ready` settles to { ok: false, why }: the visit goes on without a place.
(function (root) {
  'use strict';
  const P = root.PTAH_PLACES;
  const W = 1280, H = 720;
  const here = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) ? new URL('.', document.currentScript.src).href : '';

  // The Outer hand: clay, reed, salt, tide. The Core hand: brass on midnight, square and ruled.
  const BASE = { clay: 0xb8683f, clayDark: 0x7d4630, reed: 0xc9b06a, reedDark: 0x8c7a45, salt: 0xf2ead8, tide: 0x4fa3a5, tideDark: 0x2f6f78, ink: 0x2b3548, wing: 0x39465e,
    brass: 0xc9a24a, brassLit: 0xf0cf7a, night: 0x1d2a44, nightLit: 0x2e4068, glass: 0x9fd3d6 };
  // The light of each painting. Everything standing in a place is multiplied by it, so a thing takes the hour it is in.
  const LIGHT = { 'tidal-landing': 0xa9b2de, 'wind-court': 0xffdcb4 };
  const mul = (c, l) => (((c >> 16 & 255) * (l >> 16 & 255) / 255 | 0) << 16) | (((c >> 8 & 255) * (l >> 8 & 255) / 255 | 0) << 8) | ((c & 255) * (l & 255) / 255 | 0);
  const palette = (l) => Object.fromEntries(Object.keys(BASE).map((k) => [k, l ? mul(BASE[k], l) : BASE[k]]));
  const PALETTES = Object.fromEntries(Object.keys(LIGHT).map((p) => [p, palette(LIGHT[p])]));
  let C = BASE;                              // the palette in hand; draw() sets it to the place's
  const SIZE = [62, 78, 90, 100];            // a thing's size by state, in hundredths
  const SHRINK = 1.06;                       // v2 drew them at 0.8; Douglas played it and wanted better, so: a little larger
  const QUIET = 0.86;                        // a thing still in the state the first plate found it in is drawn a little back
  const PEBBLE_MAX = 9;                      // stones by the chair: one for each world left well on a tour, and no more than this

  // Each drawn thing is drawn about its ground point (0, 0), roughly 100 px tall, with `n` = state 1..3 of it.
  const DRAW = {
    'rain-jar'(g, n) {
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 46; g.fillStyle(C.clayDark); g.fillEllipse(x, -4, 44, 12); g.fillStyle(C.clay); g.fillEllipse(x, -30, 44, 56); g.fillStyle(C.clayDark); g.fillEllipse(x, -56, 26, 9); g.fillStyle(C.tide); g.fillEllipse(x, -56, 18, 5); }
    },
    'drying-rack'(g, n) {
      g.lineStyle(4, C.reedDark); g.lineBetween(-50, 0, -40, -78); g.lineBetween(50, 0, 40, -78); g.lineBetween(-44, -74, 44, -74);
      for (let i = 0; i < n * 3; i++) { const x = -34 + i * (68 / Math.max(1, n * 3 - 1)); g.fillStyle(i % 2 ? C.reed : C.reedDark); g.fillTriangle(x - 6, -72, x + 6, -72, x + (i % 3) - 1, -30 - (i % 2) * 8); }
    },
    'salt-cones'(g, n) {
      for (let i = 0; i < n + 1; i++) { const x = (i - n / 2) * 38, h = 34 + (i % 2) * 14; g.fillStyle(0xcfc6b2); g.fillTriangle(x - 24, 0, x + 24, 0, x + 3, -h); g.fillStyle(C.salt); g.fillTriangle(x - 24, 0, x + 6, 0, x + 3, -h); }
    },
    'roost-pole'(g, n) {
      g.lineStyle(5, C.reedDark); g.lineBetween(0, 0, 4, -104); g.lineStyle(3, C.reedDark); g.lineBetween(-26, -92, 30, -98); g.lineBetween(-18, -66, 24, -70);
      for (let i = 0; i < n * 2; i++) { const x = -22 + i * 9 + (i % 2) * 4, y = i % 2 ? -98 : -70; g.fillStyle(C.wing); g.fillEllipse(x, y - 5, 8, 11); }
    },
    'still-pool'(g, n) {
      g.fillStyle(C.tideDark); g.fillEllipse(0, 0, 60 + n * 26, 20 + n * 6); g.fillStyle(C.tide); g.fillEllipse(-4, -1, 44 + n * 22, 12 + n * 5);
      g.fillStyle(C.clayDark); g.fillEllipse(-(40 + n * 12), 2, 20, 9); g.fillEllipse(34 + n * 12, -6, 14, 7);
    },
    'put-out-chair'(g) {
      g.lineStyle(4, C.reedDark); g.lineBetween(-16, 0, -14, -30); g.lineBetween(16, 0, 14, -30); g.lineBetween(-15, -30, -17, -66); g.lineBetween(15, -30, 17, -66);
      g.fillStyle(C.reed); g.fillRect(-19, -34, 38, 8); g.fillStyle(C.clay); g.fillRect(-18, -66, 36, 7); g.fillRect(-18, -54, 36, 5);
    },
    // -- the Core's things: brass on midnight, square, ruled, the same on both sides --
    'cast-paving'(g, n) {
      const k = n + 1, s = 22; g.fillStyle(C.night); g.fillRect(-k * s, -k * s / 2, k * s * 2, k * s / 2 + 4);
      g.lineStyle(2, C.brass); for (let i = 0; i <= k * 2; i++) g.lineBetween(-k * s + i * s, -k * s / 2, -k * s + i * s, 4); for (let j = 0; j <= 2; j++) g.lineBetween(-k * s, -k * s / 2 + j * (k * s / 4 + 2), k * s, -k * s / 2 + j * (k * s / 4 + 2));
    },
    'metered-standpipe'(g, n) {
      g.fillStyle(C.night); g.fillRect(-9, -84, 18, 84); g.fillStyle(C.brass); g.fillRect(-14, -6, 28, 6); g.fillRect(-12, -92, 24, 8); g.fillRect(9, -60, 18, 6);
      g.fillStyle(C.brassLit); for (let i = 0; i < n; i++) g.fillRect(-5, -76 + i * 12, 10, 4);
    },
    'ration-bin'(g, n) {
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 44; g.fillStyle(C.night); g.fillRect(x - 19, -64, 38, 64); g.lineStyle(2, C.brass); g.strokeRect(x - 19, -64, 38, 64); g.lineBetween(x - 19, -32, x + 19, -32); g.fillStyle(C.brass); g.fillRect(x - 6, -22, 12, 8); }
    },
    'tone-post'(g, n) {
      g.fillStyle(C.night); g.fillRect(-6, -96, 12, 96); g.fillStyle(C.brass); g.fillRect(-12, -4, 24, 4);
      for (let i = 0; i < n; i++) { g.fillStyle(C.nightLit); g.fillRect(-18, -92 + i * 22, 36, 16); g.lineStyle(2, C.brass); g.strokeRect(-18, -92 + i * 22, 36, 16); g.lineBetween(-10, -84 + i * 22, 10, -84 + i * 22); }
    },
    'brine-tank'(g, n) {
      const w = 40 + n * 16; g.fillStyle(C.night); g.fillRect(-w / 2, -52, w, 52); g.lineStyle(2, C.brass); g.strokeRect(-w / 2, -52, w, 52);
      for (let i = 1; i <= n; i++) g.lineBetween(-w / 2 + i * w / (n + 1), -52, -w / 2 + i * w / (n + 1), 0); g.fillStyle(C.brass); g.fillRect(-8, -60, 16, 8);
    },
    'beacon-mast'(g, n) {
      g.fillStyle(C.night); g.fillRect(-4, -112, 8, 112); g.fillStyle(C.brass); g.fillRect(-14, -4, 28, 4);
      g.lineStyle(2, C.brass); for (let i = 0; i < n; i++) g.lineBetween(-16 - i * 4, -70 - i * 14, 16 + i * 4, -70 - i * 14); g.fillStyle(C.brassLit); g.fillRect(-6, -122, 12, 12);
    },
    'lamp-standard'(g, n) {
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 50; g.fillStyle(C.night); g.fillRect(x - 3, -92, 6, 92); g.fillStyle(C.brass); g.fillRect(x - 10, -4, 20, 4); g.fillRect(x - 12, -100, 24, 6); g.fillStyle(C.brassLit); g.fillRect(x - 9, -94, 18, 10); }
    },
  };

  // -- The third drawing of the same things (22:30, after Douglas played it and said they should be better). --
  // Each thing now has a body, a side the light falls on and a side it does not, a little texture, and a rim.
  // In both paintings the light comes from the right, so the lit side is the right-hand side. These replace the
  // first drawings above, which are kept as they were.
  const tone = (c, f) => { const ch = (s) => Math.max(0, Math.min(255, Math.round((c >> s & 255) * f))); return (ch(16) << 16) | (ch(8) << 8) | ch(0); };
  const lit = (c) => tone(c, 1.3), dim = (c) => tone(c, 0.58);
  const post = (g, x0, y0, x1, y1, w, c) => { g.lineStyle(w, dim(c)); g.lineBetween(x0, y0, x1, y1); g.lineStyle(Math.max(1, w / 2.5), lit(c)); g.lineBetween(x0 + w / 4, y0, x1 + w / 4, y1); };
  const block = (g, x, y, w, h, c, edge) => {             // a Core block: a front, a lit right face, a top edge, a brass line
    g.fillStyle(dim(c)); g.fillRect(x, y, w, h); g.fillStyle(c); g.fillRect(x + 2, y, w - 2, h);
    g.fillStyle(lit(c)); g.fillRect(x + w - Math.max(3, w * 0.22), y, Math.max(3, w * 0.22), h);
    g.fillStyle(tone(c, 1.6), 0.9); g.fillRect(x, y, w, 2);
    if (edge) { g.lineStyle(2, edge, 0.95); g.strokeRect(x, y, w, h); }
  };
  const jar = (g, x, s) => {
    g.fillStyle(dim(C.clay)); g.fillEllipse(x - 2 * s, -30 * s, 46 * s, 58 * s);
    g.fillStyle(C.clay); g.fillEllipse(x + 2 * s, -30 * s, 40 * s, 56 * s);
    g.fillStyle(lit(C.clay)); g.fillEllipse(x + 11 * s, -34 * s, 13 * s, 40 * s);
    g.fillStyle(tone(C.clay, 1.7), 0.7); g.fillEllipse(x + 13 * s, -42 * s, 4 * s, 14 * s);
    g.lineStyle(2, dim(C.clay), 0.6); g.strokeEllipse(x, -22 * s, 43 * s, 9 * s); g.strokeEllipse(x, -38 * s, 41 * s, 8 * s);
    g.lineStyle(2, C.brassLit, 0.85); g.lineBetween(x - 12 * s, -50 * s, x - 6 * s, -12 * s);                    // a mended join, left showing
    g.fillStyle(dim(C.clay)); g.fillEllipse(x, -57 * s, 27 * s, 10 * s); g.fillStyle(C.tideDark); g.fillEllipse(x, -57 * s, 20 * s, 6 * s);
    g.fillStyle(lit(C.tide), 0.9); g.fillEllipse(x + 4 * s, -57 * s, 8 * s, 2 * s);
  };
  Object.assign(DRAW, {
    'rain-jar'(g, n) { if (n >= 3) jar(g, -30, 0.78); if (n >= 2) jar(g, 28, 0.86); jar(g, n >= 2 ? -4 : 0, 1.08); },
    'drying-rack'(g, n) {
      post(g, -52, 0, -42, -84, 6, C.reedDark); post(g, 52, 0, 42, -84, 6, C.reedDark); post(g, -48, -80, 48, -80, 5, C.reedDark);
      const k = n * 2 + 1;
      for (let i = 0; i < k; i++) {
        const x = -36 + i * (72 / (k - 1)), h = 46 + (i % 2) * 8;
        g.fillStyle(dim(C.reed)); g.fillTriangle(x - 9, -78, x + 9, -78, x - 1, -78 + h);
        g.fillStyle(C.reed); g.fillTriangle(x - 4, -78, x + 9, -78, x + 1, -78 + h);
        g.fillStyle(lit(C.reed)); g.fillTriangle(x + 3, -78, x + 9, -78, x + 3, -78 + h * 0.8);
        g.lineStyle(2, C.clay); g.lineBetween(x - 6, -68, x + 7, -68);                                           // the tie
      }
    },
    'salt-cones'(g, n) {
      for (let i = n; i >= 0; i--) {
        const x = (i - n / 2) * 40, h = 40 + (i % 2) * 16, w = 27;
        g.fillStyle(dim(C.salt)); g.fillTriangle(x - w, 0, x + w, 0, x, -h);
        g.fillStyle(C.salt); g.fillTriangle(x - w * 0.3, 0, x + w, 0, x, -h);
        g.fillStyle(lit(C.salt)); g.fillTriangle(x + w * 0.35, 0, x + w, 0, x, -h);
        g.fillStyle(dim(C.salt), 0.8); g.fillEllipse(x, 1, w * 2, 7);
      }
      g.fillStyle(lit(C.salt), 0.9); for (let i = 0; i < 9; i++) g.fillRect(-52 + i * 13, 4 + (i % 3) * 2, 3, 2);   // spilt grains
    },
    'roost-pole'(g, n) {
      post(g, 0, 0, 4, -108, 7, C.reedDark); post(g, -30, -94, 34, -100, 4, C.reedDark); post(g, -22, -66, 28, -71, 4, C.reedDark);
      for (let i = 0; i < n * 2; i++) {
        const x = -24 + i * 10 + (i % 2) * 3, y = i % 2 ? -101 : -72;
        g.fillStyle(dim(C.wing)); g.fillEllipse(x, y - 6, 10, 13); g.fillStyle(C.wing); g.fillEllipse(x + 1, y - 6, 7, 12);
        g.fillStyle(lit(C.wing)); g.fillEllipse(x + 3, y - 8, 3, 6); g.fillStyle(C.salt); g.fillEllipse(x + 1, y - 2, 4, 4);
        g.fillStyle(C.brassLit); g.fillTriangle(x + 4, y - 11, x + 9, y - 10, x + 4, y - 8);
      }
    },
    'still-pool'(g, n) {
      const w = 64 + n * 26, h = 20 + n * 6;
      g.fillStyle(dim(C.clayDark)); g.fillEllipse(0, 2, w + 12, h + 8);                                            // the stone lip
      g.fillStyle(lit(C.clayDark)); g.fillEllipse(3, 0, w + 8, h + 4);
      g.fillStyle(C.tideDark); g.fillEllipse(0, 0, w, h); g.fillStyle(C.tide); g.fillEllipse(4, -1, w * 0.8, h * 0.66);
      g.fillStyle(lit(C.tide), 0.85); g.fillEllipse(w * 0.16, -h * 0.12, w * 0.3, 3); g.fillEllipse(-w * 0.1, h * 0.12, w * 0.2, 2);
      for (const [sx, sy, sw] of [[-(w / 2 + 16), 4, 26], [w / 2 + 14, -4, 20]]) {                                 // stones to sit on
        g.fillStyle(dim(C.clayDark)); g.fillEllipse(sx, sy, sw, sw * 0.5); g.fillStyle(C.clayDark); g.fillEllipse(sx + 2, sy - 2, sw * 0.86, sw * 0.4);
        g.fillStyle(lit(C.clayDark)); g.fillEllipse(sx + 5, sy - 3, sw * 0.4, sw * 0.16);
      }
    },
    'put-out-chair'(g) {
      post(g, -17, 0, -15, -32, 5, C.reedDark); post(g, 17, 0, 15, -32, 5, C.reedDark); post(g, -15, -32, -18, -72, 5, C.reedDark); post(g, 15, -32, 18, -72, 5, C.reedDark);
      post(g, -11, -6, -9, -32, 3, C.reedDark); post(g, 11, -6, 9, -32, 3, C.reedDark);
      g.fillStyle(dim(C.reed)); g.fillRect(-21, -37, 42, 10); g.fillStyle(C.reed); g.fillRect(-19, -37, 40, 8); g.fillStyle(lit(C.reed)); g.fillRect(8, -37, 13, 8);
      g.lineStyle(1, dim(C.reed), 0.8); for (let i = -15; i <= 17; i += 5) g.lineBetween(i, -37, i, -29);          // the weave
      for (const y of [-72, -59, -47]) { g.fillStyle(dim(C.clay)); g.fillRect(-19, y, 38, 7); g.fillStyle(C.clay); g.fillRect(-17, y, 36, 6); g.fillStyle(lit(C.clay)); g.fillRect(8, y, 11, 6); }
    },
    // -- the Core's things: blocks with a front and a lit face, brass edges, the same on both sides --
    'cast-paving'(g, n) {
      const k = n + 1, s = 24, x0 = -k * s, y0 = -k * s / 2;
      for (let j = 0; j < 2; j++) for (let i = 0; i < k * 2; i++) block(g, x0 + i * s, y0 + j * (k * s / 4 + 2), s - 2, k * s / 4, C.night, C.brass);
    },
    'metered-standpipe'(g, n) {
      block(g, -16, -8, 32, 8, C.brass); block(g, -10, -88, 20, 80, C.night, C.brass); block(g, -14, -98, 28, 10, C.brass); block(g, 10, -64, 20, 7, C.brass);
      for (let i = 0; i < n; i++) { g.fillStyle(C.brassLit); g.fillRect(-6, -80 + i * 13, 12, 5); g.fillStyle(C.glass, 0.9); g.fillRect(-6, -80 + i * 13, 4, 5); }
    },
    'ration-bin'(g, n) {
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 46; block(g, x - 20, -68, 40, 68, C.night, C.brass); g.lineStyle(2, C.brass); g.lineBetween(x - 20, -34, x + 20, -34); block(g, x - 7, -26, 14, 9, C.brass); block(g, x - 7, -60, 14, 9, C.brass); }
    },
    'tone-post'(g, n) {
      block(g, -14, -6, 28, 6, C.brass); block(g, -7, -100, 14, 94, C.night);
      for (let i = 0; i < n; i++) { block(g, -20, -96 + i * 24, 40, 18, C.nightLit, C.brass); g.lineStyle(2, C.brassLit); g.lineBetween(-12, -87 + i * 24, 12, -87 + i * 24); }
    },
    'brine-tank'(g, n) {
      const w = 44 + n * 18; block(g, -w / 2, -56, w, 56, C.night, C.brass);
      g.fillStyle(C.glass, 0.5); g.fillRect(-w / 2 + 4, -22, w * 0.7, 18);                                          // the level, behind glass
      g.lineStyle(2, C.brass); for (let i = 1; i <= n; i++) g.lineBetween(-w / 2 + i * w / (n + 1), -56, -w / 2 + i * w / (n + 1), 0);
      block(g, -9, -66, 18, 10, C.brass);
    },
    'beacon-mast'(g, n) {
      block(g, -16, -6, 32, 6, C.brass); block(g, -5, -116, 10, 110, C.night);
      for (let i = 0; i < n; i++) { g.lineStyle(3, dim(C.brass)); g.lineBetween(-18 - i * 4, -70 - i * 14, 18 + i * 4, -70 - i * 14); g.lineStyle(1, C.brassLit); g.lineBetween(-18 - i * 4, -71 - i * 14, 18 + i * 4, -71 - i * 14); }
      block(g, -7, -128, 14, 14, C.brassLit); g.fillStyle(0xfff3c4, 0.35); g.fillCircle(0, -121, 15);
    },
    'lamp-standard'(g, n) {
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 52; block(g, x - 11, -5, 22, 5, C.brass); block(g, x - 4, -96, 8, 91, C.night); block(g, x - 13, -104, 26, 7, C.brass); block(g, x - 10, -98, 20, 11, C.brassLit); g.fillStyle(0xfff3c4, 0.3); g.fillCircle(x, -92, 17); }
    },
  });

  function loadScript(src) {
    return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('could not load ' + src)); document.head.appendChild(s); });
  }
  function loadImage(src) {
    return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('could not load ' + src)); i.src = src; });
  }

  /**
   * mountPlace(el, { base }) -> { ready, set(place, world, core, first?), readAt(trait), snapshot(), dispose() }
   * base: the folder that holds assets/ and vendor/ (defaults to this script's folder).
   */
  function mountPlace(el, opts) {
    const base = (opts && opts.base) || here;
    let game = null, scene = null, gone = false, watch = null, tinted = false;
    let want = null, drawnKey = '', things = [], nodes = {}, frames = 0, readTrait = null, trayNode = null, chair = false;
    let tourLeftWell = 0, pebbles = 0;      // v0.51: worlds left well on this tour, shown as stones by the chair
    const sprites = new Set();
    for (const t of P.TRAITS) for (const k of [...P.SITES, 'core']) if (P.TRAIT_THINGS[t][k].from === 'kit') sprites.add(P.TRAIT_THINGS[t][k].id);
    sprites.add('minute-takers-tray');
    let origins = {};

    const ready = (async () => {
      try {
        if (!P) throw new Error('places.js was not loaded first');
        if (!root.Phaser) await loadScript(base + 'vendor/phaser.min.js');
        const manifest = await new Promise((ok, no) => {
          // The manifest is read through a script tag's twin so that file:// works: origins.js carries the same origins.
          if (root.PTAH_PLACE_ORIGINS) ok(root.PTAH_PLACE_ORIGINS); else loadScript(base + 'assets/origins.js').then(() => ok(root.PTAH_PLACE_ORIGINS), no);
        });
        origins = manifest;
        const imgs = {}, tints = {};
        await Promise.all([
          ...P.PLACES.map(async (p) => { imgs['bg:' + p] = await loadImage(base + 'assets/backdrops/' + p + '.webp'); }),
          ...[...sprites].map(async (id) => { imgs['kit:' + id] = await loadImage(base + 'assets/sprites/' + id + '.png'); }),
        ]);
        if (gone) return { ok: false, why: 'disposed' };
        // A copy of each kit sprite in each site's light. Phaser reads a canvas texture's pixels, and a file:// page may
        // not read pixels of an image it loaded, so there the sprites keep their own colours (the drawn things are
        // still tinted, being drawn from the palette).
        let canTint = true;
        try { const t = document.createElement('canvas'); t.width = t.height = 1; const tx = t.getContext('2d'); tx.drawImage(imgs['kit:tide-staff'], 0, 0); tx.getImageData(0, 0, 1, 1); } catch (_) { canTint = false; }
        tinted = canTint;
        if (canTint) for (const site of P.SITES) for (const id of sprites) {
          const img = imgs['kit:' + id], c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
          const x = c.getContext('2d'); x.drawImage(img, 0, 0);
          x.globalCompositeOperation = 'multiply'; x.fillStyle = '#' + LIGHT[site].toString(16).padStart(6, '0'); x.fillRect(0, 0, c.width, c.height);
          x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0);
          tints['kit:' + id + '@' + site] = c;
        }
        await new Promise((ok) => {
          game = new root.Phaser.Game({
            type: root.Phaser.CANVAS, parent: el, width: W, height: H, banner: false, transparent: false, backgroundColor: '#10151f',
            audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false, gamepad: false },
            scale: { mode: root.Phaser.Scale.FIT, autoCenter: root.Phaser.Scale.NO_CENTER },
            scene: { create() { scene = this; for (const k in imgs) this.textures.addImage(k, imgs[k]); for (const k in tints) this.textures.addCanvas(k, tints[k]); this.events.on('postupdate', () => { frames++; }); ok(); } },
          });
        });
        if (game.canvas) { game.canvas.setAttribute('aria-hidden', 'true'); game.canvas.style.display = 'block'; }
        if (typeof ResizeObserver === 'function') { watch = new ResizeObserver(() => { if (game && game.scale) game.scale.refresh(); }); watch.observe(el); }   // the frame can change size later
        if (want) draw();
        return { ok: true, phaser: root.Phaser.VERSION };
      } catch (e) {
        return { ok: false, why: String(e && e.message || e) };
      }
    })();

    function makeThing(t, i) {
      const size = (SIZE[t.state] / 100) * SHRINK, place = want.place;
      const box = scene.add.container(t.x, t.y);
      box.setDepth(t.y);
      const kitThing = t.thing.from === 'kit';
      // Changed since the first plate: a different state, gone over, or silent. Those are drawn at full strength.
      const changed = !want.first || t.over || t.silent || t.state !== P.stateOf(want.first[i]);
      const sh = scene.add.graphics(); const sw = (kitThing ? 150 * t.scale / 100 : 0.42 * t.scale) * size;   // a soft shadow thrown left, away from the light, and a dark foot
      sh.fillStyle(0x0b0f18, 0.1); sh.fillEllipse(-sw * 0.5, 4, sw * 2.6, sw * 0.6); sh.fillStyle(0x0b0f18, 0.14); sh.fillEllipse(-sw * 0.3, 3, sw * 2, sw * 0.44);
      sh.fillStyle(0x0b0f18, 0.2); sh.fillEllipse(-sw * 0.1, 2, sw * 1.5, sw * 0.32); sh.fillStyle(0x05070c, 0.42); sh.fillEllipse(0, 1, sw * 1.05, sw * 0.2);
      box.add(sh);
      if (t.over) {                                         // the ruled pad the Core lays under what it replaces
        const pad = scene.add.graphics(); const r = 46 * (t.scale > 60 ? 1 : 1.2) * SHRINK;
        pad.fillStyle(C.night, 0.82); pad.fillRect(-r, -r / 3, r * 2, r * 2 / 3); pad.lineStyle(2, C.brass, 0.95); pad.strokeRect(-r, -r / 3, r * 2, r * 2 / 3);
        for (let k = 1; k < 4; k++) pad.lineBetween(-r + k * r / 2, -r / 3, -r + k * r / 2, r / 3);
        box.add(pad);
      }
      let body;
      if (kitThing) {
        const o = origins[t.thing.id] || [0.5, 0.8];
        body = scene.add.image(0, 0, 'kit:' + t.thing.id + (tinted ? '@' + place : '')).setOrigin(o[0], o[1]).setScale((t.scale / 100) * size);
      } else {
        body = scene.add.graphics();
        DRAW[t.thing.id](body, Math.max(1, t.state));
        body.setScale((t.scale / 100) * size);
      }
      if (t.silent) { body.setAlpha(0.55); body.setAngle(82); body.y = -14 * (t.scale > 60 ? 1 : 2) * SHRINK; }   // silent for good: it lies where it fell
      else if (t.state === 0) { body.setAlpha(0.66); body.setAngle(9); }                                        // failing: faint, and leaning
      else if (!changed) body.setAlpha(QUIET);
      box.add(body);
      return box;
    }

    function draw() {
      if (!scene || !want) return;
      const key = JSON.stringify(want);
      if (key === drawnKey) return;
      drawnKey = key;
      scene.tweens.killAll();
      scene.children.removeAll(true);
      nodes = {}; trayNode = null; chair = false;
      const { place, world, core, first } = want;
      C = PALETTES[place] || BASE;
      scene.add.image(0, 0, 'bg:' + place).setOrigin(0, 0).setDisplaySize(W, H).setDepth(-1);
      things = P.thingsFor(place, world, core, first);
      if (place === P.CONFERENCE_PLACE) {
        const [x, y, s] = P.LAYOUT[place].tray, o = origins['minute-takers-tray'] || [0.5, 0.5];
        trayNode = scene.add.container(x, y); trayNode.add(scene.add.image(0, 0, 'kit:minute-takers-tray').setOrigin(o[0], o[1]).setScale(s / 100)); trayNode.setDepth(y);
      } else {
        things.forEach((t, i) => { nodes[t.trait] = makeThing(t, i); });
        const [cx, cy, cs0] = P.LAYOUT[place].chair, cs = cs0 * SHRINK;   // the chair put out for the Speaker: always there, at full strength
        const seat = scene.add.container(cx, cy); seat.setDepth(cy);
        const sh = scene.add.graphics(); sh.fillStyle(0x0b0f18, 0.22); sh.fillEllipse(5, 2, 0.5 * cs, 0.13 * cs); sh.fillStyle(0x05070c, 0.42); sh.fillEllipse(1, 1, 0.3 * cs, 0.07 * cs); seat.add(sh);
        const ch = scene.add.graphics(); DRAW[P.CHAIR.id](ch); ch.setScale(cs / 100); seat.add(ch);
        chair = true;
        // One small stone on the ground by the chair for each world left well on this tour (H8 idea, adopted 06:29).
        // No number and no word: a player on a fourth world sees three stones. A world left low leaves none.
        pebbles = Math.min(PEBBLE_MAX, tourLeftWell);
        for (let k = 0; k < pebbles; k++) {
          const px = -(30 * cs / 100 + (k % 4) * 24 + (k >> 2) * 9), py = 8 + (k >> 2) * 13 + (k % 2) * 3, r = 10 + (k * 7 % 3) * 1.5;   // to the chair's left, clear of the pool
          const st = scene.add.graphics();                      // pale shore stones, so they show on dark ground and on warm
          st.fillStyle(0x05070c, 0.45); st.fillEllipse(px - 2, py + 3, r * 2.6, r * 1.0);
          st.fillStyle(dim(C.salt)); st.fillEllipse(px, py, r * 2, r * 1.35);
          st.fillStyle(tone(C.salt, 0.82)); st.fillEllipse(px + 1, py - 1, r * 1.75, r * 1.1);
          st.fillStyle(C.salt); st.fillEllipse(px + r * 0.35, py - r * 0.3, r * 0.9, r * 0.45);
          seat.add(st);
        }
      }
      if (readTrait) motion(readTrait);
    }

    function motion(trait) {
      const node = want && want.place === P.CONFERENCE_PLACE ? trayNode : nodes[trait];
      if (!scene || !node) return false;
      const y0 = node.y;
      scene.tweens.add({ targets: node, y: y0 - 7, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      const ring = scene.add.graphics(); ring.setDepth(node.depth - 0.5); ring.setPosition(node.x, y0);
      ring.lineStyle(3, 0xfff3c4, 0.9); ring.strokeEllipse(0, 0, 120, 36);
      scene.tweens.add({ targets: ring, scaleX: 1.5, scaleY: 1.5, alpha: 0.15, duration: 1400, repeat: -1 });
      return true;
    }

    return {
      ready,
      /** place: a site or the hearing room. world, core, first: eight counts each (first is optional). */
      set(place, world, core, first) {
        if (!P.PLACES.includes(place)) return false;
        if (!want || want.place !== place) readTrait = null;                 // a new place: nothing is being read yet
        want = { place, world: Array.from(world || [], (v) => v | 0), core: Array.from(core || [], (v) => v | 0), first: first ? Array.from(first, (v) => v | 0) : null };
        draw();
        return true;
      },
      /** A plate is being read at this trait's thing (in the room: the tray). Pass null to stop. */
      /** v0.51: how many worlds have been left well on this tour. Whole number, 0 or more. Shown as stones by the chair (at most nine). */
      setTour(leftWell) {
        const v = Math.max(0, Math.trunc(Number(leftWell)) || 0);
        if (v === tourLeftWell) return v;
        tourLeftWell = v; drawnKey = ''; draw();
        return v;
      },
      readAt(trait) {
        readTrait = trait || null;
        drawnKey = '';
        draw();
        return !!readTrait;
      },
      /** For the checks: what is on the ground now. */
      snapshot() {
        return { ok: !!scene, place: want ? want.place : null, frames, reading: readTrait, tray: !!trayNode, chair, tinted, pebbles: want && want.place !== P.CONFERENCE_PLACE ? pebbles : 0,
          things: things.map((t) => ({ trait: t.trait, thing: t.thing.id, from: t.thing.from, state: t.state, silent: t.silent, over: t.over, x: t.x, y: t.y })) };
      },
      canvas() { return game ? game.canvas : null; },
      /** Which trait's thing stands under a point of the page (clientX, clientY)? null if none. The page owns the mouse. */
      thingAt(clientX, clientY) {
        if (!game || !game.canvas || !want) return null;
        const r = game.canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
        const x = (clientX - r.left) * W / r.width, y = (clientY - r.top) * H / r.height;
        let best = null, bestD = Infinity;
        for (const t of things) {
          const half = (t.thing.from === 'kit' ? 1.6 * t.scale : 0.6 * t.scale) * SHRINK, tall = (t.thing.from === 'kit' ? 2.6 * t.scale : 1.1 * t.scale) * SHRINK;
          if (Math.abs(x - t.x) > half || y > t.y + 14 || y < t.y - tall) continue;
          const d = Math.abs(x - t.x) + Math.abs(y - (t.y - tall / 3)); if (d < bestD) { bestD = d; best = t.trait; }
        }
        return best;
      },
      dispose() { gone = true; if (watch) { watch.disconnect(); watch = null; } if (game) { game.destroy(true); game = null; scene = null; } },
    };
  }

  root.PTAH_PLACEVIEW = { mountPlace, DRAWN: Object.keys(DRAW) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
