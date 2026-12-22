/**
 * world.js — THE WORD OF PTAH (v0.51, planet faces — staged by gemini)
 *
 * The Outer world on the glass, as the survey instrument sees it.
 * One living body beside the smaller Core. Each of the eight traits
 * (stone, water, grain, song, salt, shade, flight, stillness) is legible
 * without a legend; a change of 16 in any single trait is visibly distinct.
 * As Bray-Curtis likeness rises, the Outer world visibly takes on the Core's
 * rigid brass-and-grid look.
 *
 * v0.51 addition: each civilization seed draws a Planet Face (body palette,
 * observatory sky, 0-3 orbiting companion moons, subtle optional ring,
 * opening-brief oddity, and place-name) via ./face.js. No new player buttons.
 *
 * Exports:
 *   mountWorld(el, theme) -> {
 *     set(world, core, { life, seed, face }),
 *     face(),
 *     pulse(word),
 *     resize(),
 *     dispose(),
 *     renderNow(timeSec),
 *     likeness(),
 *     renderer,   // 'webgl' | 'canvas2d'
 *     fallback,   // boolean
 *   }
 *   TRAIT_NAMES
 *   BODY_KINDS
 *   faceFor
 *   computeLikeness(a, b)
 */
import * as THREE from './vendor/three.module.min.js';
import { BODY_KINDS, faceFor, hashSeed } from './face.js';

export { BODY_KINDS, faceFor };

export const TRAIT_NAMES = Object.freeze([
  'stone',
  'water',
  'grain',
  'song',
  'salt',
  'shade',
  'flight',
  'stillness',
]);

/** Integer Bray-Curtis likeness in permille (0..1000), per AGENTS.md. */
export function computeLikeness(a, b) {
  let num = 0;
  let den = 0;
  for (let i = 0; i < 8; i++) {
    const ai = clampByte(a[i]);
    const bi = clampByte(b[i]);
    num += ai >= bi ? ai - bi : bi - ai;
    den += ai + bi;
  }
  if (den === 0) return 1000;
  return 1000 - Math.floor((1000 * num) / den);
}

function clampByte(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  if (n <= 0) return 0;
  if (n >= 255) return 255;
  return Math.round(n);
}

function normalizeTraits(input, fallbackArr) {
  if (!input) return fallbackArr.slice();
  if (Array.isArray(input) || ArrayBuffer.isView(input)) {
    const out = new Array(8);
    for (let i = 0; i < 8; i++) out[i] = clampByte(input[i]);
    return out;
  }
  if (typeof input === 'object') {
    if (Array.isArray(input.traits)) return normalizeTraits(input.traits, fallbackArr);
    const out = new Array(8);
    for (let i = 0; i < 8; i++) out[i] = clampByte(input[TRAIT_NAMES[i]]);
    return out;
  }
  return fallbackArr.slice();
}

function normalizeWord(word) {
  const w = String(word || '').trim().toLowerCase().replace(/^(a|the)\s+/, '');
  if (w === 'warmth' || w === 'bend' || w === 'mending' || w === 'heir' || w === 'training') return w;
  return 'warmth';
}

const GOVERNOR_TINTS = Object.freeze({
  plates:    { reticle: 0x2c3f59, tether: 0x8ea4bf, hex: '#8ea4bf' }, // quiet cool slate
  garden:    { reticle: 0x2a453c, tether: 0x88b099, hex: '#88b099' }, // quiet warm sage
  threshold: { reticle: 0x4b3f2f, tether: 0xc8b282, hex: '#c8b282' }, // quiet parchment amber
});

/** Deterministic integer xorshift32 PRNG. */
function makeRng(seed) {
  let s = (Number(seed) >>> 0) || 0x50544148;
  return () => {
    s ^= (s << 13) >>> 0;
    s ^= s >>> 17;
    s ^= (s << 5) >>> 0;
    return (s >>> 0) / 4294967296;
  };
}

/** Deterministic 3D trigonometric pseudo-noise on unit sphere (smooth, continuous). */
function sphereNoise(x, y, z, seedPhase) {
  const a = Math.sin(x * 3.7 + y * 2.3 + seedPhase) * Math.cos(z * 4.1 - x * 1.9);
  const b = Math.sin(y * 6.1 - z * 5.3 + seedPhase * 1.7) * Math.cos(x * 5.7 + y * 3.1);
  const c = Math.sin((x + y + z) * 9.3 - seedPhase * 0.6);
  return 0.55 * a + 0.30 * b + 0.15 * c;
}

/** The ground: gemini's slow hills, with ridges and small roughness on top, so that coming closer shows something new. */
function groundNoise(x, y, z, seedPhase) {
  const hills = sphereNoise(x, y, z, seedPhase), small = sphereNoise(x * 3.1 + 5, y * 3.1 - 2, z * 3.1 + 1, seedPhase * 1.3), tiny = sphereNoise(x * 8.7, y * 8.7 + 3, z * 8.7, seedPhase * 0.7);
  const ridge = 1 - Math.abs(sphereNoise(x * 1.9 - 4, y * 1.9, z * 1.9 + 7, seedPhase * 2.1)) * 2;
  return hills * 0.78 + small * 0.17 + tiny * 0.06 + Math.max(0, ridge - 0.45) * 0.34;
}
/**
 * How near the Core's look this world has come, 0 to 1. Worlds in this game begin between 440 and 560 in a thousand like us, so that is
 * where the look begins too: on the first visit a world should look like nobody but itself.
 */
function nearness(permille) { return Math.max(0, Math.min(1, (permille - 540) / 380)); }

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerpRgb(c1, c2, t) {
  return [
    lerp(c1[0], c2[0], t),
    lerp(c1[1], c2[1], t),
    lerp(c1[2], c2[2], t),
  ];
}

const DEFAULT_WORLD = [120, 120, 110, 90, 70, 95, 85, 110];
const DEFAULT_CORE = [160, 80, 70, 60, 140, 60, 50, 190];

const DEFAULT_THEME = {
  seed: 0x50544148,
  bgTop: '#070b14',
  bgBottom: '#101829',
  brass: '#d8b46a',
  coreGold: '#e5c176',
  coreSlate: '#4c5e78',
  reticle: '#314563',
  deterministic: false,
  force2D: false,
};

/**
 * Mount the survey instrument view into `el`.
 */
