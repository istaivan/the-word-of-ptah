/**
 * splash-art.js — v0.52 splash/tutorial/honesty art mapping & 1280x720 compose helper (staged by gemini)
 *
 * Maps every splash/tutorial/honesty page id to its freshly authored v0.52 WebP
 * illustration and provides a zero-chrome `.sh-split` renderer that composes
 * high-quality art beside plain-English prose without crowding 1280x720.
 *
 * Pure ES module, zero external dependencies.
 */

export const SPLASH_ART = Object.freeze({
  // Mission / Who you are / Two Doors
  'tut-speaker':    { file: 'splash-01-mission.webp',    alt: 'Observatory window overlooking a living world with brass instruments', caption: 'The Core observatory looking out at a living world.' },
  'tut-doors':      { file: 'splash-01-mission.webp',    alt: 'Observatory window overlooking a living world with brass instruments', caption: 'Play as one governor on tour, or as President Claudia managing all three.' },

  // One Visit / Silence & the Record / Two Pictures / Keys
  'tut-visit':      { file: 'splash-02-visit.webp',      alt: 'Coastal landing with a tide-staff, stone steps, and a wooden chair', caption: 'Each visit: use one word, or check the original record.' },
  'tut-silence':    { file: 'splash-02-visit.webp',      alt: 'Coastal landing with a tide-staff, stone steps, and a wooden chair', caption: 'Checking the original record leaves the world untouched and shows one true number.' },
  'tut-ground':     { file: 'splash-02-visit.webp',      alt: 'Coastal landing with a tide-staff, stone steps, and a wooden chair', caption: 'Orbit shows the report; the ground shows what is really there.' },
  'tut-keys':       { file: 'splash-02-visit.webp',      alt: 'Coastal landing with a tide-staff, stone steps, and a wooden chair', caption: 'One choice per visit, with simple keyboard or mouse controls.' },

  // The Four Words & their cost
  'tut-words':      { file: 'splash-03-words.webp',      alt: 'A living green valley meeting symmetrical brass terraces toward the horizon', caption: 'Each word fixes one kind of problem. The more traits it reaches, the more it pulls them toward the Core.' },

  // The Conference Room
  'tut-conference': { file: 'splash-04-conference.webp', alt: 'Calm wood-and-brass hearing room overlooking a planet, with a record tray on the table', caption: 'Compare the report to the original record and pick a response.' },

  // Every World / A Posting / Practice & Rest
  'tut-face':       { file: 'splash-05-worlds.webp',     alt: 'Brass observatory orrery showing five distinct peaceful worlds with small moons', caption: 'Every world has its own look, moons, name, and opening note.' },
  'tut-posting':    { file: 'splash-05-worlds.webp',     alt: 'Brass observatory orrery showing five distinct peaceful worlds with small moons', caption: 'Twelve visits finish one world; good care opens the next.' },
  'tut-training':   { file: 'splash-05-worlds.webp',     alt: 'Brass observatory orrery showing five distinct peaceful worlds with small moons', caption: 'Practice visits come before marks, and your best score stays in the Hall.' },

  // Honesty & Real Measure / How This Was Made
  'honest-jam':     { file: 'splash-06-honesty.webp',    alt: 'Warm observatory desk with an open logbook, brass calipers, and a glass record', caption: 'Honest AI Jam: plain record of how the game was built.' },
  'honest-measure': { file: 'splash-06-honesty.webp',    alt: 'Warm observatory desk with an open logbook, brass calipers, and a glass record', caption: 'Eight real numbers measured by Bray-Curtis similarity.' },
  'how-made':       { file: 'splash-06-honesty.webp',    alt: 'Warm observatory desk with an open logbook, brass calipers, and a glass record', caption: 'Logbook, measures, and clear provenance.' },
});

export const ART_FILES = Object.freeze([
  'splash-01-mission.webp',
  'splash-02-visit.webp',
  'splash-03-words.webp',
  'splash-04-conference.webp',
  'splash-05-worlds.webp',
  'splash-06-honesty.webp',
]);

/**
 * Look up art metadata for a splash page id.
 * @param {string} pageId
 * @returns {{ file: string, alt: string, caption: string } | null}
 */
export function artForPage(pageId) {
  return SPLASH_ART[String(pageId || '')] || null;
}

/**
 * Build the H11/H12 "one bar three ways" visual legend: Report vs. Real vs. Core.
 * Pure HTML/CSS décor (zero buttons); shows the three markers on a trait bar at a glance.
 * @returns {HTMLElement}
 */
export function buildBarKey() {
  const box = document.createElement('div');
  box.className = 'sh-bar-key';
  box.setAttribute('aria-label', 'How to read a trait bar: Report fill, Original record line, Core line');
  box.innerHTML =
    '<div class="sh-bar-track">' +
      '<span class="sh-bar-fill"></span>' +
      '<span class="sh-bar-mark sh-bar-mark--real"></span>' +
      '<span class="sh-bar-mark sh-bar-mark--core"></span>' +
    '</div>' +
    '<div class="sh-bar-legend">' +
      '<span style="--c:var(--sh-cool, #7fd0c8)">Report (what you were told)</span>' +
      '<span style="--c:var(--sh-ink, #efe6d2)">Original record (what is really there)</span>' +
      '<span style="--c:var(--sh-lead, #e3b04b)">Core (what we are like at home)</span>' +
    '</div>';
  return box;
}

/**
 * Compose a splash/tutorial/honesty page with art beside plain-English prose.
 * Fits cleanly in 1280x720 with zero new chrome.
 *
 * @param {HTMLElement} host
 * @param {{ id: string, title: string, body: string[] }} page
 * @param {{ artBase?: string, flip?: boolean }} opts
 */
export function drawSplashPage(host, page, { artBase = './src/shell/art/', flip = false } = {}) {
  const art = artForPage(page && page.id);
  const base = artBase.endsWith('/') ? artBase : `${artBase}/`;

  const prose = document.createElement('div');
  prose.className = 'sh-prose';
  if (page && page.title) {
    const h2 = document.createElement('h2');
    h2.textContent = page.title;
    prose.appendChild(h2);
  }
  for (const para of (page && page.body) || []) {
    const p = document.createElement('p');
    p.textContent = para;
    prose.appendChild(p);
  }
  if (page && (page.id === 'tut-visit' || page.id === 'tut-conference')) {
    prose.appendChild(buildBarKey());
  }

  if (!art) {
    host.appendChild(prose);
    return;
  }

  const split = document.createElement('div');
  split.className = flip ? 'sh-split sh-split--flip' : 'sh-split';

  const fig = document.createElement('figure');
  fig.className = 'sh-art';
  const img = document.createElement('img');
  img.src = `${base}${art.file}`;
  img.alt = art.alt;
  img.decoding = 'async';
  // Graceful fallback to plain text if an image is absent or fails to load (either-order landing safe)
  img.addEventListener('error', () => {
    fig.remove();
    split.classList.add('sh-no-art');
  }, { once: true });
  fig.appendChild(img);
  if (art.caption) {
    const cap = document.createElement('figcaption');
    cap.textContent = art.caption;
    fig.appendChild(cap);
  }

  split.append(fig, prose);
  host.appendChild(split);
}
