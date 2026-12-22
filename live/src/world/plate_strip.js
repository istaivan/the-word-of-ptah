/**
 * plate_strip.js — False-color astronomical FITS survey plate strip (v0.50, staged by gemini).
 *
 * Renders an 8-column FITS survey plate (8 x 256, matching Freebuff's plate.mjs)
 * in observatory false-color spectral ramp, with summary markers and residual
 * callouts so a single-trait plate read makes the "pebble" shortfall immediately
 * legible on the glass.
 *
 * Exports:
 *   mountPlateStrip(el, opts) -> { set(state), resize(), dispose(), getCanvas() }
 *   TRAIT_NAMES
 *   falseColorRgb(t)
 */

export const TRAIT_NAMES = Object.freeze([
  'stone', 'water', 'grain', 'song', 'salt', 'shade', 'flight', 'stillness',
]);

/** Observatory false-color spectral ramp (t in 0..1) -> [r, g, b]. */
export function falseColorRgb(t) {
  const x = Math.max(0, Math.min(1, t));
  // Deep indigo -> cerulean -> teal -> amber-gold -> warm ivory (colorblind-friendly inferno/viridis hybrid)
  const stops = [
    [0.00, [14, 22, 52]],
    [0.25, [28, 88, 148]],
    [0.50, [46, 166, 168]],
    [0.75, [232, 168, 66]],
    [1.00, [252, 242, 210]],
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (x <= t1) {
      const f = (x - t0) / (t1 - t0);
      return [
        Math.round(c0[0] + (c1[0] - c0[0]) * f),
        Math.round(c0[1] + (c1[1] - c0[1]) * f),
        Math.round(c0[2] + (c1[2] - c0[2]) * f),
      ];
    }
  }
  return [252, 242, 210];
}

function resolveTraitIndex(t) {
  if (t === null || t === undefined || t === 'all') return -1;
  if (typeof t === 'number' && Number.isInteger(t) && t >= 0 && t < 8) return t;
  const idx = TRAIT_NAMES.indexOf(String(t).toLowerCase());
  return idx >= 0 ? idx : -1;
}

/**
 * Mount the FITS false-color plate strip into `el`.
 *
 * `set({ counts, summary, revealedTrait, visit, seed })`:
 *   - counts: 8-element true plate counts (0..255)
 *   - summary: optional 8-element governor summary counts (0..255)
 *   - revealedTrait: 0..7 or trait name to reveal ONLY one trait truly (H1 rule),
 *                    or null / 'all' to reveal all eight (end-of-journey / audit).
 *   - visit, seed: optional FITS header metadata shown in the brass strip header.
 */