export function mountWorld(el, themeInput = {}) {
  if (!el) throw new Error('mountWorld: container element is required');
  const theme = { ...DEFAULT_THEME, ...themeInput };

  let worldVec = DEFAULT_WORLD.slice();
  let coreVec = DEFAULT_CORE.slice();
  let currentLikeness = computeLikeness(worldVec, coreVec);
  let activeFace = theme.face || faceFor(theme.seed);

  // Pulse state: { word, startedAt, duration, active }
  const pulseState = { word: null, startedAt: 0, duration: 1.8, progress: 0, active: false };

  let simTime = 0;
  let disposed = false;
  let rafId = 0;
  let lastWallMs = 0;

  // Try WebGL first unless force2D is explicitly set.
  let backend = null;
  let isFallback = false;
  let rendererName = 'webgl';

  if (!theme.force2D) {
    try {
      backend = createWebGLBackend(el, theme, activeFace);
    } catch {
      backend = null;
    }
  }
  if (!backend) {
    isFallback = true;
    rendererName = 'canvas2d';
    backend = createCanvas2DBackend(el, theme, activeFace);
  }

  function applyState() {
    currentLikeness = computeLikeness(worldVec, coreVec);
    backend.update(worldVec, coreVec, currentLikeness, pulseState, simTime);
  }

  function renderFrame(tSec) {
    if (disposed) return;
    if (typeof tSec === 'number') {
      simTime = tSec;
      if (pulseState.active) {
        const p = (simTime - pulseState.startedAt) / pulseState.duration;
        if (p >= 1) {
          pulseState.active = false;
          pulseState.progress = 0;
        } else {
          pulseState.progress = Math.max(0, p);
        }
      }
    }
    backend.render(worldVec, coreVec, currentLikeness, pulseState, simTime);
  }

  function tick(nowMs) {
    if (disposed) return;
    if (!lastWallMs) lastWallMs = nowMs;
    const dt = Math.min(0.05, Math.max(0, (nowMs - lastWallMs) / 1000));
    lastWallMs = nowMs;
    simTime += dt;
    if (pulseState.active) {
      const p = (simTime - pulseState.startedAt) / pulseState.duration;
      if (p >= 1) {
        pulseState.active = false;
        pulseState.progress = 0;
      } else {
        pulseState.progress = Math.max(0, p);
      }
    }
    backend.render(worldVec, coreVec, currentLikeness, pulseState, simTime);
    rafId = globalThis.requestAnimationFrame(tick);
  }

  applyState();
  renderFrame(0);
  if (!theme.deterministic && typeof globalThis.requestAnimationFrame === 'function') {
    rafId = globalThis.requestAnimationFrame(tick);
  }

  const api = {
    renderer: rendererName,
    fallback: isFallback,
    /** life: 0..1000 night lights; seed/face: v0.51 planet face; governor/training/inRoom: H7/H8 décor cues (no new buttons). */
    set(world, core, { life, seed, face, governor, training, inRoom } = {}) {
      if (face && face !== activeFace) {
        activeFace = face;
        if (backend.setFace) backend.setFace(activeFace);
      } else if (seed !== undefined && String(seed) !== activeFace.seed) {
        activeFace = faceFor(seed);
        if (backend.setFace) backend.setFace(activeFace);
      }
      if (governor !== undefined && backend.setGovernor) backend.setGovernor(governor);
      if (training !== undefined && backend.setTraining) backend.setTraining(!!training);
      if (inRoom !== undefined && backend.setInRoom) backend.setInRoom(!!inRoom);
      if (life !== undefined && backend.life) backend.life(life / 1000);
      if (world !== undefined) worldVec = normalizeTraits(world, worldVec);
      if (core !== undefined) coreVec = normalizeTraits(core, coreVec);
      applyState();
      renderFrame(simTime);
      return currentLikeness;
    },
    face() {
      return activeFace;
    },
    pulse(word, opts = {}) {
      pulseState.word = normalizeWord(word);
      pulseState.duration = typeof opts.duration === 'number' ? opts.duration : 1.8;
      const initialProgress = typeof opts.progress === 'number' ? opts.progress : 0.0;
      pulseState.startedAt = simTime - initialProgress * pulseState.duration;
      pulseState.progress = initialProgress;
      pulseState.active = initialProgress < 1;
      backend.render(worldVec, coreVec, currentLikeness, pulseState, simTime);
    },
    resize() {
      if (disposed) return;
      backend.resize();
      renderFrame(simTime);
    },
    look: backend.look || null,
    renderNow(tSec = simTime) {
      renderFrame(tSec);
    },
    likeness() {
      return currentLikeness;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (rafId && typeof globalThis.cancelAnimationFrame === 'function') {
        globalThis.cancelAnimationFrame(rafId);
      }
      backend.dispose();
    },
  };

  return api;
}

/* ==========================================================================
 * Three.js WebGL Backend
 * ========================================================================== */
