// musicbar.js: the house music bar, in the shape it has in Riders of the Nine Planes: a note, the title with its
// catalogue serial, release numeral and remaster letter, a note, the album, then the five services, shuffle,
// mute, MUS and SFX. Every colour and font is a theme value.
//
// A serial is an index and is never put in Roman numerals. A release number is a lookup from the master list and is
// never worked out from the serial; a track without one shows none. A service lights only for a link on file.
//
// It has two shelves: the recordings, and a cabinet of old music as MIDI, which midi.js plays. One button goes between them.
import { el } from './panel.js';
import { makeReel } from './midi.js';

export const SERVICES = [['spotify', 'Spotify'], ['soundcloud', 'SoundCloud'], ['tidal', 'Tidal'], ['amazon', 'Amazon'], ['apple', 'Apple']];
const GREEK = { A: ['α', 'Alpha remaster'], B: ['β', 'Beta remaster'], C: ['γ', 'Gamma remaster'] };
const ROMAN = [['M', 1000], ['CM', 900], ['D', 500], ['CD', 400], ['C', 100], ['XC', 90], ['L', 50], ['XL', 40], ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]];
const CODECS = { opus: 'audio/ogg; codecs="opus"', ogg: 'audio/ogg; codecs="vorbis"', mp3: 'audio/mpeg' };

export function roman(n) {
  if (!Number.isInteger(n) || n < 1 || n > 3999) return '';
  let out = '';
  for (const [s, v] of ROMAN) while (n >= v) { out += s; n -= v; }
  return out;
}

export function trackLabel(t) {
  const [letter, letterName] = GREEK[String(t.suffix || '').toUpperCase()] || ['', ''];
  return {
    title: String(t.title || t.id).replace(/\s*\((Mastered|v\d)[^)]*\)/gi, '').replace(/ sub(mission)? for .*/i, '').replace(/\s+-\s*$/, ''),
    serial: t.serial > 0 ? '#' + String(t.serial).padStart(4, '0') : '',
    numeral: roman(t.release), letter, letterName,
    // A recording is on an album. A piece from the cabinet is by somebody, who lived at some time.
    album: t.composer ? t.composer + (t.dates ? `, ${t.dates}` : '') : t.album && t.album !== '—' ? t.album : '',
  };
}

/**
 * contexts: { title: ['id'], visit: ['id', ...] }. A scene may be a kind of another: 'end.well' falls back on 'end'. One that
 * nobody listed plays the whole catalogue.
 */
export function poolFor(tracks, contexts, scene) {
  const ids = contexts[scene] || contexts[String(scene).split('.')[0]] || [];
  const pool = ids.map((id) => tracks.find((t) => t.id === id)).filter(Boolean);
  return pool.length ? pool : tracks;
}

const isWeb = (u) => typeof u === 'string' && /^https?:\/\//.test(u);
const isField = (node) => !!(node && node.matches && node.matches('input, textarea'));

/**
 * tracks:   rows of a house music list: id, title, serial, suffix, release, album, file, urls.
 *           file is a path, or { opus, ogg } when a cut carries both; the first this browser plays is used.
 * onSfx:    told the effects volume, 0 to 1, at once and on every change. A muted bar mutes effects too.
 * openLink: how the desktop build opens a page. A browser opens a tab.
 * cabinet:  { tracks, contexts } of MIDI pieces: id, title, composer, dates, licence, file. With no recordings the bar opens on it.
 */
