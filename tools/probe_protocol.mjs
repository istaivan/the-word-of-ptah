#!/usr/bin/env node
/**
 * ptah_probe_protocol.mjs — ONE visit protocol, two drivers.
 *
 * The dev harness (tools/ptah_visit.mjs, headless Chrome over CDP) and the
 * packaged probe (desktop/main.cjs, Electron executeJavaScript) both call
 * `runProtocol(evaluate)`. A check that passes in the browser therefore means
 * the same thing inside the EXE, and a check that was not run is reported as
 * not run, never as a pass.
 *
 * The page contract (behind ?ptah_probe=1, so the shipped surface is not
 * cluttered for players):
 *
 *   window.PTAH_TEST = {
 *     version: '0.50',
 *     start(seed),                     deterministic reset of the visit
 *     state() -> {
 *       seed, world:[8 ints 0..255], core:[8 ints 0..255], likeness:int,
 *       words:[strings offered this visit],
 *       visit: { choices:int, spoken:string|null, left:bool }
 *     },
 *     speak(word), leave(),
 *     likeness(a,b) -> int             optional; cross-checked when present
 *   }
 *
 * Tier 1 checks are contract facts from AGENTS.md and the locked design; they
 * fail loudly. Tier 2 findings are observations (how much a word cost, which
 * way the world moved). They are reported, never turned into a pass or a fail,
 * because the design does not fix a direction and this file may not invent one.
 */
import { likeness, VECTORS, price } from './likeness.mjs';

const REQUIRED = ['start', 'state', 'speak', 'leave'];
const DEFAULT_SEED = 'ptah-probe-1';

const ok = (name, detail, extra = {}) => ({ name, ok: true, detail, ...extra });
const bad = (name, detail, extra = {}) => ({ name, ok: false, detail, ...extra });

/** Wrap a page expression so a thrown error becomes data, not a lost socket. */
const guard = (body) => `(async () => { try { ${body} } catch (e) { return { __error: String(e && e.stack || e) }; } })()`;

async function json(evaluate, expression) {
  const value = await evaluate(expression);
  if (value && typeof value === 'object' && '__error' in value) throw new Error(value.__error);
  return value;
}

/**
 * Run the visit protocol.
 * @param {(expr: string) => Promise<any>} evaluate  page evaluate, awaitPromise+returnByValue
 * @param {{seed?: string, version?: string}} opts
 * @returns {Promise<{marker: string, version: string, checks: any[], findings: any[]}>}
 */