function createWebGLBackend(el, theme, initialFace) {
  let activeFace = initialFace || faceFor(theme.seed);
  const rng = makeRng(hashSeed(theme.seed));
  const seedPhase = rng() * Math.PI * 2;

  const width = Math.max(320, el.clientWidth || 960);
  const height = Math.max(200, el.clientHeight || 540);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: 'default',
  });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  el.innerHTML = '';
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(theme.bgTop);

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
  camera.position.set(0.15, 1.05, 8.8);
  camera.lookAt(0.15, 0, 0);

  // Studio observatory lighting
  const hemi = new THREE.HemisphereLight(0xa8c5f0, 0x161d2e, 0.42);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight(0xfff1d6, 3.1);
  keyLight.position.set(6.4, 2.6, 2.1);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x63a6ff, 0.35);
  rimLight.position.set(-6.0, -2.5, -4.5);
  scene.add(rimLight);
  const pulseLight = new THREE.PointLight(0xffb85c, 0, 12);
  pulseLight.position.set(-1.35, 0.4, 2.8);
  scene.add(pulseLight);

  // Subtle observatory starfield & engraved brass reticle backdrop
  const bgGroup = new THREE.Group();
  scene.add(bgGroup);
  const starGeo = new THREE.BufferGeometry();
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (rng() - 0.5) * 28;
    starPos[i * 3 + 1] = (rng() - 0.5) * 16;
    starPos[i * 3 + 2] = -6 - rng() * 10;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0x8ea9d6, size: 0.055, transparent: true, opacity: 0.65 });
  bgGroup.add(new THREE.Points(starGeo, starMat));

  // Engraved instrument reticle behind the Outer world
  const reticleMat = new THREE.MeshBasicMaterial({ color: 0x2c4263, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
  const reticleRing1 = new THREE.Mesh(new THREE.RingGeometry(2.75, 2.78, 96), reticleMat);
  reticleRing1.position.set(-1.25, 0, -1.6);
  bgGroup.add(reticleRing1);
  const reticleRing2 = new THREE.Mesh(new THREE.RingGeometry(3.25, 3.27, 96), reticleMat);
  reticleRing2.position.set(-1.25, 0, -1.6);
  bgGroup.add(reticleRing2);

  // ========================================================================
  // OUTER WORLD GROUP (left-of-center, focal living body)
  // ========================================================================
  const outerRoot = new THREE.Group(), turned = new THREE.Group();
  turned.position.set(-1.25, 0, 0);       // what the hand turns; inside it the world goes on turning by itself
  turned.add(outerRoot);
  scene.add(turned);
  const look = { zoom: 0, whole: 0, held: false, vx: 0, vy: 0 }, seen = { zoom: 0, whole: 0 };
  const CENTRE = new THREE.Vector3(-1.25, 0, 0), AFAR = [new THREE.Vector3(0.15, 1.05, 8.8), new THREE.Vector3(0.15, 0, 0)], WHOLE = [new THREE.Vector3(-1.25, 0.75, 8.2), CENTRE], CLOSE = new THREE.Vector3(-1.25, 0.2, 3.35);
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), step = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ACROSS = new THREE.Vector3(1, 0, 0);
  let spun = 0, lastT = 0;
  function turnBy(x, y) {
    turned.quaternion.premultiply(step.setFromAxisAngle(UP, x)).premultiply(step.setFromAxisAngle(ACROSS, y)).normalize();
  }
  function stand() {
    const ease = theme.deterministic ? 1 : 0.16;
    for (const k of ['zoom', 'whole']) seen[k] += (look[k] - seen[k]) * ease;
    eye.lerpVectors(AFAR[0], WHOLE[0], seen.whole);
    aim.lerpVectors(AFAR[1], WHOLE[1], seen.whole);
    if (seen.zoom >= 0) { eye.lerp(CLOSE, seen.zoom); aim.lerp(CENTRE, Math.min(1, seen.zoom * 1.6)); } else eye.addScaledVector(eye.clone().sub(aim), -seen.zoom);
    camera.position.copy(eye);
    camera.lookAt(aim);
    if (!look.held && (look.vx || look.vy)) { turnBy(look.vx, look.vy); look.vx *= 0.94; look.vy *= 0.94; if (Math.abs(look.vx) + Math.abs(look.vy) < 1e-4) look.vx = look.vy = 0; }
  }

  // 1) STONE + base terrain sphere (subdivided icosahedron with vertex colors)
  const terrainGeo = new THREE.IcosahedronGeometry(1.72, 30);
  const posAttr = terrainGeo.attributes.position;
  const vertCount = posAttr.count;
  const baseUnitDirs = new Float32Array(vertCount * 3);
  const baseNoises = new Float32Array(vertCount);
  const colors = new Float32Array(vertCount * 3);
  for (let i = 0; i < vertCount; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    const len = Math.hypot(vx, vy, vz) || 1;
    const nx = vx / len;
    const ny = vy / len;
    const nz = vz / len;
    baseUnitDirs[i * 3] = nx;
    baseUnitDirs[i * 3 + 1] = ny;
    baseUnitDirs[i * 3 + 2] = nz;
    baseNoises[i] = groundNoise(nx, ny, nz, seedPhase);
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.04,
  });
  // Corners that stand at the same point share one normal, or every small triangle would show.
  const cornerOf = new Int32Array(vertCount), corners = new Map();
  for (let i = 0; i < vertCount; i++) {
    const key = Math.round(baseUnitDirs[i * 3] * 5000 + 5000) * 1e8 + Math.round(baseUnitDirs[i * 3 + 1] * 5000 + 5000) * 1e4 + Math.round(baseUnitDirs[i * 3 + 2] * 5000 + 5000);
    if (!corners.has(key)) corners.set(key, corners.size);
    cornerOf[i] = corners.get(key);
  }
  const cornerNormals = new Float32Array(corners.size * 3);
  function smoothNormals() {
    terrainGeo.computeVertexNormals();
    const n = terrainGeo.attributes.normal.array;
    cornerNormals.fill(0);
    for (let i = 0; i < vertCount; i++) for (let k = 0; k < 3; k++) cornerNormals[cornerOf[i] * 3 + k] += n[i * 3 + k];
    for (let i = 0; i < vertCount; i++) {
      const c = cornerOf[i] * 3, l = Math.hypot(cornerNormals[c], cornerNormals[c + 1], cornerNormals[c + 2]) || 1;
      for (let k = 0; k < 3; k++) n[i * 3 + k] = cornerNormals[c + k] / l;
    }
    terrainGeo.attributes.normal.needsUpdate = true;
  }
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  outerRoot.add(terrainMesh);

  // 2) WATER — translucent specular ocean shell whose radius rises with `water`
  const waterGeo = new THREE.SphereGeometry(1.72, 128, 96);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e8ec9,
    emissive: 0x07273b,
    emissiveIntensity: 0.35,
    roughness: 0.16,
    metalness: 0.12,
    transparent: true,
    opacity: 0.72,
    clearcoat: 0.85,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  outerRoot.add(waterMesh);

  // 3) GRAIN — instanced living botanical tufts & stalks anchored on land ridges
  const GRAIN_MAX = 2200;
  const grainGeo = new THREE.ConeGeometry(0.02, 0.085, 5);
  grainGeo.translate(0, 0.035, 0);
  const grainMat = new THREE.MeshStandardMaterial({
    color: 0xc2d85a,
    emissive: 0x2b3e0d,
    emissiveIntensity: 0.32,
    roughness: 0.65,
  });
  const grainInst = new THREE.InstancedMesh(grainGeo, grainMat, GRAIN_MAX);
  const grainAnchors = [];
  for (let i = 0; i < GRAIN_MAX; i++) {
    const u = rng();
    const v = rng();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1) * 0.78 + 0.34; // favor temperate/equatorial bands
    const dir = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    ).normalize();
    grainAnchors.push({ dir, n: groundNoise(dir.x, dir.y, dir.z, seedPhase), tilt: (rng() - 0.5) * 0.35 });
  }
  outerRoot.add(grainInst);

  // 4) SONG — three undulating concentric harmonic wave rings around the Outer world
  const songGroup = new THREE.Group();
  outerRoot.add(songGroup);
  const songRings = [];
  const SONG_SEGS = 128;
  for (let r = 0; r < 3; r++) {
    const pts = new Float32Array((SONG_SEGS + 1) * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({
      color: r === 0 ? 0xffb357 : r === 1 ? 0xd07cff : 0x6ae8ff,
      transparent: true,
      opacity: 0.85,
    });
    const line = new THREE.Line(geo, mat);
    line.rotation.x = 1.05 + r * 0.32;
    line.rotation.y = r * 0.7;
    songGroup.add(line);
    songRings.push({ line, geo, mat, baseR: 2.08 + r * 0.24, freq: 5 + r * 3, phase: r * 1.4 });
  }

  // 5) SALT — crystalline evaporite spires & bright shoreline prisms
  const SALT_MAX = 700;
  const saltGeo = new THREE.OctahedronGeometry(0.026, 0);
  saltGeo.scale(0.65, 1.9, 0.65);
  const saltMat = new THREE.MeshStandardMaterial({
    color: 0xf4fbff,
    emissive: 0x8bcbe6,
    emissiveIntensity: 0.38,
    roughness: 0.18,
    metalness: 0.35,
  });
  const saltInst = new THREE.InstancedMesh(saltGeo, saltMat, SALT_MAX);
  const saltAnchors = [];
  for (let i = 0; i < SALT_MAX; i++) {
    const theta = rng() * Math.PI * 2;
    const y = (rng() - 0.5) * 1.95;
    const rad = Math.sqrt(Math.max(0.04, 1 - Math.min(0.96, y * y * 0.25)));
    const dir = new THREE.Vector3(Math.cos(theta) * rad, y * 0.5, Math.sin(theta) * rad).normalize();
    saltAnchors.push({ dir, n: groundNoise(dir.x, dir.y, dir.z, seedPhase), spin: rng() * Math.PI });
  }
  outerRoot.add(saltInst);

  // 6) SHADE — atmospheric twilight penumbra & offset dark-limb veil (no centred X)
  const shadeGroup = new THREE.Group();
  outerRoot.add(shadeGroup);
  const shadeShellMat = new THREE.MeshBasicMaterial({
    color: 0x101433,
    transparent: true,
    opacity: 0.22,
    side: THREE.BackSide,
  });
  const shadeShell = new THREE.Mesh(new THREE.SphereGeometry(2.06, 32, 24), shadeShellMat);
  shadeGroup.add(shadeShell);

  const shadeTerminatorMat = new THREE.MeshBasicMaterial({
    color: 0x0b0f29,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  // Half-sphere dusk veil offset toward the shadowed limb — never crosses center as an X
  const shadeTerminator = new THREE.Mesh(
    new THREE.SphereGeometry(1.90, 64, 48),
    shadeTerminatorMat
  );
  {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 256; c.height = 1;
    const fade = g.createLinearGradient(0, 0, 256, 0);
    for (let i = 0; i <= 16; i++) { const v = Math.round(255 * Math.sin((i / 16) * Math.PI) ** 2); fade.addColorStop(i / 16, 'rgb(' + v + ',' + v + ',' + v + ')'); }
    g.fillStyle = fade; g.fillRect(0, 0, 256, 1);
    shadeTerminatorMat.alphaMap = new THREE.CanvasTexture(c);
  }
  shadeGroup.add(shadeTerminator);

  const shadeHaloMat = new THREE.MeshBasicMaterial({
    color: 0x1c214a,
    transparent: true,
    opacity: 0.30,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shadeHalo = new THREE.Mesh(new THREE.RingGeometry(1.94, 2.28, 64), shadeHaloMat);
  shadeHalo.position.set(-0.18, 0, -0.45);
  shadeGroup.add(shadeHalo);

  // 7) FLIGHT — instanced orbiting murmuration of winged silhouettes
  const FLIGHT_MAX = 72;
  const wingShape = new THREE.BufferGeometry();
  const wingVerts = new Float32Array([
    0, 0, 0.14,     -0.13, 0.02, -0.07,   0, 0, -0.02,
    0, 0, 0.14,      0, 0, -0.02,          0.13, 0.02, -0.07,
  ]);
  wingShape.setAttribute('position', new THREE.BufferAttribute(wingVerts, 3));
  wingShape.computeVertexNormals();
  const flightMat = new THREE.MeshBasicMaterial({
    color: 0xfff0c2,
    side: THREE.DoubleSide,
  });
  const flightInst = new THREE.InstancedMesh(wingShape, flightMat, FLIGHT_MAX);
  const flightData = [];
  for (let i = 0; i < FLIGHT_MAX; i++) {
    flightData.push({
      radius: 2.18 + rng() * 0.72,
      inclination: (rng() - 0.5) * 1.5,
      ascNode: rng() * Math.PI * 2,
      phase: rng() * Math.PI * 2,
      speed: 0.35 + rng() * 0.45,
      scale: 0.75 + rng() * 0.65,
    });
  }
  outerRoot.add(flightInst);

  // 8) STILLNESS — calm glassy zenith mirror-halo + vertical plumb-line spire
  const stillnessGroup = new THREE.Group();
  outerRoot.add(stillnessGroup);
  const stillHaloMat = new THREE.MeshBasicMaterial({
    color: 0xd9e8ff,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  });
  const stillHalo = new THREE.Mesh(new THREE.RingGeometry(2.38, 2.54, 72), stillHaloMat);
  stillHalo.rotation.x = Math.PI / 2;
  stillnessGroup.add(stillHalo);

  const plumbGeo = new THREE.CylinderGeometry(0.016, 0.016, 5.2, 8);
  const plumbMat = new THREE.MeshBasicMaterial({ color: 0xe6f0ff, transparent: true, opacity: 0.5 });
  const plumbLine = new THREE.Mesh(plumbGeo, plumbMat);
  stillnessGroup.add(plumbLine);

  // LIKENESS OVERLAY ON OUTER WORLD: Core brass geodesic cage & meridian rings
  const coreCageMat = new THREE.MeshBasicMaterial({
    color: 0xe5c176,
    wireframe: true,
    transparent: true,
    opacity: 0.0,
  });
  const coreCage = new THREE.Mesh(new THREE.IcosahedronGeometry(1.90, 2), coreCageMat);
  outerRoot.add(coreCage);

  const coreCollarMat = new THREE.MeshStandardMaterial({
    color: 0xdcb464,
    emissive: 0x4a3610,
    metalness: 0.85,
    roughness: 0.22,
    transparent: true,
    opacity: 0.0,
  });
  const coreCollar = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.032, 12, 64), coreCollarMat);
  coreCollar.rotation.x = Math.PI / 2.3;
  outerRoot.add(coreCollar);

  // PULSE FX MESHES — Warmth is a crisp thin ring + hairline echo
  const pulseRingMat = new THREE.MeshBasicMaterial({
    color: 0xffb347,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const pulseRing = new THREE.Mesh(new THREE.RingGeometry(1.90, 1.955, 72), pulseRingMat);
  outerRoot.add(pulseRing);

  const pulseRingOuterMat = new THREE.MeshBasicMaterial({
    color: 0xffd28a,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const pulseRingOuter = new THREE.Mesh(new THREE.RingGeometry(2.14, 2.165, 72), pulseRingOuterMat);
  outerRoot.add(pulseRingOuter);

  const pulseEchoMat = new THREE.MeshBasicMaterial({
    color: 0xf4d078,
    wireframe: true,
    transparent: true,
    opacity: 0,
  });
  const pulseEcho = new THREE.Mesh(new THREE.OctahedronGeometry(1.3, 1), pulseEchoMat);
  outerRoot.add(pulseEcho);

  // ========================================================================
  // CORE BODY (smaller companion on the right, geometric brass-and-slate
  // with a luminous emitter facet seated cleanly underneath the brass gimbals)
  // ========================================================================
  const coreRoot = new THREE.Group();
  coreRoot.position.set(2.55, 0.22, -0.35);
  scene.add(coreRoot);

  const coreBodyMat = new THREE.MeshStandardMaterial({
    color: 0x5c7291,
    emissive: 0x1b2433,
    metalness: 0.72,
    roughness: 0.25,
    flatShading: true,
  });
  const coreBody = new THREE.Mesh(new THREE.OctahedronGeometry(0.74, 1), coreBodyMat);
  coreRoot.add(coreBody);

  // Luminous emitter facet seated under the brass gimbal rings (Claudia's mobile-emitter motif)
  const emitterMat = new THREE.MeshStandardMaterial({
    color: 0xcff6ff,
    emissive: 0x62d9ff,
    emissiveIntensity: 1.35,
    metalness: 0.15,
    roughness: 0.12,
    flatShading: true,
  });
  const emitterFacet = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), emitterMat);
  emitterFacet.scale.set(1.0, 1.35, 0.42);
  emitterFacet.position.set(0, 0.02, 0.66);
  coreRoot.add(emitterFacet);

  const emitterBezelMat = new THREE.MeshStandardMaterial({
    color: 0xd8b46a,
    emissive: 0x3b2a0b,
    metalness: 0.9,
    roughness: 0.2,
  });
  const emitterBezel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 8, 6), emitterBezelMat);
  emitterBezel.scale.set(1.0, 1.32, 1.0);
  emitterBezel.position.set(0, 0.02, 0.67);
  coreRoot.add(emitterBezel);

  const coreWireMat = new THREE.MeshBasicMaterial({
    color: 0xe5c176,
    wireframe: true,
    transparent: true,
    opacity: 0.65,
  });
  coreRoot.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.78, 1), coreWireMat));

  const gimbalMat = new THREE.MeshStandardMaterial({
    color: 0xd8b46a,
    metalness: 0.85,
    roughness: 0.22,
  });
  const gimbal1 = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.022, 10, 56), gimbalMat);
  gimbal1.rotation.x = Math.PI / 2.2;
  coreRoot.add(gimbal1);
  const gimbal2 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.016, 10, 56), gimbalMat);
  gimbal2.rotation.y = Math.PI / 3;
  coreRoot.add(gimbal2);

  const air = new THREE.Mesh(new THREE.SphereGeometry(2.0, 64, 48), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { tint: { value: new THREE.Color(0x5fa8e8) } },
    vertexShader: 'varying vec3 n; varying vec3 e; void main() { n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); e = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 tint; varying vec3 n; varying vec3 e; void main() { gl_FragColor = vec4(tint, pow(clamp(-dot(n, e) * 1.7, 0.0, 1.0), 2.6) * 0.85); }',
  }));
  outerRoot.add(air);

  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 320; cloudCanvas.height = 160;
  const cloudCtx = cloudCanvas.getContext('2d'), cloudPix = cloudCtx.createImageData(320, 160);
  for (let y = 0; y < 160; y++) for (let x = 0; x < 320; x++) {
    const la = (y / 159) * Math.PI, lo = (x / 320) * Math.PI * 2, cx = Math.sin(la) * Math.cos(lo), cy = Math.cos(la), cz = Math.sin(la) * Math.sin(lo);
    const v = sphereNoise(cx * 1.6, cy * 3.4, cz * 1.6, seedPhase + 4) * 0.6 + sphereNoise(cx * 4.2, cy * 7.5, cz * 4.2, seedPhase + 9) * 0.3 + sphereNoise(cx * 10, cy * 15, cz * 10, seedPhase) * 0.14;
    const i = (y * 320 + x) * 4;
    cloudPix.data[i] = cloudPix.data[i + 1] = cloudPix.data[i + 2] = 255;
    cloudPix.data[i + 3] = Math.max(0, Math.min(1, (v - 0.12) * 2.6)) * 255;
  }
  cloudCtx.putImageData(cloudPix, 0, 0);
  const cloudTex = new THREE.CanvasTexture(cloudCanvas);
  cloudTex.wrapS = THREE.RepeatWrapping;
  const cloudMat = new THREE.MeshStandardMaterial({ map: cloudTex, transparent: true, depthWrite: false, roughness: 1, opacity: 0.5 });
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.93, 64, 48), cloudMat);
  outerRoot.add(clouds);

  // One light for every few of them. They show where it is night, and there are as many as there is life.
  const LIGHTS = 420, lightPos = new Float32Array(LIGHTS * 3), lightNoise = [];
  for (let i = 0, tries = 0; i < LIGHTS && tries < 20000; tries++) {
    const z = rng() * 1.7 - 0.85, a = rng() * Math.PI * 2, f = Math.sqrt(1 - z * z), d = [Math.cos(a) * f, z, Math.sin(a) * f];
    const n = groundNoise(d[0], d[1], d[2], seedPhase);
    if (n < 0.02 || sphereNoise(d[0] * 6, d[1] * 6, d[2] * 6, seedPhase + 2) < 0.05) continue;
    lightPos.set(d, i * 3); lightNoise.push(n); i++;
  }
  const lightGeo = new THREE.BufferGeometry();
  lightGeo.setAttribute('position', new THREE.BufferAttribute(lightPos, 3));
  const lights = new THREE.Points(lightGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { sun: { value: new THREE.Vector3(6.4, 2.6, 2.1).normalize() }, size: { value: 1 } },
    vertexShader: 'uniform vec3 sun; uniform float size; varying float night; void main() { vec3 d = normalize(position); vec3 w = normalize(mat3(modelMatrix) * d); night = smoothstep(0.16, -0.1, dot(w, sun)); vec4 p = modelViewMatrix * vec4(d * 1.80, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = size / -p.z; }',
    fragmentShader: 'varying float night; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 1.8); gl_FragColor = vec4(1.0, 0.78, 0.42, a * night); }',
  }));
  outerRoot.add(lights);
  let life = 1;

  // Survey tether arc connecting Core and Outer world (intensifies with likeness)
  const tetherPts = [];
  for (let i = 0; i <= 32; i++) {
    const f = i / 32;
    const x = lerp(-1.25, 2.55, f);
    const y = lerp(0, 0.22, f) + Math.sin(f * Math.PI) * 0.45;
    const z = lerp(0, -0.35, f);
    tetherPts.push(new THREE.Vector3(x, y, z));
  }
  const tetherGeo = new THREE.BufferGeometry().setFromPoints(tetherPts);
  const tetherMat = new THREE.LineBasicMaterial({ color: 0xd8b46a, transparent: true, opacity: 0.25 });
  const tetherLine = new THREE.Line(tetherGeo, tetherMat);
  scene.add(tetherLine);

  // v0.51 Planet Face décor: optional subtle dust/ice ring + 0..3 orbiting companion moons + H7 governor/training décor
  const faceRingGroup = new THREE.Group();
  outerRoot.add(faceRingGroup);
  const moonGroup = new THREE.Group();
  turned.add(moonGroup);
  const moonEntries = [];
  let activeGovernor = null;
  let trainingMode = false;
  let conferenceMode = false;
  let arrivalEase = 1;

  const trainRingMat = new THREE.MeshBasicMaterial({
    color: 0x7ec8f2,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const trainRing = new THREE.Mesh(new THREE.RingGeometry(2.30, 2.36, 72), trainRingMat);
  trainRing.rotation.x = Math.PI / 2.2;
  outerRoot.add(trainRing);

  function applyGovernorTint() {
    const gt = activeGovernor && GOVERNOR_TINTS[String(activeGovernor).toLowerCase()];
    if (gt) {
      reticleMat.color.setHex(gt.reticle);
      tetherMat.color.setHex(gt.tether);
    } else {
      reticleMat.color.setHex(activeFace.sky.reticleTint);
      tetherMat.color.setHex(0xd8b46a);
    }
  }

  function clearGroup(grp) {
    while (grp.children.length > 0) {
      const ch = grp.children[grp.children.length - 1];
      grp.remove(ch);
      if (ch.geometry) ch.geometry.dispose();
      if (ch.material) {
        if (Array.isArray(ch.material)) ch.material.forEach((m) => m.dispose());
        else ch.material.dispose();
      }
    }
  }

  function reseedTerrain(seedHash) {
    const phase = ((seedHash >>> 0) % 628318) / 100000;
    for (let i = 0; i < vertCount; i++) {
      baseNoises[i] = groundNoise(
        baseUnitDirs[i * 3],
        baseUnitDirs[i * 3 + 1],
        baseUnitDirs[i * 3 + 2],
        phase
      );
    }
    for (let i = 0; i < grainAnchors.length; i++) {
      const d = grainAnchors[i].dir;
      grainAnchors[i].n = groundNoise(d.x, d.y, d.z, phase);
    }
    for (let i = 0; i < saltAnchors.length; i++) {
      const d = saltAnchors[i].dir;
      saltAnchors[i].n = groundNoise(d.x, d.y, d.z, phase);
    }
  }

  function applyFaceToScene(face) {
    const prevHash = activeFace && activeFace.seedHash;
    activeFace = face;
    if (face.seedHash !== prevHash) {
      reseedTerrain(face.seedHash);
      if (!theme.deterministic) arrivalEase = 0; // gentle 0.4s episode arrival ease
    }
    scene.background.setHex(face.sky.topInt);
    starMat.color.setHex(face.sky.starTint);
    applyGovernorTint();
    keyLight.color.setHex(face.sky.keyTint);
    rimLight.color.setHex(face.sky.rimTint);
    cloudMat.color.setHex(face.globe.cloudTintInt);

    // Optional subtle planetary ring (orbit décor only)
    clearGroup(faceRingGroup);
    if (face.globe.ring) {
      const rg = face.globe.ring;
      const rGeo = new THREE.RingGeometry(rg.inner, rg.outer, 96);
      const rMat = new THREE.MeshBasicMaterial({
        color: rg.colorInt,
        transparent: true,
        opacity: rg.opacity,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.rotation.x = rg.tiltX;
      rMesh.rotation.z = rg.tiltZ;
      faceRingGroup.add(rMesh);
    }

    // 0..3 companion moons (orbit décor only)
    clearGroup(moonGroup);
    moonEntries.length = 0;
    for (const m of face.moons) {
      const holder = new THREE.Group();
      const mGeo = new THREE.SphereGeometry(m.radius, 24, 18);
      const mMat = new THREE.MeshStandardMaterial({
        color: m.colorInt,
        roughness: 0.86,
        metalness: 0.05,
      });
      const mMesh = new THREE.Mesh(mGeo, mMat);
      holder.add(mMesh);
      if (m.hasRing) {
        const mrGeo = new THREE.RingGeometry(m.radius * 1.45, m.radius * 1.85, 36);
        const mrMat = new THREE.MeshBasicMaterial({
          color: m.colorInt,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const mrMesh = new THREE.Mesh(mrGeo, mrMat);
        mrMesh.rotation.x = 1.25;
        holder.add(mrMesh);
      }
      moonGroup.add(holder);
      moonEntries.push({ holder, spec: m });
    }
  }
  applyFaceToScene(activeFace);

  // Reusable math helpers
  const dummy = new THREE.Object3D();
  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpQuat = new THREE.Quaternion();
  const tmpPos = new THREE.Vector3();

  // Cached state
  let lastLikeT = 0;

  function updateGeometryFromTraits(w, c, likePermille) {
    const stone = w[0] / 255;
    const water = w[1] / 255;
    const grain = w[2] / 255;
    const song = w[3] / 255;
    const salt = w[4] / 255;
    const shade = w[5] / 255;
    const flight = w[6] / 255;
    const stillness = w[7] / 255;

    const likeT = nearness(likePermille);
    lastLikeT = likeT;

    // 1) Update terrain vertices (stone relief + likeness quantization toward Core geometry)
    const pArr = terrainGeo.attributes.position.array;
    const cArr = terrainGeo.attributes.color.array;
    const reliefAmp = (0.09 + stone * 0.27) * (1 - likeT * 0.58), sea = -0.75 + water * 1.15;
    const coreBrass = [0.76, 0.67, 0.48];
    const coreSlate = [0.34, 0.42, 0.54];

    for (let i = 0; i < vertCount; i++) {
      const nx = baseUnitDirs[i * 3];
      const ny = baseUnitDirs[i * 3 + 1];
      const nz = baseUnitDirs[i * 3 + 2];
      const n = baseNoises[i];

      // As likeness rises, gently quantize radial height into Core-like stepped terraces
      const rawH = n * reliefAmp;
      const quantH = Math.round(rawH * 6) / 6;
      const h = lerp(rawH, quantH, likeT * 0.7);
      const r = 1.66 + h;
      pArr[i * 3] = nx * r;
      pArr[i * 3 + 1] = ny * r;
      pArr[i * 3 + 2] = nz * r;

      // Biome vertex coloring: v0.51 planet face palette blended with live traits
      const gp = activeFace.globe;
      let rgb;
      if (n > sea + 0.14) {
        // Highlands: body stone palette blended with grain foliage
        const stoneCol = lerpRgb(gp.landLow, gp.landHigh, stone);
        const grainCol = [
          clamp01(gp.grain[0] * (0.65 + grain * 0.55)),
          clamp01(gp.grain[1] * (0.65 + grain * 0.55)),
          clamp01(gp.grain[2] * (0.75 + grain * 0.35)),
        ];
        rgb = lerpRgb(stoneCol, grainCol, Math.min(0.95, grain * 1.15));
      } else if (n > sea - 0.04) {
        // Mid/shoreline: body shore mineral + salt rim
        const baseMid = lerpRgb(gp.landLow, gp.shore, 0.45 + stone * 0.55);
        rgb = lerpRgb(baseMid, [0.88, 0.94, 0.98], salt * 0.65);
      } else {
        // Basins: body basin palette
        rgb = lerpRgb(gp.basin, gp.shore, stone * 0.28);
      }

      // Gentle polar frost-cap accent driven by body iceCaps
      if (gp.iceCaps > 0.01) {
        const polar = Math.max(0, (Math.abs(ny) - (0.86 - gp.iceCaps * 0.38)) / 0.28);
        if (polar > 0) rgb = lerpRgb(rgb, [0.88, 0.94, 0.99], Math.min(0.85, polar * gp.iceCaps));
      }

      // Shade cools and darkens high latitudes/valleys
      rgb = lerpRgb(rgb, [0.10, 0.12, 0.28], shade * 0.34 * (0.4 + Math.abs(ny) * 0.6));

      // Likeness pulls Outer palette toward Core brass-and-slate uniformity
      const coreTarget = n > 0 ? coreBrass : coreSlate;
      rgb = lerpRgb(rgb, coreTarget, likeT * 0.72);

      cArr[i * 3] = rgb[0];
      cArr[i * 3 + 1] = rgb[1];
      cArr[i * 3 + 2] = rgb[2];
    }
    terrainGeo.attributes.position.needsUpdate = true;
    terrainGeo.attributes.color.needsUpdate = true;
    smoothNormals();

    // 2) WATER shell radius & sheen
    const waterScale = (1.66 + sea * reliefAmp) / 1.72;
    waterMesh.scale.setScalar(waterScale);
    waterMesh.visible = water > 0.02;
    waterMat.opacity = 0.28 + water * 0.56;
    const wBase = activeFace.globe.water;
    const wColor = new THREE.Color().setRGB(
      lerp(wBase[0], 0.42, likeT * 0.5),
      lerp(clamp01(wBase[1] * (0.78 + water * 0.35)), 0.52, likeT * 0.5),
      lerp(clamp01(wBase[2] * (0.82 + water * 0.25)), 0.64, likeT * 0.5)
    );
    waterMat.color.copy(wColor);

    // 3) GRAIN instanced tufts
    const grainActive = Math.round(grain * GRAIN_MAX);
    grainInst.count = grainActive;
    const grainScaleBase = 0.45 + grain * 1.15;
    grainMat.color.setRGB(
      lerp(0.45 + grain * 0.35, 0.76, likeT * 0.6),
      lerp(0.62 + grain * 0.32, 0.66, likeT * 0.6),
      lerp(0.18, 0.45, likeT * 0.6)
    );
    for (let i = 0; i < grainActive; i++) {
      const a = grainAnchors[i];
      const rad = 1.66 + a.n * reliefAmp;
      tmpPos.copy(a.dir).multiplyScalar(rad);
      dummy.position.copy(tmpPos);
      tmpQuat.setFromUnitVectors(upVec, a.dir);
      dummy.quaternion.copy(tmpQuat);
      dummy.rotateZ(a.tilt * (1 - likeT * 0.7));
      const s = a.n > sea + 0.05 ? grainScaleBase * (0.7 + ((i % 7) / 14)) : 0;
      dummy.scale.set(s * 0.85, s, s * 0.85);
      dummy.updateMatrix();
      grainInst.setMatrixAt(i, dummy.matrix);
    }
    grainInst.instanceMatrix.needsUpdate = true;

    // 4) SONG harmonic rings visibility & color
    songGroup.visible = song > 0.02;
    for (let r = 0; r < songRings.length; r++) {
      songRings[r].mat.opacity = 0.12 + song * 0.85;
    }

    // 5) SALT crystal clusters
    const saltActive = Math.round(salt * SALT_MAX);
    saltInst.count = saltActive;
    const saltScaleBase = 0.4 + salt * 1.25;
    for (let i = 0; i < saltActive; i++) {
      const a = saltAnchors[i];
      const rad = 1.68 + a.n * reliefAmp;
      tmpPos.copy(a.dir).multiplyScalar(rad);
      dummy.position.copy(tmpPos);
      tmpQuat.setFromUnitVectors(upVec, a.dir);
      dummy.quaternion.copy(tmpQuat);
      dummy.rotateY(a.spin);
      const s = a.n > sea ? saltScaleBase * (0.65 + ((i % 5) / 8)) : 0;
      dummy.scale.set(s, s * 1.15, s);
      dummy.updateMatrix();
      saltInst.setMatrixAt(i, dummy.matrix);
    }
    saltInst.instanceMatrix.needsUpdate = true;

    // 6) SHADE twilight limb veil & penumbra halo (no centred X)
    shadeShellMat.opacity = 0.04 + shade * 0.44;
    shadeShell.scale.setScalar(1.0 + shade * 0.14);
    shadeTerminator.visible = shade > 0.03;
    shadeTerminatorMat.opacity = 0.05 + shade * 0.62;
    shadeTerminator.scale.setScalar(0.98 + shade * 0.08);
    shadeHalo.visible = shade > 0.03;
    shadeHaloMat.opacity = 0.06 + shade * 0.56;
    shadeHalo.scale.setScalar(0.95 + shade * 0.22);

    // 7) FLIGHT murmuration count
    flightInst.count = Math.round(flight * FLIGHT_MAX);

    // 8) STILLNESS glassy mirror halo & vertical plumb spire
    stillHaloMat.opacity = 0.04 + stillness * 0.78;
    const stillScale = 0.72 + stillness * 0.45;
    stillHalo.scale.setScalar(stillScale);
    plumbMat.opacity = 0.04 + stillness * 0.74;
    plumbLine.scale.set(1 + stillness * 1.4, 0.45 + stillness * 0.85, 1 + stillness * 1.4);

    // LIKENESS visual imposition of the Core onto the Outer world
    // Strictly ZERO cage at likeness 0 (and low likeness <= 280/1000)
    const cageT = Math.max(0, (likeT - 0.28) / 0.72);
    coreCage.visible = cageT > 0.01;
    coreCageMat.opacity = Math.pow(cageT, 1.2) * 0.80;
    coreCage.scale.setScalar(1.08 - cageT * 0.06);
    coreCollar.visible = cageT > 0.05;
    coreCollarMat.opacity = Math.pow(cageT, 1.1) * 0.92;
    tetherMat.opacity = 0.08 + likeT * 0.82;

    cloudMat.opacity = clamp01(0.12 + water * 0.55 + activeFace.globe.cloudOpacityBias);
    const aTint = activeFace.sky.airTint;
    air.material.uniforms.tint.value.setRGB(
      lerp(aTint[0] + stone * 0.08, 0.80, likeT),
      lerp(aTint[1], 0.66, likeT),
      lerp(aTint[2], 0.42, likeT)
    );
    lightGeo.setDrawRange(0, Math.round(LIGHTS * life));

    // Subtle Core response to its own traits
    const coreWarmth = (c[0] + c[4]) / 510;
    coreBodyMat.color.setRGB(0.32 + coreWarmth * 0.25, 0.40 + coreWarmth * 0.18, 0.54);
  }

  function render(w, c, likePermille, pulse, tSec) {
    const song = w[3] / 255;
    const flight = w[6] / 255;
    const stillness = w[7] / 255;
    const likeT = nearness(likePermille);

    // Rotational poise damped by stillness and softened further during chill conference
    const spinRate = lerp(0.36, 0.04, stillness) * (conferenceMode ? 0.38 : 1);
    const dtFrame = Math.max(0, tSec - lastT);
    // Added up moment by moment: a change of pace must not throw the world round, and a hand on it holds it still.
    if (!look.held) spun += dtFrame * spinRate;
    lastT = tSec;
    if (arrivalEase < 1) {
      arrivalEase = theme.deterministic ? 1 : Math.min(1, arrivalEase + dtFrame / 0.4);
    }
    outerRoot.rotation.y = spun;
    clouds.rotation.y = tSec * (conferenceMode ? 0.01 : 0.025);
    lights.material.uniforms.size.value = renderer.domElement.height * 0.085;
    stand();
    outerRoot.rotation.z = Math.sin(tSec * 0.5) * 0.06 * (1 - stillness * 0.85);
    tetherMat.opacity = (0.08 + likeT * 0.82) * (conferenceMode ? 0.55 : 1) * (0.45 + 0.55 * arrivalEase);

    // Core steady geometric rotation
    coreRoot.rotation.y = -tSec * 0.28;
    gimbal1.rotation.z = tSec * 0.45;
    gimbal2.rotation.x = tSec * 0.32;

    // Animate SONG standing-wave rings
    const waveAmp = 0.03 + song * 0.30;
    for (let r = 0; r < songRings.length; r++) {
      const sr = songRings[r];
      const arr = sr.geo.attributes.position.array;
      for (let i = 0; i <= SONG_SEGS; i++) {
        const ang = (i / SONG_SEGS) * Math.PI * 2;
        const rad = sr.baseR + Math.sin(ang * sr.freq + tSec * 2.2 + sr.phase) * waveAmp;
        const zOff = Math.cos(ang * (sr.freq - 1) - tSec * 1.4) * waveAmp * 0.55;
        arr[i * 3] = Math.cos(ang) * rad;
        arr[i * 3 + 1] = Math.sin(ang) * rad;
        arr[i * 3 + 2] = zOff;
      }
      sr.geo.attributes.position.needsUpdate = true;
    }

    // Animate FLIGHT murmuration
    const fCount = flightInst.count;
    for (let i = 0; i < fCount; i++) {
      const fd = flightData[i];
      const ang = fd.phase + tSec * fd.speed * (1.2 - stillness * 0.5);
      const r = fd.radius + Math.sin(ang * 2 + i) * 0.08;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      const y = Math.sin(ang + fd.ascNode) * Math.sin(fd.inclination) * r * 0.65;
      dummy.position.set(x, y, z);
      dummy.lookAt(-Math.sin(ang) * r, y, Math.cos(ang) * r);
      const sc = fd.scale * (0.75 + flight * 0.6);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      flightInst.setMatrixAt(i, dummy.matrix);
    }
    if (fCount > 0) flightInst.instanceMatrix.needsUpdate = true;

    // Animate v0.51 companion moons (0..3, orbit décor only)
    for (let i = 0; i < moonEntries.length; i++) {
      const { holder, spec } = moonEntries[i];
      const ang = spec.phase + tSec * spec.speed * (1.15 - stillness * 0.45);
      const r = spec.orbitRadius;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      const y = Math.sin(ang + spec.ascNode) * Math.sin(spec.inclination) * r * 0.55;
      holder.position.set(x, y, z);
      holder.rotation.y = ang * 0.6;
    }

    // Gentle calm-blue coaching halo when in Claudia's training run (pure décor)
    trainRing.visible = trainingMode;
    if (trainingMode) {
      const breath = 0.5 + 0.5 * Math.sin(tSec * 1.4);
      trainRingMat.opacity = 0.14 + breath * 0.18;
      trainRing.scale.setScalar(0.98 + breath * 0.04);
    }

    // Animate PULSE effects
    pulseRingMat.opacity = 0;
    pulseRingOuterMat.opacity = 0;
    pulseEchoMat.opacity = 0;
    pulseLight.intensity = 0;
    outerRoot.scale.setScalar(1);
    songGroup.rotation.z = 0;

    if (pulse.active && pulse.word) {
      const p = Math.min(1, Math.max(0, pulse.progress));
      const env = Math.sin(p * Math.PI);
      if (pulse.word === 'warmth') {
        pulseLight.color.setHex(0xff9e3d);
        pulseLight.intensity = env * 3.8;
        pulseRingMat.color.setHex(0xffb44c);
        pulseRingMat.opacity = env * 0.95;
        pulseRing.scale.setScalar(0.92 + p * 0.72);
        pulseRing.rotation.set(0.18, 0.08, 0);
        pulseRingOuterMat.opacity = env * 0.55;
        pulseRingOuter.scale.setScalar(0.90 + p * 0.92);
        pulseRingOuter.rotation.set(0.18, 0.08, 0);
      } else if (pulse.word === 'bend') {
        pulseLight.color.setHex(0x69e2ff);
        pulseLight.intensity = env * 3.8;
        pulseRingMat.color.setHex(0x8c7aff);
        pulseRingMat.opacity = env * 0.88;
        pulseRing.scale.setScalar(1.0 + Math.sin(p * Math.PI * 2) * 0.35);
        pulseRing.rotation.set(1.2, p * Math.PI * 2, p * Math.PI);
        songGroup.rotation.z = env * 0.85;
      } else if (pulse.word === 'mending') {
        pulseLight.color.setHex(0x4effa1);
        pulseLight.intensity = env * 4.0;
        pulseEchoMat.color.setHex(0x52f2a8);
        pulseEchoMat.opacity = env * 0.82;
        pulseEcho.scale.setScalar(1.45 - env * 0.12);
        pulseEcho.rotation.set(0, p * Math.PI, 0);
      } else if (pulse.word === 'training') {
        pulseLight.color.setHex(0x7ec8f2);
        pulseLight.intensity = env * 2.4;
        pulseRingMat.color.setHex(0x8fd6ff);
        pulseRingMat.opacity = env * 0.72;
        pulseRing.scale.setScalar(0.96 + p * 0.52);
        pulseRing.rotation.set(0.14, 0.05, 0);
      } else if (pulse.word === 'heir') {
        pulseLight.color.setHex(0xf5d27a);
        pulseLight.intensity = env * 4.2;
        pulseEchoMat.color.setHex(0xf5d27a);
        pulseEchoMat.opacity = env * 0.90;
        pulseEcho.position.set(lerp(3.2, 0, p), lerp(0.22, 0, p), 0);
        pulseEcho.scale.setScalar(lerp(0.65, 1.55, p));
        pulseEcho.rotation.set(p * 1.4, p * 2.2, 0);
      }
      if (pulse.word !== 'heir') pulseEcho.position.set(0, 0, 0);
    }

    // Core cage slow drift
    coreCage.rotation.y = -tSec * 0.15;
    coreCollar.rotation.z = tSec * 0.25 + likeT * 0.5;

    if (compiled) renderer.render(scene, camera);
  }
  let compiled = !!theme.deterministic || !renderer.compileAsync;
  if (!compiled) queueMicrotask(() => renderer.compileAsync(scene, camera).catch(() => {}).then(() => { compiled = true; }));

  // A place on the world for each trait, to hang its name on: the highest hill, the deepest water, a stand of grass, and so on.
  const top = (better) => { let b = 0; for (let i = 1; i < vertCount; i++) if (better(baseNoises[i], baseNoises[b])) b = i; return new THREE.Vector3(baseUnitDirs[b * 3], baseUnitDirs[b * 3 + 1], baseUnitDirs[b * 3 + 2]); };
  const PLACES = [top((a, b) => a > b).multiplyScalar(1.95), top((a, b) => a < b).multiplyScalar(1.85), grainAnchors.find((a) => a.n > 0.2 && a.dir.z > 0.3)?.dir.clone().multiplyScalar(1.9) || new THREE.Vector3(0, 0.5, 1.8), null,
    saltAnchors.find((a) => a.n > -0.1 && a.dir.x < -0.4)?.dir.clone().multiplyScalar(1.9) || new THREE.Vector3(-1.8, 0, 0.4), new THREE.Vector3(-1.35, -1.25, -0.4), null, new THREE.Vector3(0, 2.55, 0)];
  const spot = new THREE.Vector3(), out = new THREE.Vector3(), mid = new THREE.Vector3(), back = new THREE.Vector3();
  /** For each trait: across and down the picture from 0 to 1, and whether the world is in the way. */
  function where() {
    camera.updateMatrixWorld(); turned.updateMatrixWorld(true);
    turned.getWorldPosition(mid);
    return PLACES.map((p, i) => {
      if (i === 3) { const a = songRings[0].geo.attributes.position.array; spot.set(a[0], a[1], a[2]); songRings[0].line.localToWorld(spot); } else if (i === 6) { flightInst.getMatrixAt(0, dummy.matrix); spot.setFromMatrixPosition(dummy.matrix); outerRoot.localToWorld(spot); } else outerRoot.localToWorld(spot.copy(p));
      // Hidden when the line from the eye to it passes through the globe first.
      out.copy(spot).sub(camera.position); back.copy(mid).sub(camera.position);
      const far = out.length(), along = back.dot(out) / far, miss = Math.sqrt(Math.max(0, back.lengthSq() - along * along));
      const hidden = miss < 1.62 && along < far;
      spot.project(camera);
      return { x: (spot.x + 1) / 2, y: (1 - spot.y) / 2, hidden };
    });
  }

  function resize() {
    const w = Math.max(320, el.clientWidth || 960);
    const h = Math.max(200, el.clientHeight || 540);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function dispose() {
    renderer.dispose();
    if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
  }

  return {
    update: updateGeometryFromTraits,
    render,
    resize,
    dispose,
    setFace: applyFaceToScene,
    setGovernor(g) { activeGovernor = g || null; applyGovernorTint(); },
    setTraining(on) { trainingMode = !!on; },
    setInRoom(on) { conferenceMode = !!on; },
    look: {
      /** Turn by so many radians across and down. */
      turn(x, y) { turnBy(x, y); look.vx = x; look.vy = y; },
      hold(on) { look.held = !!on; if (on) look.vx = look.vy = 0; },
      /** -0.3 is far, 0 is where it stands, 1 is just above the ground. */
      zoom(z) { if (z !== undefined) look.zoom = Math.max(-0.3, Math.min(1, z)); return look.zoom; },
      /** The world alone in the middle, or the world and the Core side by side. */
      whole(on) { look.whole = on ? 1 : 0; },
      home() { look.zoom = 0; look.vx = look.vy = 0; turned.quaternion.identity(); },
      where,
      pose: () => [...turned.quaternion.toArray(), seen.zoom, seen.whole],
    },
    life(v) { life = Math.max(0, Math.min(1, v)); },
  };
}

/* ==========================================================================
 * 2D Canvas Fallback Backend (when WebGL is unavailable or force2D=true)
 * ========================================================================== */
function createCanvas2DBackend(el, theme, initialFace) {
  let activeFace = initialFace || faceFor(theme.seed);
  let activeGovernor = null;
  let trainingMode = false;
  let conferenceMode = false;
  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  el.innerHTML = '';
  el.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const rng = makeRng(hashSeed(theme.seed));
  const stars = Array.from({ length: 90 }, () => ({ x: rng(), y: rng(), r: 0.7 + rng() * 1.4 }));

  function resize() {
    const w = Math.max(320, el.clientWidth || 960);
    const h = Math.max(200, el.clientHeight || 540);
    canvas.width = w;
    canvas.height = h;
  }
  resize();

  function render(w, c, likePermille, pulse, tSec) {
    const W = canvas.width;
    const H = canvas.height;
    const likeT = likePermille / 1000;

    // Background gradient (v0.51 planet face sky)
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, activeFace.sky.top);
    bg.addColorStop(1, activeFace.sky.bottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Stars
    ctx.fillStyle = activeFace.sky.starHex;
    ctx.globalAlpha = 0.62;
    for (const st of stars) {
      ctx.beginPath();
      ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const ox = W * 0.38;
    const oy = H * 0.52;
    const oR = Math.min(W, H) * 0.27;
    const cx = W * 0.77;
    const cy = H * 0.46;
    const cR = oR * 0.38;

    const stone = w[0] / 255;
    const water = w[1] / 255;
    const grain = w[2] / 255;
    const song = w[3] / 255;
    const salt = w[4] / 255;
    const shade = w[5] / 255;
    const flight = w[6] / 255;
    const stillness = w[7] / 255;

    // Tether (subtle governor tint décor when assigned)
    const gt2 = activeGovernor && GOVERNOR_TINTS[String(activeGovernor).toLowerCase()];
    ctx.strokeStyle = gt2 ? gt2.hex : `rgba(216, 180, 106, ${0.15 + likeT * 0.75})`;
    if (gt2) ctx.globalAlpha = 0.25 + likeT * 0.65;
    ctx.lineWidth = 1.5 + likeT * 2;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.quadraticCurveTo((ox + cx) * 0.5, oy - oR * 0.55, cx, cy);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Gentle calm-blue coaching ring in training mode (pure décor)
    if (trainingMode) {
      const breath = 0.5 + 0.5 * Math.sin(tSec * 1.4);
      ctx.strokeStyle = `rgba(126, 200, 242, ${0.22 + breath * 0.24})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ox, oy, oR * (1.28 + breath * 0.05), oR * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Stillness vertical plumb & calm halo
    ctx.strokeStyle = `rgba(220, 236, 255, ${0.08 + stillness * 0.72})`;
    ctx.lineWidth = 1.5 + stillness * 2.5;
    ctx.beginPath();
    ctx.moveTo(ox, oy - oR * (1.2 + stillness * 0.6));
    ctx.lineTo(ox, oy + oR * (1.2 + stillness * 0.6));
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(ox, oy, oR * (1.15 + stillness * 0.35), oR * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Song harmonic wave rings
    if (song > 0.02) {
      for (let r = 0; r < 2; r++) {
        ctx.strokeStyle = r === 0
          ? `rgba(255, 179, 87, ${0.15 + song * 0.8})`
          : `rgba(208, 124, 255, ${0.12 + song * 0.75})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          const rad = oR * (1.16 + r * 0.14) + Math.sin(a * (5 + r * 3) + tSec * 2) * (song * 16);
          const px = ox + Math.cos(a) * rad;
          const py = oy + Math.sin(a) * rad * 0.72;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }

    // Outer world body (stone relief polygon)
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const bump = Math.sin(a * 7 + 0.6) * stone * 18 * (1 - likeT * 0.6);
      const rad = oR + bump;
      const px = ox + Math.cos(a) * rad;
      const py = oy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const gp2 = activeFace.globe;
    const baseRgb = lerpRgb(gp2.landLow, gp2.landHigh, stone);
    const withGrain = lerpRgb(baseRgb, gp2.grain, grain * 0.55);
    const withWater = lerpRgb(withGrain, gp2.water, water * 0.35);
    const rCol = Math.round(lerp(withWater[0] * 255, 175, likeT * 0.7));
    const gCol = Math.round(lerp(withWater[1] * 255, 155, likeT * 0.7));
    const bCol = Math.round(lerp(withWater[2] * 255, 120, likeT * 0.7));
    ctx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
    ctx.fill();

    // Optional v0.51 planetary ring (2D fallback)
    if (gp2.ring) {
      ctx.save();
      ctx.strokeStyle = gp2.ring.colorHex;
      ctx.globalAlpha = gp2.ring.opacity + 0.12;
      ctx.lineWidth = Math.max(2, oR * 0.08);
      ctx.beginPath();
      ctx.ellipse(ox, oy, oR * 1.48, oR * 0.34, gp2.ring.tiltZ, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // v0.51 companion moons (0..3, orbit décor only)
    for (const m of activeFace.moons) {
      const ang = m.phase + tSec * m.speed * (1.15 - stillness * 0.45);
      const orbitPx = oR * (m.orbitRadius / 1.72);
      const mx = ox + Math.cos(ang) * orbitPx;
      const my = oy + Math.sin(ang) * orbitPx * 0.42 + Math.sin(ang + m.ascNode) * Math.sin(m.inclination) * orbitPx * 0.25;
      const mr = Math.max(3, oR * (m.radius / 1.72));
      ctx.fillStyle = m.colorHex;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Water sheen crescent
    if (water > 0.02) {
      ctx.fillStyle = `rgba(34, 155, 224, ${0.18 + water * 0.55})`;
      ctx.beginPath();
      ctx.arc(ox, oy, oR * (0.72 + water * 0.28), 0, Math.PI * 2);
      ctx.fill();
    }

    // Grain foliage dots
    const grainN = Math.round(grain * 40);
    ctx.fillStyle = `rgba(182, 220, 88, ${0.35 + grain * 0.6})`;
    for (let i = 0; i < grainN; i++) {
      const a = i * 2.399;
      const rad = oR * (0.25 + ((i % 7) / 10));
      ctx.beginPath();
      ctx.arc(ox + Math.cos(a) * rad, oy + Math.sin(a) * rad * 0.85, 3 + grain * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Salt crystals
    const saltN = Math.round(salt * 28);
    ctx.fillStyle = `rgba(242, 250, 255, ${0.4 + salt * 0.55})`;
    for (let i = 0; i < saltN; i++) {
      const a = i * 1.91 + 0.5;
      const px = ox + Math.cos(a) * oR * 0.92;
      const py = oy + Math.sin(a) * oR * 0.92;
      ctx.fillRect(px - 2.5, py - 2.5, 5 + salt * 4, 5 + salt * 4);
    }

    // Shade umbra arc
    if (shade > 0.02) {
      ctx.fillStyle = `rgba(18, 22, 54, ${0.12 + shade * 0.62})`;
      ctx.beginPath();
      ctx.arc(ox + oR * 0.28, oy, oR * 1.04, -Math.PI * 0.55, Math.PI * 0.55);
      ctx.fill();
    }

    // Flight chevrons
    const flightN = Math.round(flight * 26);
    ctx.strokeStyle = 'rgba(255, 240, 194, 0.9)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < flightN; i++) {
      const a = i * 0.52 + tSec * 0.5;
      const rad = oR * (1.28 + (i % 4) * 0.09);
      const px = ox + Math.cos(a) * rad;
      const py = oy + Math.sin(a) * rad * 0.78;
      ctx.beginPath();
      ctx.moveTo(px - 5, py + 2);
      ctx.lineTo(px, py - 3);
      ctx.lineTo(px + 5, py + 2);
      ctx.stroke();
    }

    // Likeness brass geodesic grid overlay (strictly zero cage at likeness <= 280)
    const cageT2 = Math.max(0, (likeT - 0.28) / 0.72);
    if (cageT2 > 0.01) {
      ctx.strokeStyle = `rgba(229, 193, 118, ${cageT2 * 0.85})`;
      ctx.lineWidth = 1.4;
      for (let g = -2; g <= 2; g++) {
        ctx.beginPath();
        ctx.ellipse(ox, oy, oR * Math.max(0.15, Math.abs(g) * 0.35 + 0.15), oR, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(ox, oy, oR * 1.03, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Pulse overlay
    if (pulse.active && pulse.word) {
      const p = Math.min(1, Math.max(0, pulse.progress));
      const env = Math.sin(p * Math.PI);
      const colMap = { warmth: '255,176,76', bend: '130,122,255', mending: '78,255,161', heir: '245,210,122' };
      ctx.strokeStyle = `rgba(${colMap[pulse.word] || '255,200,100'}, ${env * 0.9})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ox, oy, oR * (0.9 + p * 0.65), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Core companion body
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#5a7090';
    ctx.strokeStyle = '#e5c176';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + tSec * 0.3;
      const px = Math.cos(a) * cR;
      const py = Math.sin(a) * cR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, cR * 1.45, cR * 0.45, 0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  return {
    update() {},
    render,
    resize,
    setFace(f) { activeFace = f; },
    setGovernor(g) { activeGovernor = g || null; },
    setTraining(on) { trainingMode = !!on; },
    setInRoom(on) { conferenceMode = !!on; },
    dispose() {
      if (canvas.parentNode === el) el.removeChild(canvas);
    },
  };
}