export function mountPlateStrip(el, opts = {}) {
  if (!el) throw new Error('mountPlateStrip: container element is required');

  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  el.innerHTML = '';
  el.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  let state = {
    counts: [120, 120, 120, 120, 120, 120, 120, 120],
    summary: null,
    revealedTrait: -1,
    visit: 1,
    seed: 0,
  };

  function resize() {
    const w = Math.max(320, el.clientWidth || opts.width || 640);
    const h = Math.max(160, el.clientHeight || opts.height || 260);
    canvas.width = w;
    canvas.height = h;
    render();
  }

  function render() {
    const W = canvas.width;
    const H = canvas.height;

    // Observatory plate backdrop
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, W, H);

    // Subtle brass frame
    ctx.strokeStyle = '#3b4f6e';
    ctx.lineWidth = 1;
    ctx.strokeRect(1.5, 1.5, W - 3, H - 3);

    const padL = 44;
    const padR = 18;
    const padT = 30;
    const padB = 34;
    const plotW = Math.max(80, W - padL - padR);
    const plotH = Math.max(60, H - padT - padB);

    // Header strip (FITS survey metadata)
    ctx.fillStyle = '#d8b46a';
    ctx.font = '11px ui-monospace, Consolas, monospace';
    ctx.textBaseline = 'middle';
    const revIdx = resolveTraitIndex(state.revealedTrait);
    const modeLabel = revIdx >= 0
      ? TRAIT_NAMES[revIdx].toUpperCase()
      : 'ALL EIGHT';
    ctx.fillText(
      `ORIGINAL RECORD · VISIT ${state.visit} · ${modeLabel}`,
      padL,
      15
    );

    // Horizontal scale gridlines (0, 64, 128, 192, 255)
    ctx.font = '10px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'right';
    for (const tick of [0, 64, 128, 192, 255]) {
      const y = padT + plotH - (tick / 255) * plotH;
      ctx.strokeStyle = 'rgba(76, 102, 138, 0.35)';
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
      ctx.fillStyle = '#7389ab';
      ctx.fillText(String(tick), padL - 6, y);
    }
    ctx.textAlign = 'left';

    const colGap = 10;
    const colW = (plotW - colGap * 7) / 8;

    for (let i = 0; i < 8; i++) {
      const x = padL + i * (colW + colGap);
      const isRevealed = revIdx < 0 || revIdx === i;
      const trueVal = Math.max(0, Math.min(255, Number(state.counts[i]) || 0));
      const sumVal = state.summary ? Math.max(0, Math.min(255, Number(state.summary[i]) || 0)) : null;

      // Column backing well
      ctx.fillStyle = isRevealed ? '#0d1526' : '#090e1a';
      ctx.fillRect(x, padT, colW, plotH);

      if (isRevealed) {
        // Draw pixel-stratified false-color column (true FITS strip)
        const fillH = Math.round((trueVal / 255) * plotH);
        const topY = padT + plotH - fillH;
        const bands = Math.max(1, Math.min(fillH, 64));
        for (let b = 0; b < bands; b++) {
          const frac = (b + 0.5) / bands;
          const intensity = (frac * trueVal) / 255;
          const [r, g, bl] = falseColorRgb(intensity);
          const y0 = padT + plotH - Math.round(((b + 1) / bands) * fillH);
          const y1 = padT + plotH - Math.round((b / bands) * fillH);
          ctx.fillStyle = `rgb(${r},${g},${bl})`;
          ctx.fillRect(x + 2, y0, colW - 4, Math.max(1, y1 - y0));
        }

        // Crisp luminous top edge at true plate value
        ctx.fillStyle = '#fff6df';
        ctx.fillRect(x + 1, topY - 1, colW - 2, 2);

        // Highlight border for single revealed trait
        if (revIdx === i) {
          ctx.strokeStyle = '#f2c974';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x - 0.5, padT - 0.5, colW + 1, plotH + 1);
          ctx.lineWidth = 1;
        }
      } else if (sumVal !== null) {
        // Masked column: show only muted slate summary bar (truth hidden on uninspected columns)
        const sumH = Math.round((sumVal / 255) * plotH);
        ctx.fillStyle = 'rgba(72, 92, 124, 0.35)';
        ctx.fillRect(x + 4, padT + plotH - sumH, colW - 8, sumH);
      }

      // Summary marker tick + residual bar when both true and summary are known on a revealed column
      if (isRevealed && sumVal !== null) {
        const sumY = padT + plotH - (sumVal / 255) * plotH;
        const trueY = padT + plotH - (trueVal / 255) * plotH;
        const diff = trueVal - sumVal;

        if (diff !== 0) {
          ctx.fillStyle = diff > 0 ? 'rgba(255, 118, 87, 0.45)' : 'rgba(104, 196, 255, 0.45)';
          const ry = Math.min(sumY, trueY);
          const rh = Math.max(2, Math.abs(sumY - trueY));
          ctx.fillRect(x + colW - 7, ry, 5, rh);
        }

        // Brass summary hairline across column
        ctx.strokeStyle = '#e5c176';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 2, sumY);
        ctx.lineTo(x + colW + 2, sumY);
        ctx.stroke();
        ctx.lineWidth = 1;

        // Residual badge at top of single-trait reveal
        if (revIdx === i) {
          const sign = diff > 0 ? '+' : '';
          ctx.fillStyle = '#ffe7b3';
          ctx.font = 'bold 11px ui-monospace, Consolas, monospace';
          ctx.textAlign = 'right';
          ctx.fillText(`ORIGINAL ${trueVal} · REPORT ${sumVal} · DIFFERENCE ${sign}${diff}`, padL + plotW, 15);
          ctx.textAlign = 'left';
        }
      }

      // Trait label along bottom
      ctx.fillStyle = isRevealed ? '#dce8ff' : '#586c8c';
      ctx.font = '10px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(TRAIT_NAMES[i], x + colW / 2, H - 14);
      ctx.textAlign = 'left';
    }
  }

  resize();

  return {
    set(nextState = {}) {
      state = { ...state, ...nextState };
      render();
    },
    resize,
    getCanvas: () => canvas,
    dispose() {
      if (canvas.parentNode === el) el.removeChild(canvas);
    },
  };
}
