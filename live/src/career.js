/**
 * career.js — v0.51 dual-mode career state (Field episodic tour + Cabinet team rotation).
 *
 * Staged in swarm/staging/opencode/v051-wire/career.js.
 * Combines cursor's swarm/staging/cursor/v051-career/career.mjs (Option D training judge + worldName)
 * with Design §B1 (Field episodic campaign, one named governor) and §B2 (Cabinet team rotation,
 * player as Claudia, per-governor streaks, cabinet-wide marks), plus tour memory fields needed by
 * claude's posting.js (`tourId`, `said`, `scenesHeard`, `pleasedOnTour`, `lastJourney`, `lastWorld`).
 */
export const MARKS_TO_HALL = 3;
export const TRAINING_VISITS = 4;
export const FULL_VISITS = 12;

/** Soft pleasure rubric (permille life / kept). Friendly thresholds. */
export const PLEASED_LIFE = 700;
export const PLEASED_KEPT = 500;
export const MARK_LIFE = 300;
export const TRAINING_PLEASED_LIFE = 700;
export const TRAINING_PLEASED_KEPT = 500;

export const GOVERNORS = ['plates', 'garden', 'threshold'];
export const PLAY_MODES = ['field', 'cabinet'];

export function nextGovernor(current) {
  const i = GOVERNORS.indexOf(current);
  return GOVERNORS[(i >= 0 ? i + 1 : 0) % GOVERNORS.length];
}

export function newCareer(seed, governor = GOVERNORS[0], playMode = 'field') {
  const gov = GOVERNORS.includes(governor) ? governor : GOVERNORS[0];
  const pm = PLAY_MODES.includes(playMode) ? playMode : 'field';
  return {
    playMode: pm,
    tourId: String(seed),
    governor: gov,
    seed: String(seed),
    mode: 'posting',
    marks: 0,
    pleasedStreak: 0,
    pleasedOnTour: 0,
    governorStreaks: { plates: 0, garden: 0, threshold: 0 },
    bestScore: 0,
    bestWorld: '',
    lastResult: null,
    lastWorld: '',
    lastJourney: null,
    postingsCompleted: 0,
    said: [],
    scenesHeard: [],
    episodes: [],
  };
}

/**
 * Judge one finished episode (12-visit posting or 4-visit coaching block).
 * Backward-compatible with both `worldName` (cursor) and `world` (opencode).
 */
export function judgePosting(c, end) {
  const life = Number(end.life) | 0;
  const kept = Number(end.kept) | 0;
  const dead = !!end.dead;
  const score = Number(end.score) | 0;
  const worldName = String(end.worldName ?? end.world ?? c.seed ?? '');
  const isNewBest = c.mode !== 'training' && score >= c.bestScore;       // nothing in training goes on the wall: she says so
  const streaks = {
    plates: c.governorStreaks?.plates | 0,
    garden: c.governorStreaks?.garden | 0,
    threshold: c.governorStreaks?.threshold | 0,
  };

  let result;
  if (dead || life < MARK_LIFE) result = 'mark';
  else if (c.mode === 'training') {
    // Option D (H8): same friendly 700/500 floor + at least 1 spoken word (omit => engaged for old callers)
    const spoken = end.wordsSpoken == null ? 1 : (Number(end.wordsSpoken) | 0);
    if (life >= TRAINING_PLEASED_LIFE && kept >= TRAINING_PLEASED_KEPT && spoken >= 1) result = 'pleased';
    else result = 'mark';
  } else if (life >= PLEASED_LIFE && kept >= PLEASED_KEPT) result = 'pleased';
  else result = 'concerned';

  const episodeNum = (c.postingsCompleted | 0) + 1;
  const ep = {
    episode: episodeNum,
    seed: c.seed,
    world: worldName,
    governor: c.governor,
    mode: c.mode,
    result,
    score,
  };

  const next = {
    ...c,
    governorStreaks: streaks,
    bestScore: isNewBest ? score : c.bestScore,
    bestWorld: isNewBest && worldName ? worldName : (c.bestWorld || worldName),
    bestLife: isNewBest ? life : c.bestLife,                                // the figures beside a score on the wall are that world's own
    bestWords: isNewBest ? Number(end.wordsSpoken) | 0 : c.bestWords,
    lastResult: result,
    lastWorld: worldName,
    postingsCompleted: episodeNum,
    episodes: [...(c.episodes || []), ep],
  };

  if (result === 'pleased') {
    next.pleasedStreak = c.pleasedStreak + 1;
    next.pleasedOnTour = (c.pleasedOnTour | 0) + 1;
    next.governorStreaks[c.governor] = (next.governorStreaks[c.governor] | 0) + 1;
    next.mode = 'posting';
    next.seed = ''; // caller assigns next episode seed
    if (c.playMode === 'cabinet') next.governor = nextGovernor(c.governor);
    return {
      career: next,
      offer: 'another-world',
      hall: false,
      activeGovernor: next.governor,
      episode: episodeNum,
    };
  }

  if (result === 'concerned') {
    next.pleasedStreak = 0;
    next.governorStreaks[c.governor] = 0;
    next.mode = 'training';
    return {
      career: next,
      offer: 'training',
      hall: false,
      activeGovernor: next.governor,
      episode: episodeNum,
    };
  }

  // Soft mark (rest / coaching — cabinet-wide in Cabinet mode, campaign-wide in Field mode)
  next.pleasedStreak = 0;
  next.governorStreaks[c.governor] = 0;
  next.marks = c.marks + 1;
  next.mode = 'posting';
  const hall = next.marks >= MARKS_TO_HALL;
  if (!hall && c.playMode === 'cabinet') next.governor = nextGovernor(c.governor);
  return {
    career: next,
    offer: hall ? 'hall' : 'rest-then-posting',
    hall,
    hallScore: next.bestScore,
    hallWorld: next.bestWorld,
    activeGovernor: next.governor,
    episode: episodeNum,
  };
}

export function visitsFor(c) {
  return c.mode === 'training' ? TRAINING_VISITS : FULL_VISITS;
}
