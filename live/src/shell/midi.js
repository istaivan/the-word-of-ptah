// midi.js: reads a MIDI file and plays it on instruments made here out of a few sine waves each. No samples.
// readMidi is pure. makeReel is a tape deck for the music bar: open, play, pause, stop.

/**
 * A MIDI file as a list of notes in seconds: { at, lasts, key, loud, voice, drum }, in order of their start.
 * The files come from many hands and some are not tidy, so: running status, a missing note-off, a pedal held to the end,
 * a track cut short, and the tempo being set in any track are all taken in stride. What is not a MIDI file throws.
 */
export function readMidi(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const u16 = (p) => (b[p] << 8) | b[p + 1], u32 = (p) => u16(p) * 65536 + u16(p + 2);
  const tag = (p) => String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
  let p = 0;
  while (p + 14 <= b.length && tag(p) !== 'MThd') p++;       // some carry a wrapper in front
  if (p + 14 > b.length) throw new Error('not a MIDI file');
  const tracks = u16(p + 10), division = u16(p + 12);
  if (!division || division & 0x8000) throw new Error('a MIDI file timed by film frames');
  p += 8 + u32(p + 4);

  const events = [];                          // [tick, order, kind, channel, a, b]
  for (let t = 0; t < tracks && p + 8 <= b.length; t++) {
    const end = Math.min(b.length, p + 8 + u32(p + 4));
    if (tag(p) !== 'MTrk') { p = end; t--; continue; }
    let q = p + 8, tick = 0, running = 0;
    const length = () => { let v = 0, c = 128; while (q < end && c & 128) { c = b[q++]; v = v * 128 + (c & 127); } return v; };
    while (q < end) {
      tick += length();
      let status = b[q];
      if (status & 128) { q++; if (status < 0xf0) running = status; } else status = running;
      if (status === 0xff) {
        const type = b[q++], n = length();
        if (type === 0x51 && n === 3) events.push([tick, events.length, 'tempo', 0, (b[q] << 16) | (b[q + 1] << 8) | b[q + 2], 0]);
        q += n;
        if (type === 0x2f) break;
      } else if (status === 0xf0 || status === 0xf7) q += length();
      else if (status < 128) break;           // data with nothing in front of it: the rest of this track cannot be read
      else {
        const kind = status >> 4, ch = status & 15, one = b[q++], two = kind === 12 || kind === 13 ? 0 : b[q++];
        if (kind === 9 || kind === 8) events.push([tick, events.length, kind === 9 && two ? 'on' : 'off', ch, one, two]);
        else if (kind === 12) events.push([tick, events.length, 'voice', ch, one, 0]);
        else if (kind === 11 && (one === 7 || one === 11 || one === 64)) events.push([tick, events.length, 'control', ch, one, two]);
      }
    }
    p = end;
  }
  // At one instant: settings first, then notes ending, then notes starting, so a repeated note is struck again.
  const RANK = { tempo: 0, voice: 1, control: 2, off: 3, on: 4 };
  events.sort((x, y) => x[0] - y[0] || RANK[x[2]] - RANK[y[2]] || x[1] - y[1]);

  const notes = [], open = new Map(), ringing = Array.from({ length: 16 }, () => []);
  const channel = Array.from({ length: 16 }, () => ({ voice: 0, volume: 100, swell: 127, pedal: false }));
  let tempo = 500000, last = 0, now = 0;
  const finish = (n) => { n.lasts = Math.max(0.03, now - n.at); };
  for (const [tick, , kind, ch, one, two] of events) {
    now += ((tick - last) * tempo) / division / 1e6;
    last = tick;
    const c = channel[ch], k = ch * 128 + one;
    if (kind === 'tempo') tempo = one || tempo;
    else if (kind === 'voice') c.voice = one;
    else if (kind === 'control') {
      if (one === 7) c.volume = two;
      else if (one === 11) c.swell = two;
      else { c.pedal = two >= 64; if (!c.pedal) { ringing[ch].forEach(finish); ringing[ch] = []; } }
    } else if (kind === 'on') {
      const n = { at: now, lasts: 0, key: one, loud: (two / 127) * (c.volume / 127) * (c.swell / 127), voice: c.voice, drum: ch === 9 };
      if (!open.has(k)) open.set(k, []);
      open.get(k).push(n);
      notes.push(n);
    } else {
      const n = (open.get(k) || []).shift();
      if (n) { if (c.pedal) ringing[ch].push(n); else finish(n); }
    }
  }
  for (const list of [...open.values(), ...ringing]) list.forEach(finish);
  const lead = notes.length ? notes[0].at : 0;        // nobody wants to wait through the silence at the front
  for (const n of notes) { n.at -= lead; n.lasts = Math.min(n.lasts || 0.03, 12); }
  return { notes, seconds: notes.reduce((t, n) => Math.max(t, n.at + n.lasts), 0) };
}

