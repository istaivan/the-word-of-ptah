/**
 * crest.js — H9 plain brass open-ring crest in code (staged by gemini)
 *
 * Zero-dependency inline SVG helper for the Speaker pin / posting mark
 * (per H9 minutes: plain open brass ring — no sprout, no tide, no conquest motif).
 * Pure décor; zero buttons; zero extra vertical height at 1280x720.
 */
export const CREST_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="20" height="20" role="img" aria-label="Outer-world stewardship crest">' +
  '<defs>' +
  '<linearGradient id="ptah-brass" x1="12%" y1="8%" x2="88%" y2="92%">' +
  '<stop offset="0%" stop-color="#f2dc9b"/>' +
  '<stop offset="48%" stop-color="#d8b46a"/>' +
  '<stop offset="100%" stop-color="#9e7a38"/>' +
  '</linearGradient>' +
  '<linearGradient id="ptah-brass-inner" x1="88%" y1="92%" x2="12%" y2="8%">' +
  '<stop offset="0%" stop-color="#ebd28c"/>' +
  '<stop offset="55%" stop-color="#b89248"/>' +
  '<stop offset="100%" stop-color="#7c5e27"/>' +
  '</linearGradient>' +
  '</defs>' +
  '<circle cx="32" cy="32" r="22" fill="none" stroke="url(#ptah-brass)" stroke-width="6.5"/>' +
  '<circle cx="32" cy="32" r="22" fill="none" stroke="url(#ptah-brass-inner)" stroke-width="1.4" opacity="0.72"/>' +
  '<circle cx="32" cy="32" r="25.2" fill="none" stroke="#fff2c6" stroke-width="0.7" opacity="0.45"/>' +
  '</svg>';

/**
 * Create a DOM span containing the plain open brass ring crest pin / posting mark.
 * @param {{ size?: number, watermark?: boolean, title?: string }} opts
 * @returns {HTMLSpanElement}
 */
export function makeCrest({ size = 20, watermark = false, title = 'Outer-world posting crest' } = {}) {
  const span = document.createElement('span');
  span.className = watermark ? 'v-crest v-crest--watermark' : 'v-crest';
  span.title = title;
  span.innerHTML = CREST_SVG;
  const svg = span.firstElementChild;
  if (svg && size) {
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
  }
  return span;
}
