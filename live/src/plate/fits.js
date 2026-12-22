/**
 * fits.mjs — FITS (Flexible Image Transport System) for THE WORD OF PTAH.
 *
 * Browser-safe ES module, no dependencies. Decodes image HDUs and encodes
 * 8/16/32-bit integer and 32/64-bit float images.
 *
 * The format, from the standard:
 *   - every header and data unit is a multiple of 2880 bytes;
 *   - a header is 80-character ASCII keyword cards, ended by an END card;
 *   - the data unit follows the header, big-endian;
 *   - BITPIX is 8, 16, 32, 64, -32 or -64;
 *   - BSCALE/BZERO map stored integers to physical values:
 *         physical = raw * BSCALE + BZERO
 *
 * Source: The FITS Standard, Version 4.0 (IAU FWG, 2016/2018),
 *         https://fits.gsfc.nasa.gov/standard40/fits_standard40aa-le.pdf
 *         Original definition: Wells, Greisen & Harten (1981).
 */

export const BLOCK = 2880;
export const CARD = 80;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8');

function ascii(bytes, offset, length) {
  return textDecoder.decode(bytes.subarray(offset, offset + length));
}

function padToBlock(length) {
  const rem = length % BLOCK;
  return rem === 0 ? length : length + (BLOCK - rem);
}

function valueField(value) {
  if (typeof value === 'string') return `'${value.replace(/'/g, "''")}'`;
  if (typeof value === 'boolean') return (value ? 'T' : 'F').padStart(20);
  return String(value).padStart(20);
}

/** Build one exactly-80-character header card. */
export function makeCard(keyword, value, comment = '') {
  const key = keyword.toUpperCase().padEnd(8).slice(0, 8);
  let line = key + '= ' + valueField(value);
  if (comment) line += ' / ' + comment;
  return line.slice(0, CARD).padEnd(CARD, ' ');
}

function parseCard(card) {
  const key = card.slice(0, 8).trim();
  if (!key) return null;
  if (key === 'END') return { key: 'END', value: null };
  if (card[8] !== '=') return { key, value: null, comment: card.slice(8).trim() };
  const rest = card.slice(10);
  let inQuote = false;
  let valueEnd = rest.length;
  for (let i = 0; i < rest.length; i++) {
    const c = rest[i];
    if (c === "'") {
      if (inQuote && rest[i + 1] === "'") { i++; continue; }
      inQuote = !inQuote;
    } else if (c === '/' && !inQuote) {
      valueEnd = i;
      break;
    }
  }
  const raw = rest.slice(0, valueEnd).trim();
  let value;
  if (raw.startsWith("'")) {
    const body = raw.endsWith("'") ? raw.slice(1, -1) : raw.slice(1);
    value = body.replace(/''/g, "'");
  } else if (raw === 'T') value = true;
  else if (raw === 'F') value = false;
  else if (raw === '') value = null;
  else value = Number(raw);
  return { key, value, raw };
}

function readHeader(bytes, start) {
  const cards = [];
  let off = start;
  for (;;) {
    if (off + CARD > bytes.length) throw new Error('FITS: truncated header');
    const card = ascii(bytes, off, CARD);
    off += CARD;
    cards.push(card);
    if (card.startsWith('END')) break;
  }
  const header = {};
  for (const card of cards) {
    const parsed = parseCard(card);
    if (parsed && parsed.key !== 'END' && parsed.value !== null) header[parsed.key] = parsed.value;
  }
  return { header, cards, dataStart: start + padToBlock(off - start) };
}

function readRaw(bytes, start, bitpix, count) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = new Float64Array(count);
  if (bitpix === 8) {
    for (let i = 0; i < count; i++) out[i] = bytes[start + i];
  } else if (bitpix === 16) {
    for (let i = 0; i < count; i++) out[i] = view.getInt16(start + i * 2, false);
  } else if (bitpix === 32) {
    for (let i = 0; i < count; i++) out[i] = view.getInt32(start + i * 4, false);
  } else if (bitpix === 64) {
    for (let i = 0; i < count; i++) out[i] = Number(view.getBigInt64(start + i * 8, false));
  } else if (bitpix === -32) {
    for (let i = 0; i < count; i++) out[i] = view.getFloat32(start + i * 4, false);
  } else if (bitpix === -64) {
    for (let i = 0; i < count; i++) out[i] = view.getFloat64(start + i * 8, false);
  } else {
    throw new Error(`FITS: unsupported BITPIX ${bitpix}`);
  }
  return out;
}

function isPadding(bytes, start) {
  for (let i = start; i < bytes.length; i++) {
    if (bytes[i] !== 0x20 && bytes[i] !== 0x00) return false;
  }
  return true;
}

/**
 * Decode every HDU in a FITS file.
 * @param {Uint8Array|ArrayBuffer} input
 * @returns {Array<object>} HDUs with header, axes, raw and physical pixels.
 */
