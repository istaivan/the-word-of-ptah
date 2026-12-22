// scenes.js: which words a journey has earned. Pure. It reads a kept journey (PTAH_TEST.save()) and decides nothing else.

/**
 * The conference scene for the room that is open now. heard: the ids already played in this journey.
 * tour: null on a first world, and then this is 0.50's choice exactly. On a later world of a tour it is
 * { heard: [ids played on the worlds before], cabinet: true at the cabinet }: nobody finds the form twice.
 */
export function pickScene(j, heard = [], tour = null) {
  const c = j.conference, fresh = (id) => !heard.includes(id);
  if (!c) return null;
  // Something is gone and nobody knew. That is never anybody's second subject.
  if (c.truth === 0 && fresh('silent')) return 'silent';
  const like = (a, b) => { let n = 0, d = 0; for (let i = 0; i < a.length; i++) { n += Math.abs(a[i] - b[i]); d += a[i] + b[i]; } return d ? 1000 - ((1000 * n) / d | 0) : 1000; };
  const misplaced = j.history.some((h) => h.act.word >= 0 && h.act.trait !== h.trouble.trait && h.told.trait === h.act.trait);
  const near = like(j.summary, j.core) >= 700;
  if (tour && tour.heard.length) {
    // What the room found out on another world it still knows here. first, direction and form are findings, so each is heard once a tour.
    const before = (id) => tour.heard.filter((h) => h === id).length;
    const fits = [['later', true], ['address', misplaced], ['near', near], ['turns', !!tour.cabinet], ['direction', before('first') > 0], ['form', before('direction') > 0], ['habit', true]]
      .filter(([id, ok]) => ok && fresh(id) && !(before(id) && (id === 'direction' || id === 'form'))).map(([id]) => id);
    // The one this tour has heard least; between equals, the order above. When this world has used them all up, the same again without "fresh".
    const least = (ids) => ids.reduce((a, b) => (before(b) < before(a) ? b : a));
    return least(fits.length ? fits : tour.cabinet ? ['habit', 'later', 'turns'] : ['habit', 'later']);
  }
  if (!heard.length) return 'first';
  if (misplaced && fresh('address')) return 'address';
  if (near && fresh('near')) return 'near';
  // The form is found by someone who has been to the room before and knows which way the numbers lean.
  if (fresh('direction')) return 'direction';
  if (fresh('form')) return 'form';
  return ['near', 'address', 'first'].find(fresh) || 'form';
}

/** The ending: which of the five, and what the books came to. */
export function pickEnding(j) {
  const like = (a, b) => { let n = 0, d = 0; for (let i = 0; i < a.length; i++) { n += Math.abs(a[i] - b[i]); d += a[i] + b[i]; } return d ? 1000 - ((1000 * n) / d | 0) : 1000; };
  const kept = ((1000 - like(j.world, j.core)) * 1000) / (1000 - j.startLikeness) | 0;
  // A world can dwindle because nobody spoke, or in spite of everything that was said. They are not the same ending.
  const said = j.history.filter((h) => h.act.word >= 0).length;
  const outcome = j.life === 0 ? 'dead' : j.life < 600 ? (said > 3 ? 'worn' : 'thin') : kept < 600 ? 'changed' : 'alive';
  const gap = j.world.reduce((t, v, i) => t + Math.abs(v - j.summary[i]), 0);
  const books = j.lost.some((l, i) => l && j.summary[i] > 0) ? 'silent' : gap < 40 ? 'true' : 'leaning';
  return { outcome, books, kept, gap };
}
