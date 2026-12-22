/**
 * cabinet-strip.js — H9 calm Cabinet portrait strip helper (staged by gemini)
 *
 * Pure décor: Claudia + the three governor heads (Plates/Justina, Garden/Hortensia,
 * Threshold/Cardea) in one compact inline row (<=32px tall, zero extra height at
 * 1280x720, zero buttons/dashboard). Active theatre is softly brass-rimmed.
 */
export const CABINET_HEADS = Object.freeze([
  { id: 'claudia',   file: 'claudia.webp',   label: 'President Claudia', lead: true },
  { id: 'plates',    file: 'justina.webp',   label: 'Plates (Justina)' },
  { id: 'garden',    file: 'hortensia.webp', label: 'Garden (Hortensia)' },
  { id: 'threshold', file: 'cardea.webp',    label: 'Threshold (Cardea)' },
]);

/**
 * Build a compact DOM strip for Cabinet mode.
 * @param {{ facesBase: string, activeGovernor?: string }} opts
 * @returns {HTMLElement}
 */
export function buildCabinetStrip({ facesBase = './src/faces/', activeGovernor = '' } = {}) {
  const active = String(activeGovernor || '').toLowerCase();
  const base = facesBase.endsWith('/') ? facesBase : `${facesBase}/`;
  const wrap = document.createElement('span');
  wrap.className = 'v-cabinet-strip';
  wrap.setAttribute('aria-label', 'Cabinet governors');

  for (const h of CABINET_HEADS) {
    const img = document.createElement('img');
    img.src = `${base}${h.file}`;
    img.alt = h.label;
    img.title = h.label;
    img.className =
      'v-cabinet-head' +
      (h.lead ? ' v-cabinet-head--claudia' : '') +
      (!h.lead && h.id === active ? ' is-active' : '');
    wrap.appendChild(img);
  }
  return wrap;
}