// ── the instruments ───────────────────────────────────────────────────────────────────────────────
// partials: how strong each harmonic is. rise, fall: seconds. hold: how loud it stays while the key is down; 0 is struck or
// plucked, and dies away by itself.
const KINDS = {
  struck: { partials: [1, 0.46, 0.22, 0.12, 0.06, 0.03], rise: 0.004, fall: 1.5, hold: 0, gain: 0.9 },
  bell: { partials: [1, 0, 0.3, 0, 0.18, 0, 0, 0.08], rise: 0.002, fall: 2.4, hold: 0, gain: 0.6 },
  organ: { partials: [1, 0.6, 0.1, 0.35, 0, 0.08, 0, 0.16], rise: 0.02, fall: 0.09, hold: 0.8, gain: 0.5 },
  plucked: { partials: [1, 0.6, 0.36, 0.2, 0.12, 0.07], rise: 0.003, fall: 0.75, hold: 0, gain: 0.85 },
  bowed: { partials: [1, 0.52, 0.34, 0.2, 0.13, 0.08, 0.05], rise: 0.07, fall: 0.2, hold: 0.85, gain: 0.5 },
  sung: { partials: [1, 0.34, 0.12, 0.05], rise: 0.1, fall: 0.26, hold: 0.9, gain: 0.7 },
  brass: { partials: [1, 0.7, 0.5, 0.32, 0.2, 0.12, 0.07], rise: 0.035, fall: 0.12, hold: 0.8, gain: 0.4 },
  reed: { partials: [1, 0.12, 0.52, 0.1, 0.26, 0.06, 0.12], rise: 0.03, fall: 0.1, hold: 0.85, gain: 0.45 },
  pipe: { partials: [1, 0.16, 0.07], rise: 0.045, fall: 0.12, hold: 0.9, gain: 0.75 },
};
/** The 128 General MIDI instruments, sorted into the nine above. */
export function kindOf(voice) {
  if (voice === 45 || voice === 46 || voice === 105 || voice === 106 || voice === 107) return 'plucked';   // pizzicato, harp, banjo, koto
  if (voice === 47) return 'struck';                                                                        // timpani
  if (voice < 8) return 'struck';
  if (voice < 16) return 'bell';
  if (voice < 24) return 'organ';
  if (voice < 40) return 'plucked';
  if (voice < 52) return 'bowed';
  if (voice < 55) return 'sung';
  if (voice < 64) return 'brass';
  if (voice < 72) return 'reed';
  if (voice < 80) return 'pipe';
  if (voice < 112) return 'sung';
  return 'struck';                            // sound effects: a gunshot where somebody forgot to choose an instrument
}

/** Everything notes are played through: a little room around them, and a limiter so that a full band cannot clip. */
function makeRoom(ctx, out) {
  const bus = ctx.createGain(), limit = ctx.createDynamicsCompressor(), wet = ctx.createGain(), hall = ctx.createConvolver();
  const n = Math.floor(ctx.sampleRate * 1.7), echo = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = echo.getChannelData(c); let s = 7 + c; for (let i = 0; i < n; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; d[i] = (s / 0x3fffffff - 1) * (1 - i / n) ** 3; } }
  hall.buffer = echo;
  bus.gain.value = 0.18;
  wet.gain.value = 0.16;
  limit.threshold.value = -14;
  limit.ratio.value = 8;
  bus.connect(limit);
  bus.connect(hall).connect(wet).connect(limit);
  // A limiter takes a moment to close, and the first blow of a full band gets past it. Leave it room.
  const head = ctx.createGain();
  head.gain.value = 0.9;
  limit.connect(head).connect(out);
  const waves = new Map();
  return {
    bus,
    wave(kind) {
      if (!waves.has(kind)) { const h = KINDS[kind].partials, re = new Float32Array(h.length + 1), im = new Float32Array(h.length + 1); h.forEach((v, i) => { im[i + 1] = v; }); waves.set(kind, ctx.createPeriodicWave(re, im)); }
      return waves.get(kind);
    },
  };
}

