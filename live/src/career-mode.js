/**
 * Mode flag for v0.51 — Field vs Cabinet. Staged beside career.mjs.
 * Field: player is one governor reporting to Claudia.
 * Cabinet: Claudia manages all three; marks shared; pleased can be per-governor.
 */
export const MODES = ['field', 'cabinet'];

export function newModeState(mode = 'field', governor = 'plates') {
  const m = MODES.includes(mode) ? mode : 'field';
  return {
    mode: m,
    activeGovernor: governor,
    /** @type {Record<string, number>} */
    pleasedByGovernor: { plates: 0, garden: 0, threshold: 0 },
    cabinetUnlocked: m === 'cabinet',
    fieldPleasedOnce: m === 'cabinet',
  };
}

/** After a pleased Field posting, Cabinet may unlock. */
export function afterFieldPleased(modeState) {
  return { ...modeState, fieldPleasedOnce: true, cabinetUnlocked: true };
}

/** Cabinet: Claudia names the next governor theatre (rotate or pick). */
export function cabinetNextGovernor(modeState, next) {
  if (modeState.mode !== 'cabinet') return modeState;
  return { ...modeState, activeGovernor: next };
}