export function decode(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const hdus = [];
  let off = 0;
  while (off + CARD <= bytes.length) {
    if (isPadding(bytes, off)) break;
    const { header, cards, dataStart } = readHeader(bytes, off);
    const naxis = Number(header.NAXIS ?? 0);
    const axes = [];
    for (let i = 1; i <= naxis; i++) axes.push(Number(header[`NAXIS${i}`] ?? 0));
    const count = naxis === 0 ? 0 : axes.reduce((a, b) => a * b, 1);
    const bitpix = Number(header.BITPIX ?? 8);
    const dataBytes = count * (Math.abs(bitpix) / 8);
    const dataEnd = dataStart + dataBytes;
    if (dataEnd > bytes.length) throw new Error('FITS: truncated data unit');
    const bscale = header.BSCALE === undefined ? 1 : Number(header.BSCALE);
    const bzero = header.BZERO === undefined ? 0 : Number(header.BZERO);
    const raw = readRaw(bytes, dataStart, bitpix, count);
    const pixels = new Float64Array(count);
    for (let i = 0; i < count; i++) pixels[i] = raw[i] * bscale + bzero;
    hdus.push({
      header, cards, bitpix, naxis, axes,
      width: axes[0] ?? 0,
      height: axes[1] ?? 0,
      count, dataStart, dataEnd, raw, pixels, bscale, bzero,
    });
    off = dataStart + padToBlock(dataBytes);
  }
  if (hdus.length === 0) throw new Error('FITS: no HDU found');
  return hdus;
}

function writeRaw(target, start, bitpix, pixels, bscale, bzero) {
  const view = new DataView(target.buffer, target.byteOffset, target.byteLength);
  for (let i = 0; i < pixels.length; i++) {
    const physical = pixels[i];
    const raw = (physical - bzero) / bscale;
    if (bitpix === 8) {
      target[start + i] = Math.max(0, Math.min(255, Math.round(raw)));
    } else if (bitpix === 16) {
      view.setInt16(start + i * 2, Math.max(-32768, Math.min(32767, Math.round(raw))), false);
    } else if (bitpix === 32) {
      view.setInt32(start + i * 4, Math.max(-2147483648, Math.min(2147483647, Math.round(raw))), false);
    } else if (bitpix === -32) {
      view.setFloat32(start + i * 4, Math.fround(raw), false);
    } else if (bitpix === -64) {
      view.setFloat64(start + i * 8, raw, false);
    } else {
      throw new Error(`FITS: unsupported BITPIX ${bitpix}`);
    }
  }
}

/**
 * Encode a 2-D image as a primary HDU.
 * @param {object} opts
 * @param {number} opts.width
 * @param {number} opts.height
 * @param {ArrayLike<number>} opts.pixels physical values, row-major
 * @param {number} [opts.bitpix=16]
 * @param {number} [opts.bscale=1]
 * @param {number} [opts.bzero=0]
 * @param {Array<[string, any, string?]>} [opts.extra] extra header cards
 * @returns {Uint8Array}
 */
export function encode({ width, height, pixels, bitpix = 16, bscale = 1, bzero = 0, extra = [] }) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new Error('FITS: width and height must be positive integers');
  }
  const count = width * height;
  if (pixels.length !== count) throw new Error(`FITS: expected ${count} pixels, got ${pixels.length}`);
  if (![8, 16, 32, -32, -64].includes(bitpix)) throw new Error(`FITS: cannot encode BITPIX ${bitpix}`);

  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < count; i++) {
    const v = pixels[i];
    if (!Number.isFinite(v)) throw new Error(`FITS: pixel ${i} is not finite`);
    if (v < min) min = v;
    if (v > max) max = v;
  }

  const cards = [
    makeCard('SIMPLE', true, 'conforms to FITS standard'),
    makeCard('BITPIX', bitpix, 'bits per data value'),
    makeCard('NAXIS', 2, 'number of data axes'),
    makeCard('NAXIS1', width, 'length of data axis 1'),
    makeCard('NAXIS2', height, 'length of data axis 2'),
    makeCard('BSCALE', bscale, 'physical = raw * BSCALE + BZERO'),
    makeCard('BZERO', bzero, 'physical = raw * BSCALE + BZERO'),
    makeCard('DATAMIN', min, 'minimum physical value'),
    makeCard('DATAMAX', max, 'maximum physical value'),
  ];
  for (const [key, value, comment] of extra) cards.push(makeCard(key, value, comment ?? ''));
  cards.push('END'.padEnd(CARD, ' '));

  const headerText = cards.join('');
  const headerLength = padToBlock(headerText.length);
  const headerBytes = textEncoder.encode(headerText.padEnd(headerLength, ' '));
  const dataLength = padToBlock(count * (Math.abs(bitpix) / 8));
  const dataBytes = new Uint8Array(dataLength);

  writeRaw(dataBytes, 0, bitpix, pixels, bscale, bzero);

  const out = new Uint8Array(headerBytes.length + dataBytes.length);
  out.set(headerBytes, 0);
  out.set(dataBytes, headerBytes.length);
  return out;
}
