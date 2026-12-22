# Migration and batching · local supplement

## Smoke and probe learnings (Rules)

- Measure stress and joins on decoded dialogue because music metadata and matching word keys can both pass while syllables are clipped.
- Require the new render to stay below full scale and report the old peak separately because the decoded 0.56 reference reaches 1.021.
- Pass native Windows paths to ASAR extractFile when comparing packed audio hashes.

- Interrupt the first of three same-character requests and reject its old promise before allowing playback to advance.
- Exercise moderate transients as well as extremes because different clipping limits can still produce identical gain on ordinary accents.

## Smoke and probe learnings (Inbox)
