// The score, animated notation, reference oscillator and grader share one clock.
import geetam from './geetam.mjs';
import concert from './concert.mjs';
import S from './security.mjs';
import A from './advanced.mjs';
import E from './engine.mjs';

export const pieces = [geetam[0], concert[0], geetam[1], concert[1], geetam[2], concert[2], geetam[3]];
const scale = 'SrRgGmMPdDnN';
const names = ['Sa', 'Ri₁', 'Ri₂', 'Ga₂', 'Ga₃', 'Ma₁', 'Ma₂', 'Pa', 'Dha₁', 'Dha₂', 'Ni₂', 'Ni₃'];
export function syllable(p, spelling = {}) {
  const n = Math.round(p / 100);
  const degree = ((n % 12) + 12) % 12;
  return (spelling[scale[degree]] || names[degree]) + (n >= 12 ? '′' : n < 0 ? '̣' : '');
}
export function arrange(piece, sa = 220, phrase = -1) {
  if (!Number.isInteger(phrase) || phrase < -1 || phrase >= piece.phrases.length)
    throw Error('Unknown phrase');
  const annotations = [],
    path = [],
    beat = 60 / piece.bpm;
  let slot = 0;
  piece.phrases.forEach(({ notes }, i) => {
    if (phrase !== -1 && i !== phrase) return;
    const tokens = notes.trim().split(/\s+/);
    if (tokens.length % piece.beats || tokens[0] === '.') throw Error('Unbalanced phrase');
    for (const symbol of tokens) {
      const start = slot * beat,
        end = ++slot * beat;
      if (symbol === '.') {
        annotations.at(-1).end = end;
        continue;
      }
      if (!/^[SrRgGmMPdDnN][',]?$/.test(symbol)) throw Error('Invalid svara');
      const p = scale.indexOf(symbol[0]) * 100 + (symbol[1] === "'" ? 1200 : symbol[1] === ',' ? -1200 : 0);
      annotations.push({ start, end, kind: 'svara', label: syllable(p, piece.spelling), phrase: i, p });
    }
  });
  // Raised cosine joins model a short portamento. Never interpolate repeated attacks away.
  annotations.forEach(({ start, end, p }, i) => {
    path.push({ t: start, p });
    const q = annotations[i + 1]?.p;
    if (q === undefined || q === p) return;
    const slide = Math.min(0.13, (end - start) * 0.26);
    for (let j = 0; j < 8; j++)
      path.push({ t: end - slide * (1 - j / 8), p: p + (q - p) * (0.5 - 0.5 * Math.cos((Math.PI * j) / 8)) });
  });
  const duration = slot * beat;
  path.push({ t: duration, p: annotations.at(-1).p });
  return S.document({
    format: 'STF',
    version: '0.1',
    title: piece.title + (phrase < 0 ? '' : ' · ' + piece.phrases[phrase].name),
    tonicHz: sa,
    duration,
    paths: [path],
    annotations,
    pedagogy: {
      id: null,
      bpm: piece.bpm,
      tala: piece.tala,
      beats: piece.beats,
      profile: piece.raga,
      tradition: piece.tradition ?? 'Carnatic',
    },
    provenance: {
      kind: piece.thaat ? 'raga-study' : 'traditional-arrangement',
      composer: piece.composer,
      source: 'Svara Beat · ' + piece.id + ' · recital v1',
      review: 'Simplified teaching rendition, pending musician review',
      rights: 'Source preview only, human review pending',
    },
  });
}
export function attackLevel(doc, t, i) {
  const a = doc.annotations[i];
  const elapsed = t - a.start,
    remaining = a.end - t;
  return Math.max(0, Math.min(1, elapsed / 0.024, remaining / 0.04)) * (0.8 + 0.2 * Math.exp(-elapsed * 8));
}
export function beatGrid(piece, duration) {
  const groups = piece.groups ?? (piece.beats === 6 ? [2, 4] : [3, 2, 2]);
  if (!groups.every(n=>Number.isInteger(n)&&n>0) || groups.reduce((a,b)=>a+b,0)!==piece.beats)
    throw Error('Tala groups must fill a cycle');
  const accents = groups.map((_, i) => groups.slice(0, i).reduce((a,b)=>a+b,0));
  return Array.from({ length: Math.round((duration * piece.bpm) / 60) }, (_, i) => ({
    t: (i * 60) / piece.bpm,
    accent: accents.includes(i % piece.beats),
  }));
}
// Count consecutive stable hits once per note. Sample coverage matters, so a single
// correct frame cannot earn a hit. Keep this feedback independent of the STF grade.
export function streaks(doc, frames, tolerance) {
  let j = 0,
    combo = 0,
    peak = 0;
  const notes = doc.annotations.map(({ start, end }) => {
    let sum = 0,
      n = 0;
    for (let t = start; t < end; t += 0.025) {
      while (j + 1 < frames.length && Math.abs(frames[j + 1].t - t) < Math.abs(frames[j].t - t)) j++;
      const x = frames[j];
      if (x && x.p !== null && Math.abs(x.t - t) <= 0.045)
        sum += Math.exp(-0.5 * ((x.p - E.at(doc.paths[0], t)) / tolerance) ** 2);
      n++;
    }
    combo = sum / n >= 0.6 ? combo + 1 : 0;
    peak = Math.max(peak, combo);
    return { combo, judgement: sum / n >= 0.85 ? 'Perfect' : combo ? 'Good' : 'Miss' };
  });
  return { notes, peak };
}

// Complement fine contour agreement with sung interval accuracy. Otherwise a
// constant tone earns shape credit throughout every flat stretch in the score.
// Use only the middle of each note, without searching for a better onset.
export function recitalGrade(doc, frames, tolerance) {
  const score = A.grade(doc, frames, tolerance);
  const notes = doc.annotations;
  let k = 0,
    pairs = 0,
    credited = 0,
    previous = null;
  for (const [i, a] of notes.entries()) {
    const errors = [];
    const length = a.end - a.start;
    while (k < frames.length && frames[k].t < a.start + 0.7 * length) {
      const q = frames[k++];
      if (q.t >= a.start + 0.2 * length && Number.isFinite(q.p)) errors.push(q.p - a.p);
    }
    errors.sort((x, y) => x - y);
    const e = errors.length >= 3 ? errors[Math.floor(errors.length / 2)] : null;
    if (i && a.p !== notes[i - 1].p) {
      pairs++;
      if (e !== null && previous !== null) credited += Math.exp(-0.5 * ((e - previous) / 50) ** 2);
    }
    previous = e;
  }
  const metrics = { ...score.metrics };
  if (pairs) metrics.intonation = 0.25 * metrics.intonation + (75 * credited) / pairs;
  const total =
    Object.keys(metrics).reduce((s, k) => s + (metrics[k] ?? 0) * E.weights[k], 0) / score.gradedWeight;
  return { ...score, metrics, total, version: 'recital-1' };
}
