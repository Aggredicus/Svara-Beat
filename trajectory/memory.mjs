// Recital review schedule. A day is a local calendar date, even across daylight saving.
export function dayNumber(now = new Date()) {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
}
const intervals = [0, 1, 3, 7, 14, 30];
const modes = ['guided', 'fade', 'memory'];
export function daily(pieces, day = dayNumber()) {
  const index = day % pieces.length;
  return { index, phrase: Math.floor(day / pieces.length) % pieces[index].phrases.length };
}
// A cue remains clear through the opening quarter, fades smoothly, then disappears.
// Listening and replay always reveal the complete melody.
export function cueGain(t, duration) {
  const u = Math.min(1, Math.max(0, (t / duration - 0.25) * 2));
  return 0.5 + 0.5 * Math.cos(Math.PI * u);
}
export function loadReviews(raw, piece) {
  let rows;
  if (typeof raw === 'string' && raw.length < 65536) {
    try {
      rows = JSON.parse(raw);
    } catch {
      /* Ignore damaged local records */
    }
  }
  return piece.phrases.map((_, i) => {
    const r = Array.isArray(rows) ? rows[i] : null;
    if (
      !r ||
      !Number.isInteger(r.level) ||
      r.level < 0 ||
      r.level >= intervals.length ||
      !Number.isInteger(r.quality) ||
      r.quality < 0 ||
      r.quality > 100 ||
      !Number.isInteger(r.day) ||
      r.day < 0 ||
      r.day > 100000 ||
      !modes.includes(r.mode) ||
      !Number.isInteger(r.due) ||
      r.due < r.day ||
      r.due > r.day + 30
    )
      return null;
    return { level: r.level, quality: r.quality, day: r.day, due: r.due, mode: r.mode };
  });
}
// Only spacing across days increases a memory interval. Repeating a phrase
// within one session never counts as several separate successful reviews.
export function advance(previous, quality, mode, day = dayNumber()) {
  if (!modes.includes(mode) || !Number.isInteger(quality) || quality < 0 || quality > 100)
    throw Error('Invalid review');
  const passed = quality >= 80;
  let level = 0;
  if (passed && mode === 'memory') {
    level = previous?.level || 0;
    if (!level || day >= previous.due) level = Math.min(intervals.length - 1, level + 1);
    else return { ...previous, day, quality, mode };
  } else if (passed && previous?.level) {
    // A successful guided warm-up doesn't advance or postpone a memory check.
    return previous;
  }
  const due = day + (passed ? intervals[level] || 1 : 0);
  return { day, due, quality, mode, level };
}
export function updateReviews(rows, annotations, notes, mode, day = dayNumber()) {
  const sums = new Map();
  for (const [i, { phrase }] of annotations.entries()) {
    const s = sums.get(phrase) || { sum: 0, n: 0 };
    s.sum += notes[i].judgement === 'Perfect' ? 100 : notes[i].judgement === 'Good' ? 75 : 0;
    s.n++;
    sums.set(phrase, s);
  }
  return rows.map((r, i) => {
    const s = sums.get(i);
    return s ? advance(r, Math.round(s.sum / s.n), mode, day) : r;
  });
}
export function reviewPlan(rows, day = dayNumber()) {
  const reviewed = rows.flatMap((r, i) => (r ? [{ ...r, phrase: i }] : []));
  const sorted = reviewed.sort((a, b) => a.due - b.due || a.quality - b.quality || a.phrase - b.phrase);
  const next = sorted[0];
  // Recover after misses with a little more help. Successful reviews
  // progress from full help to fade and then to isolated recall.
  const nextMode =
    next?.quality >= 80
      ? next.mode === 'guided'
        ? 'fade'
        : 'memory'
      : next?.mode === 'memory'
        ? 'fade'
        : 'guided';
  return {
    tried: reviewed.length,
    retained: reviewed.filter((r) => r.level >= 2).length,
    due: reviewed.filter((r) => r.due <= day).length,
    next,
    nextMode,
  };
}
export function pronunciationGrade(ratings) {
  if (!Array.isArray(ratings) || ratings.length !== 3 || !ratings.every((n) => [0, 1, 2].includes(n)))
    return null;
  return Math.round((100 * ratings.reduce((x, y) => x + y, 0)) / 6);
}
