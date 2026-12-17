// Recital regressions. All score traces below are synthetic, sampled from the guide.
import assert from 'node:assert/strict';
import {pieces, arrange, syllable, recitalGrade, beatGrid, attackLevel, streaks} from './recital.mjs';
import E from './engine.mjs';
import A from './advanced.mjs';
import S from './security.mjs';

// Reference counts from the musical readings in GEETAM.md and CONCERT.md.
// Columns: number of phrases, beats including holds, separate note attacks.
const counts = {
  'sri-gananatha': [15, 180, 168],
  'kunda-goura': [12, 144, 129],
  'kereya-neeranu': [10, 140, 136],
  padumanabha: [22, 308, 267],
  'vara-veena': [11, 126, 104],
  kamalajadala: [8, 98, 84],
  'aanale-kara': [12, 147, 130]
};
const pitches = {
  'd,': -400, 'D,': -300, S: 0, r: 100, R: 200, G: 400, m: 500, M: 600,
  P: 700, d: 800, D: 900, N: 1100, "S'": 1200, "r'": 1300, "R'": 1400,
  "G'": 1600, "m'": 1700
};
assert.deepEqual(pieces.map(p => p.id).sort(), Object.keys(counts).sort());
assert.equal(pieces[0].title, 'Sri Gananatha');
assert.equal(new Set(Object.values(pitches).map(p => syllable(p))).size, Object.keys(pitches).length,
  'Svara labels distinguish pitch variants and octaves');

function close(actual, expected, message) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < 1e-6,
    message + ' (expected ' + expected + ', got ' + actual + ')');
}

function roundTrip(doc) {
  const restored = S.document(S.parse(JSON.stringify(doc)));
  assert.deepEqual(restored, doc);
  assert.ok(restored.paths[0].every(q => Number.isFinite(q.p)), 'No gaps on the sung path');
}

let phrases = 0, attacks = 0, beats = 0;
for (const piece of pieces) {
  const song = arrange(piece);
  roundTrip(song);
  assert.equal(song.tonicHz, 220);
  const dt = 60 / piece.bpm;
  const cycle = {Rupaka: 6, 'Tisra Triputa': 7}[piece.tala];
  assert.equal(piece.beats, cycle);
  let offset = 0, index = 0;
  for (const [i, phrase] of piece.phrases.entries()) {
    const tag = piece.id + ' phrase ' + (i + 1);
    const tokens = phrase.notes.trim().split(/\s+/);
    assert.ok(phrase.name.trim() && tokens.length && tokens[0] !== '.', tag + ' starts on an attack');
    assert.equal(tokens.length % cycle, 0, tag + ' ends on a cycle boundary');
    const solo = arrange(piece, 164.81, i);
    roundTrip(solo);
    assert.equal(solo.tonicHz, 164.81, tag + ' preserves a different Sa');
    close(solo.duration, tokens.length * dt, tag + ' duration');
    let k = 0;
    for (let j = 0; j < tokens.length; j++) {
      const token = tokens[j];
      if (token === '.') continue;
      let end = j + 1;
      while (tokens[end] === '.') end++;
      assert.ok(Object.hasOwn(pitches, token), tag + ' unknown token ' + token);
      const pitch = pitches[token];
      // Independent clocks. The isolated phrase starts at zero, even on a repeat.
      for (const [doc, note, start] of [[song, song.annotations[index], offset], [solo, solo.annotations[k], 0]]) {
        assert.equal(note.phrase, i, tag);
        assert.equal(note.p, pitch, tag + ' target');
        assert.equal(note.label, syllable(pitch), tag + ' cue');
        close(note.start, (start + j) * dt, tag + ' onset');
        close(note.end, (start + end) * dt, tag + ' release');
        // Check every beat within a held note, clear of the transition at its tail.
        for (let b = j; b < end; b++) {
          close(E.at(doc.paths[0], (start + b + 0.4) * dt), pitch, tag + ' beat ' + b);
        }
      }
      index++;
      k++;
    }
    assert.equal(k, solo.annotations.length, tag + ' isolated attacks');
    close(E.at(solo.paths[0], solo.duration), solo.annotations.at(-1).p, tag + ' no glide into next phrase');
    offset += tokens.length;
  }
  assert.equal(index, song.annotations.length);
  assert.deepEqual([piece.phrases.length, offset, index], counts[piece.id], piece.id);
  close(song.duration, offset * dt, piece.id + ' total duration');
  const grid = beatGrid(piece, song.duration);
  assert.equal(grid.length, offset);
  const accents = cycle === 6 ? [0, 2] : [0, 3, 5];
  grid.forEach(({t, accent}, i) => {
    close(t, i * dt, piece.id + ' metronome');
    assert.equal(accent, accents.includes(i % cycle), piece.id + ' group accent');
  });
  beats += offset;
  phrases += piece.phrases.length;
  attacks += index;
}