/** One note, from when to its end. Returns when it will be over. */
function strike(ctx, room, n, when) {
  const gain = ctx.createGain(), osc = ctx.createOscillator();
  const kind = n.drum ? 'struck' : kindOf(n.voice), k = KINDS[kind];
  const pitch = n.drum ? 70 + (n.key % 12) * 6 : 440 * 2 ** ((n.key - 69) / 12);
  const top = Math.max(0.0002, n.loud ** 1.4 * k.gain * (n.drum ? 0.4 : 1));
  const g = gain.gain, off = when + n.lasts;
  let over;
  osc.setPeriodicWave(room.wave(kind));
  osc.frequency.setValueAtTime(pitch, when);
  if (n.drum) osc.frequency.exponentialRampToValueAtTime(pitch * 0.5, when + 0.12);
  g.setValueAtTime(0.0001, when);
  g.exponentialRampToValueAtTime(top, when + k.rise);
  if (k.hold) {                               // blown, bowed, sung: it lasts as long as it is held
    const held = Math.max(when + k.rise + 0.01, off);
    g.linearRampToValueAtTime(top * k.hold, held);
    over = held + k.fall;
  } else {                                    // struck, plucked: low strings ring longer, and a lifted key stops them
    const ring = n.drum ? 0.16 : k.fall * 2 ** ((60 - n.key) / 24);
    over = Math.min(when + ring * 2.2, off + 0.22);
    g.exponentialRampToValueAtTime(Math.max(0.00015, top * Math.exp(-(over - when) / ring)), over - 0.03);
  }
  g.exponentialRampToValueAtTime(0.0001, over);
  osc.connect(gain).connect(room.bus);
  osc.start(when);
  osc.stop(over + 0.02);
  osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  return { over, osc };
}

/** The first seconds of a piece, rendered faster than it plays. The check uses it to listen to all of them. */
export async function renderMidi(bytes, seconds = 6, rate = 22050) {
  const { notes } = readMidi(bytes), ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
  const room = makeRoom(ctx, ctx.destination);
  for (const n of notes) if (n.at < seconds) strike(ctx, room, n, n.at + 0.05);
  return ctx.startRendering();
}

/** A deck: it holds one piece. A browser lets it sound only after the player has touched something, so nothing is made before. */
export function makeReel({ onEnded = () => {}, onError = () => {} } = {}) {
  const AHEAD = 0.6, MOST = 56;               // seconds of notes handed over in advance, and how many may sound at once
  let ctx = null, out = null, room = null, piece = null, next = 0, began = 0, at = 0, timer = 0, ask = 0, want = false, level = 0.4, quiet = false;
  let sounding = [];
  const setLevel = () => { if (out) out.gain.setTargetAtTime(quiet ? 0 : level, ctx.currentTime, 0.02); };

  function feed() {
    const now = ctx.currentTime - began;
    sounding = sounding.filter((s) => s.over > ctx.currentTime);
    while (next < piece.notes.length && piece.notes[next].at < now + AHEAD) {
      const n = piece.notes[next++];
      // A tab left in the background wakes up late. Notes whose time has gone are let go, not played in a heap.
      if (n.at < now - 0.05 || sounding.length >= MOST) continue;
      sounding.push(strike(ctx, room, n, Math.max(ctx.currentTime, began + n.at)));
    }
    if (now > piece.seconds + 1.2) { if (reel.loop) { next = 0; began = ctx.currentTime + 0.3; } else { halt(); at = 0; next = 0; want = false; onEnded(); } }
  }
  function run() {
    if (!want || !piece || timer) return;
    if (!ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) { onError(); return; }
      ctx = new Ctx();
      out = ctx.createGain();
      out.gain.value = quiet ? 0 : level;
      out.connect(ctx.destination);
      room = makeRoom(ctx, out);
    }
    ctx.resume().catch(() => {});
    began = ctx.currentTime + 0.1 - at;
    next = piece.notes.findIndex((n) => n.at >= at);
    if (next < 0) next = piece.notes.length;
    timer = setInterval(feed, 120);
    feed();
  }
  function halt() {
    clearInterval(timer);
    timer = 0;
    for (const s of sounding) try { s.osc.stop(); } catch (_) { /* it had stopped */ }
    sounding = [];
  }
  const reel = {
    loop: false,
    get playing() { return !!timer; },
    get seconds() { return piece ? piece.seconds : 0; },
    open(url) {
      const mine = ++ask;
      halt(); piece = null; at = 0;
      fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then((buf) => { const m = readMidi(buf); if (!m.notes.length) throw new Error('no notes'); if (mine === ask) { piece = m; run(); } })
        .catch(() => { if (mine === ask) onError(); });
    },
    play() { want = true; run(); },
    pause() { want = false; if (timer) { at = Math.max(0, ctx.currentTime - began); halt(); } },
    stop() { ask++; want = false; halt(); piece = null; at = 0; },
    volume(v, muted) { level = v * 1.6; quiet = muted; setLevel(); },
  };
  return reel;
}