export function mountMusicBar(host, { tracks, contexts = {}, store, onSfx = () => {}, openLink = null, random = Math.random, services = true, keys = true, album = '', cabinet = null }) {
  const audio = new Audio();
  const heard = { mus: 0.42, sfx: 0.7, muted: false, ...(store.getJSON('sound') || {}) };
  for (const k of ['mus', 'sfx']) heard[k] = Math.min(1, Math.max(0, Number(heard[k]) || 0));
  heard.muted = !!heard.muted;
  const dead = new Set();                    // tracks whose file would not open
  const shelves = { recordings: { tracks, contexts }, cabinet: cabinet || { tracks: [], contexts: {} } };
  const both = tracks.length > 0 && shelves.cabinet.tracks.length > 0;
  let on = both && heard.shelf === 'cabinet' ? 'cabinet' : tracks.length || !shelves.cabinet.tracks.length ? 'recordings' : 'cabinet';
  let files = [];                             // the current track's other files, not yet tried
  let scene = null, pool = shelves[on].tracks, cur = null, awake = false, held = false;
  // Two decks under one set of controls. The reel is for the cabinet.
  const reel = makeReel({ onEnded: () => ended(), onError: () => { if (cur) lost(); } });

  const title = el('span', { class: 'mb-title', text: '—' });
  const tags = el('span', { class: 'mb-tags' });   // beside the title, so a long name is cut and these are not
  const from = el('span', { class: 'mb-album' });
  const lamps = SERVICES.map(([k, name]) => ({ k, name, b: el('button', { type: 'button', tabindex: '-1', disabled: true, onclick: () => follow(k, name) }, name) }));
  let swap = null;
  const muteB = el('button', { type: 'button', tabindex: '-1', title: 'Mute (M)', 'aria-label': 'Mute', onclick: () => bar.mute() });
  const slider = (k, name, what) => {
    const s = el('input', { type: 'range', min: '0', max: '100', tabindex: '-1', 'aria-label': what, oninput: () => { heard[k] = s.value / 100; level(); } });
    s.value = Math.round(heard[k] * 100);
    return el('label', { title: what }, name + ' ', s);
  };
  const root = el('div', { class: 'mb', role: 'group', 'aria-label': 'Music player' },
    el('span', { class: 'mb-note', 'aria-hidden': 'true', text: '♪' }), title, tags, el('span', { class: 'mb-note mb-late', 'aria-hidden': 'true', text: '♪' }), from,
    el('span', { class: 'mb-gap' }),
    services ? el('span', { class: 'mb-services' }, ...lamps.map((l) => l.b)) : null,
    both ? (swap = el('button', { type: 'button', tabindex: '-1', class: 'mb-swap', onclick: () => bar.shelf(on === 'cabinet' ? 'recordings' : 'cabinet') })) : null,
    el('button', { type: 'button', tabindex: '-1', title: 'Shuffle (Shift+M)', 'aria-label': 'Shuffle', onclick: () => bar.shuffle() }, '⇄'), muteB,
    slider('mus', 'MUS', 'Music volume'), slider('sfx', 'SFX', 'Sound-effect volume'));
  // A clicked button or slider would keep the arrow keys and the space bar for itself. Give them back to the game.
  const letGo = () => { if (root.contains(document.activeElement)) document.activeElement.blur(); };
  root.addEventListener('click', letGo);
  root.addEventListener('change', letGo);
  rollWhenCut(title);
  rollWhenCut(from);
  host.append(root);
  // The bar wraps on a narrow screen. It says how tall it stands, and the pages above it stop there.
  const tall = new ResizeObserver(() => document.documentElement.style.setProperty('--sh-bar', `${Math.ceil(root.getBoundingClientRect().height)}px`));
  tall.observe(root, { box: 'border-box' });

  let duck = 1;
  function level() {
    const mus = heard.muted ? 0 : heard.mus * duck;
    audio.volume = mus;
    audio.muted = heard.muted;               // iOS ignores volume and honours muted
    reel.volume(mus, heard.muted);
    muteB.textContent = heard.muted ? '🔇' : '🔊';
    muteB.setAttribute('aria-pressed', String(heard.muted));
    onSfx(heard.muted ? 0 : heard.sfx);
    store.setJSON('sound', heard);
  }
  /** Every file of this track that this browser says it can play, best first. */
  function filesOf(t) {
    if (typeof t.file === 'string') return [t.file];
    return Object.entries(t.file || {}).filter(([k]) => CODECS[k] && audio.canPlayType(CODECS[k])).map(([, f]) => f);
  }
  function show(t) {
    const l = trackLabel(t), parts = [];
    if (l.serial) parts.push(el('i', { class: 'mb-serial', text: l.serial }));
    if (l.numeral) parts.push(el('i', { class: 'mb-roman', text: `[${l.numeral}]` }));
    if (l.letter) parts.push(el('i', { class: 'mb-greek', title: l.letterName, text: l.letter }));
    title.textContent = l.title;
    tags.replaceChildren(...parts);
    from.textContent = l.album ? '| ' + l.album : '';
    root.title = t.licence ? `${l.title}. ${l.album}. ${t.licence}` : '';
    if (swap) { swap.textContent = on === 'cabinet' ? 'Recordings' : 'Cabinet'; swap.title = on === 'cabinet' ? `The ${tracks.length} recordings` : `The cabinet: ${shelves.cabinet.tracks.length} old pieces`; }
    for (const { k, name, b } of lamps) {
      b.disabled = !isWeb(t.urls && t.urls[k]);
      b.title = b.disabled ? `No ${name} link on file for this track` : `Listen on ${name}`;
    }
  }
  const inCabinet = () => !!cur && shelves.cabinet.tracks.includes(cur);
  const sound = () => { if (!awake || held || !cur) return; if (inCabinet()) reel.play(); else audio.play().catch(() => {}); };
  function play(t) {
    cur = t;
    show(t);
    audio.loop = reel.loop = pool.length === 1;   // a track alone in its scene repeats; a scene with several moves on
    files = filesOf(t);
    const src = files.shift();
    if (!src) { lost(); return; }
    if (inCabinet()) { audio.pause(); reel.open(src); } else { reel.stop(); audio.src = src; }
    sound();
    try {
      if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: trackLabel(t).title, artist: t.composer || 'Douglas P. Stoothoff', album });
    } catch (_) { /* the lock screen is a courtesy */ }
  }
  function pick(list) {
    const live = list.filter((t) => !dead.has(t.id));
    const other = live.filter((t) => t !== cur);
    const choice = other.length ? other : live;
    return choice[Math.floor(random() * choice.length)] || null;
  }
  /** The current file will not open. It is never asked for again, so a missing folder cannot spin for ever. */
  function lost() {
    const next = files.shift();               // the same music in its other format, if it has one
    if (next) { audio.src = next; sound(); return; }
    dead.add(cur.id);
    const t = pick(pool) || pick(shelves[on].tracks);
    if (t) { play(t); return; }
    audio.pause();
    reel.stop();
    cur = null;
    title.textContent = 'The music could not be opened.';
    tags.replaceChildren();
    from.textContent = '';
    for (const { b } of lamps) b.disabled = true;
  }
  function follow(k, name) {
    const url = cur && cur.urls && cur.urls[k];
    if (!isWeb(url)) return;
    if (openLink) openLink(url, name); else window.open(url, '_blank', 'noopener,noreferrer');
  }
  const ended = () => { const t = pick(pool); if (t) play(t); };
  audio.addEventListener('ended', ended);
  audio.addEventListener('error', () => { if (audio.error && cur && !inCabinet()) lost(); });

  // A browser lets sound begin only after the player has touched something. An open panel stops key-down
  // before it reaches this, and lets key-up through, so both are heard.
  const TOUCH = ['pointerdown', 'keydown', 'keyup'];
  const wake = () => { awake = true; unwake(); sound(); };
  const unwake = () => TOUCH.forEach((n) => window.removeEventListener(n, wake, true));
  TOUCH.forEach((n) => window.addEventListener(n, wake, true));

  const onKey = (ev) => {
    if (ev.code !== 'KeyM' || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || isField(ev.target)) return;
    if (ev.shiftKey) bar.shuffle(); else bar.mute();
  };
  if (keys) window.addEventListener('keydown', onKey);

  const bar = {
    root, audio, reel,
    get track() { return cur; },
    get on() { return on; },
    get dead() { return [...dead]; },
    /** Call it as often as you like. Only a change of scene changes the music, and a track both scenes share plays on. */
    scene(name) {
      if (name === scene) return;
      scene = name;
      pool = poolFor(shelves[on].tracks, shelves[on].contexts, name);
      if (cur && pool.includes(cur)) { audio.loop = reel.loop = pool.length === 1; return; }
      const t = pick(pool) || pick(shelves[on].tracks);
      if (t) play(t);
    },
    /** 'recordings' or 'cabinet'. The choice is remembered. */
    shelf(name) {
      if (name === on || !shelves[name] || !shelves[name].tracks.length) return;
      on = heard.shelf = name;
      store.setJSON('sound', heard);
      pool = poolFor(shelves[on].tracks, shelves[on].contexts, scene);
      const t = pick(pool) || pick(shelves[on].tracks);
      if (t) play(t);
    },
    shuffle() { const t = pick(shelves[on].tracks); if (t) play(t); },
    mute(yes = !heard.muted) { heard.muted = !!yes; level(); },
    /** 1 is the player's music level. A voice passes a fraction so the line can be heard. */
    duck(factor = 1) { duck = Math.min(1, Math.max(0, Number(factor) || 0)); level(); },
    hold(yes = true) { held = !!yes; if (held) { audio.pause(); reel.pause(); } else sound(); },
    destroy() { tall.disconnect(); document.documentElement.style.setProperty('--sh-bar', '0px'); unwake(); window.removeEventListener('keydown', onKey); cur = null; reel.stop(); audio.pause(); audio.removeAttribute('src'); audio.load(); root.remove(); },
  };
  level();
  return bar;
}

/** A title the bar cuts short rolls under the pointer and comes back. */
function rollWhenCut(node) {
  let roll = null;
  node.addEventListener('mouseenter', () => {
    const over = node.scrollWidth - node.clientWidth;
    if (over <= 2 || !node.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const out = (over / 45) * 1000, back = (over / 110) * 1000, all = 700 + out + 900 + back;
    const at = (px, ms) => ({ textIndent: `${-px}px`, offset: Math.min(1, ms / all) });
    node.style.textOverflow = 'clip';
    roll = node.animate([at(0, 0), at(0, 700), at(over, 700 + out), at(over, 1600 + out), at(0, all)], { duration: all, iterations: Infinity });
  });
  node.addEventListener('mouseleave', () => { if (roll) roll.cancel(); roll = null; node.style.textOverflow = ''; });
}
