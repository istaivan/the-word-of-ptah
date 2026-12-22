/**
 * plate.mjs — the Outer survey plate for THE WORD OF PTAH.
 *
 * A plate carries the eight true trait counts, the visit number and the seed.
 * They travel two ways, so a governor's summary can be audited against the
 * original:
 *   1. as FITS header cards: TRAIT1..TRAIT8, VISIT, SEED;
 *   2. as the picture itself: eight 256-pixel columns, each filled from the
 *      bottom by its count. Decoding counts the lit pixels, so the image is a
 *      lossless statement of the same numbers.
 *
 * The plate does not decide the counts. The sim core owns them; this module
 * carries them onto the plate and back.
 */
import { decode, encode } from './fits.js';

export const TRAIT_COUNT = 8;
export const PLATE_HEIGHT = 256;

function checkCounts(counts) {
  if (!Array.isArray(counts) && !ArrayBuffer.isView(counts)) {
    throw new Error('plate: counts must be an array of eight integers');
  }
  if (counts.length !== TRAIT_COUNT) throw new Error(`plate: expected ${TRAIT_COUNT} counts, got ${counts.length}`);
  for (let i = 0; i < TRAIT_COUNT; i++) {
    const v = counts[i];
    if (!Number.isInteger(v) || v < 0 || v > 255) throw new Error(`plate: count ${i} is ${v}, expected 0..255`);
  }
}

/** Build the grayscale picture: column x is lit from the bottom by counts[x]. */
export function platePixels(counts) {
  checkCounts(counts);
  const pixels = new Uint8Array(TRAIT_COUNT * PLATE_HEIGHT);
  for (let x = 0; x < TRAIT_COUNT; x++) {
    for (let y = 0; y < PLATE_HEIGHT; y++) {
      pixels[y * TRAIT_COUNT + x] = PLATE_HEIGHT - y <= counts[x] ? 255 : 0;
    }
  }
  return pixels;
}

/** Read the counts back out of the picture. */
export function countsFromPixels(pixels) {
  if (pixels.length !== TRAIT_COUNT * PLATE_HEIGHT) {
    throw new Error(`plate: picture is ${pixels.length} pixels, expected ${TRAIT_COUNT * PLATE_HEIGHT}`);
  }
  const counts = [];
  for (let x = 0; x < TRAIT_COUNT; x++) {
    let lit = 0;
    for (let y = 0; y < PLATE_HEIGHT; y++) {
      if (pixels[y * TRAIT_COUNT + x] > 127) lit++;
    }
    counts.push(lit);
  }
  return counts;
}

/**
 * Encode a plate.
 * @param {object} opts
 * @param {number[]} opts.counts eight integers 0..255
 * @param {number} [opts.visit]
 * @param {number} [opts.seed]
 * @returns {Uint8Array} a valid FITS file
 */
export function encodePlate({ counts, visit = 0, seed = 0 }) {
  checkCounts(counts);
  if (!Number.isInteger(visit) || visit < 0) throw new Error('plate: visit must be a non-negative integer');
  if (!Number.isInteger(seed)) throw new Error('plate: seed must be an integer');
  const extra = [];
  for (let i = 0; i < TRAIT_COUNT; i++) {
    extra.push([`TRAIT${i + 1}`, counts[i], 'true trait count']);
  }
  extra.push(['VISIT', visit, 'visit number']);
  extra.push(['SEED', seed, 'seed the summary was drawn with']);
  extra.push(['PLATEKIND', 'SURVEY', 'outer world survey plate']);
  return encode({
    width: TRAIT_COUNT,
    height: PLATE_HEIGHT,
    pixels: platePixels(counts),
    bitpix: 8,
    extra,
  });
}

/**
 * Decode a plate. Throws if the header counts and the picture disagree.
 * @param {Uint8Array|ArrayBuffer} bytes
 */
export function decodePlate(bytes) {
  const hdus = decode(bytes);
  if (hdus.length !== 1) throw new Error(`plate: expected one HDU, got ${hdus.length}`);
  const hdu = hdus[0];
  if (hdu.width !== TRAIT_COUNT || hdu.height !== PLATE_HEIGHT) {
    throw new Error(`plate: picture is ${hdu.width}x${hdu.height}, expected ${TRAIT_COUNT}x${PLATE_HEIGHT}`);
  }
  if (hdu.bitpix !== 8) throw new Error(`plate: BITPIX is ${hdu.bitpix}, expected 8`);
  const headerCounts = [];
  for (let i = 0; i < TRAIT_COUNT; i++) {
    const v = hdu.header[`TRAIT${i + 1}`];
    if (!Number.isInteger(v)) throw new Error(`plate: header TRAIT${i + 1} is missing`);
    headerCounts.push(v);
  }
  const pictureCounts = countsFromPixels(hdu.raw);
  for (let i = 0; i < TRAIT_COUNT; i++) {
    if (headerCounts[i] !== pictureCounts[i]) {
      throw new Error(`plate: TRAIT${i + 1} header ${headerCounts[i]} disagrees with picture ${pictureCounts[i]}`);
    }
  }
  return {
    counts: headerCounts,
    visit: Number(hdu.header.VISIT ?? 0),
    seed: Number(hdu.header.SEED ?? 0),
    width: hdu.width,
    height: hdu.height,
    header: hdu.header,
  };
}