export async function runProtocol(evaluate, opts = {}) {
  const seed = opts.seed || DEFAULT_SEED;
  const checks = [];
  const findings = [];
  let version = opts.version || null;

  // 1. the surface exists at all
  let surface = null;
  try {
    surface = await json(evaluate, guard(`
      const T = window.PTAH_TEST;
      if (!T) return { present: false, missing: ['PTAH_TEST'] };
      const missing = ${JSON.stringify(REQUIRED)}.filter((k) => typeof T[k] !== 'function');
      return { present: true, missing, version: T.version || null, hasLikeness: typeof T.likeness === 'function' };
    `));
  } catch (e) {
    checks.push(bad('probe_surface', `page evaluate failed: ${e.message}`));
    return { marker: 'PTAH_SMOKE_FAILED', version, checks, findings };
  }
  if (!surface.present) {
    checks.push(bad('probe_surface', 'window.PTAH_TEST is missing (load with ?ptah_probe=1)'));
    return { marker: 'PTAH_SMOKE_FAILED', version, checks, findings };
  }
  if (surface.missing.length) {
    checks.push(bad('probe_surface', `window.PTAH_TEST is missing: ${surface.missing.join(', ')}`));
    return { marker: 'PTAH_SMOKE_FAILED', version, checks, findings };
  }
  version = version || surface.version;
  checks.push(ok('probe_surface', `PTAH_TEST present${version ? `, version ${version}` : ''}`));

  // 2. the likeness contract, as the game implements it
  if (surface.hasLikeness) {
    const rows = [];
    for (const v of VECTORS) {
      const got = await json(evaluate, guard(`
        const n = window.PTAH_TEST.likeness(${JSON.stringify(v.a)}, ${JSON.stringify(v.b)});
        return { n };
      `));
      rows.push({ ...v, got: got.n, ok: got.n === v.want });
    }
    const pass = rows.filter((r) => r.ok).length;
    const detail = `${pass}/${rows.length} AGENTS.md parity vectors agree`;
    checks.push(pass === rows.length
      ? ok('likeness_contract', detail)
      : bad('likeness_contract', `${detail}; first miss ${rows.find((r) => !r.ok).want} != ${rows.find((r) => !r.ok).got}`, { rows }));
  } else {
    checks.push(bad('likeness_contract', 'PTAH_TEST.likeness is not exposed; the contract cannot be checked from the page'));
  }

  // 3. determinism: the same seed opens the same world
  const det = await json(evaluate, guard(`
    const T = window.PTAH_TEST; T.start(${JSON.stringify(seed)}); const a = T.state();
    T.start(${JSON.stringify(seed)}); const b = T.state();
    return { a, b };
  `));
  const sameWorld = JSON.stringify(det.a.world) === JSON.stringify(det.b.world);
  const sameCore = JSON.stringify(det.a.core) === JSON.stringify(det.b.core);
  checks.push(sameWorld && sameCore
    ? ok('determinism', `seed ${seed} opens the same world and Core twice`)
    : bad('determinism', `seed ${seed} is not deterministic (world ${sameWorld ? 'same' : 'differs'}, core ${sameCore ? 'same' : 'differs'})`));

  // 4. leaving is silent: no world change, exactly one choice
  const left = await json(evaluate, guard(`
    const T = window.PTAH_TEST; T.start(${JSON.stringify(seed)}); const before = T.state();
    T.leave(); const after = T.state();
    return { before, after };
  `));
  const leaveSilent = JSON.stringify(left.before.world) === JSON.stringify(left.after.world)
    && left.after.visit && left.after.visit.choices === 1 && left.after.visit.left === true;
  checks.push(leaveSilent
    ? ok('leave_is_silent', 'leaving changed no trait and counted one choice')
    : bad('leave_is_silent', `leave: world ${JSON.stringify(left.before.world)} -> ${JSON.stringify(left.after.world)}, choices ${left.after.visit?.choices}`));

  // 5. speaking changes the world, and only once
  const words = Array.isArray(left.before.words) ? left.before.words : [];
  if (!words.length) {
    checks.push(bad('speak_changes', 'the visit offered no words to speak'));
  } else {
    const word = words[0];
    const spoke = await json(evaluate, guard(`
      const T = window.PTAH_TEST; T.start(${JSON.stringify(seed)}); const before = T.state();
      T.speak(${JSON.stringify(word)}); const after = T.state();
      return { before, after };
    `));
    const changed = JSON.stringify(spoke.before.world) !== JSON.stringify(spoke.after.world);
    const oneChoice = spoke.after.visit && spoke.after.visit.choices === 1;
    const spokenWord = spoke.after.visit && spoke.after.visit.spoken;
    checks.push(changed && oneChoice
      ? ok('speak_changes', `"${word}" changed the world and counted one choice`)
      : bad('speak_changes', `"${word}": world ${changed ? 'changed' : 'did NOT change'}, choices ${spoke.after.visit?.choices}`));

    // 6. one choice per visit: a second act is refused
    const twice = await json(evaluate, guard(`
      const T = window.PTAH_TEST; T.start(${JSON.stringify(seed)});
      T.speak(${JSON.stringify(word)}); const first = T.state();
      let spokeSecond = null, leftSecond = null;
      try { T.speak(${JSON.stringify(words[1] || word)}); spokeSecond = T.state(); } catch (e) { spokeSecond = { threw: String(e) }; }
      try { T.leave(); leftSecond = T.state(); } catch (e) { leftSecond = { threw: String(e) }; }
      return { first, spokeSecond, leftSecond };
    `));
    const stillOne = (s) => s && s.visit && s.visit.choices === 1 && JSON.stringify(s.world) === JSON.stringify(twice.first.world);
    checks.push(stillOne(twice.spokeSecond) && stillOne(twice.leftSecond)
      ? ok('one_choice_only', 'a second speak and a later leave are both refused after the word')
      : bad('one_choice_only', 'the visit accepted a second act'));

    // 7. the reported likeness is the contract's likeness
    const before = spoke.before;
    const after = spoke.after;
    if (Number.isInteger(before.likeness)) {
      const want = likeness(before.world, before.core);
      checks.push(want === before.likeness
        ? ok('likeness_reported', `state.likeness ${before.likeness} matches the contract`)
        : bad('likeness_reported', `state.likeness ${before.likeness} != contract ${want}`));
    } else {
      checks.push(bad('likeness_reported', 'state() carries no integer likeness'));
    }

    // Tier 2: observations only
    findings.push({
      word,
      likeness_before: before.likeness,
      likeness_after: after.likeness,
      world_price: price(before.world, after.world),
      world_before: before.world,
      world_after: after.world,
      core: after.core,
      note: 'world_price = 1000 - likeness(before, after): what the world paid to stop being itself. Direction of likeness(world,core) is the design\'s call, not this file\'s.',
    });
  }

  const failed = checks.filter((c) => !c.ok).length;
  return {
    marker: failed === 0 ? 'PTAH_SMOKE_SUCCESS' : 'PTAH_SMOKE_FAILED',
    version,
    checks,
    findings,
  };
}

export default runProtocol;