// A reprise has the same melody but must be reachable as a separate memory cue.
const veena = pieces.find(p => p.id === 'vara-veena');
const opening = arrange(veena, 220, 0);
const reprise = arrange(veena, 220, veena.phrases.length - 1);
assert.deepEqual(opening.paths, reprise.paths);
assert.notEqual(opening.annotations[0].phrase, reprise.annotations[0].phrase);
assert.deepEqual(opening.annotations.map(q => q.p), [400, 400, 700, 700, 900, 700, 1200, 1200]);
assert.ok(opening.paths[0].some(q => q.p > 400 && q.p < 700), 'Intermediate pitches in Ga to Pa glide');

// Adjacent Ga attacks break the guide envelope. The held Pa does not.
assert.equal(attackLevel(opening, opening.annotations[1].start, 1), 0);
assert.ok(attackLevel(opening, opening.annotations[2].start + 60 / veena.bpm, 2) > .7);
for (const bad of [-2, 2.5, veena.phrases.length]) assert.throws(() => arrange(veena, 220, bad));
for (const notes of ['S R', '. R G P D S', 'S R G P D ?']) {
  assert.throws(() => arrange({...veena, phrases: [{notes}]}));
}
assert.throws(() => arrange(veena, NaN));

for (const doc of [opening, arrange(pieces[0])]) {
  const trace = Array.from({length: Math.floor(doc.duration / .025) + 1}, (_, i) => {
    const t = i * .025;
    return {t, p: E.at(doc.paths[0], t)};
  });
  const perfect = streaks(doc, trace, 50);
  assert.equal(perfect.peak, doc.annotations.length, 'Exactly one hit per attack');
  assert.ok(perfect.notes.every(note => note.judgement === 'Perfect'));
  assert.equal(streaks(doc, trace.slice(0, 1), 50).peak, 0, 'A single frame cannot earn a hit');
  const interrupted = streaks(doc, trace.map(({t, p}) => ({
    t, p: t >= doc.annotations[1].start && t < doc.annotations[1].end ? null : p
  })), 50);
  assert.equal(interrupted.notes[1].judgement, 'Miss');
  assert.equal(interrupted.notes[2].combo, 1, 'A miss breaks the run');
  const sung = recitalGrade(doc, trace, 50);
  assert.ok(sung.total>99&&sung.metrics.intonation>99);
  assert.deepEqual(sung,recitalGrade(doc,trace,50));
  assert.equal(recitalGrade(doc,[],50).total,0);
  const flat=recitalGrade(doc,trace.map(q=>({...q,p:0})),50);
  assert.ok(flat.metrics.intonation<35,'Holding Sa cannot pass changing intervals');
  const score = A.grade(doc, trace);
  assert.deepEqual(A.grade(doc, trace), score, 'Deterministic replay');
  assert.ok(score.total > 99 && score.metrics.pitch > 99, 'Aligned synthetic reference');
  assert.equal(score.metrics.pronunciation, null);
  assert.equal(A.grade(doc, []).total, 0);
  assert.ok(A.grade(doc, trace.map(({t, p}) => ({t, p: p + 1200}))).metrics.pitch < 1,
    'Octave errors are penalized');
  assert.ok(A.grade(doc, trace.map(({t, p}) => ({t: t + .2, p}))).metrics.rhythm < score.metrics.rhythm,
    'Late entrance and shifted note changes reduce rhythm score');
}
console.log('Recital regression passed (synthetic traces)', {pieces: pieces.length, phrases, attacks, beats});
