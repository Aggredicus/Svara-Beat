import assert from 'node:assert/strict';
import {
  dayNumber,
  daily,
  cueGain,
  loadReviews,
  advance,
  updateReviews,
  reviewPlan,
  pronunciationGrade,
} from './memory.mjs';
const pieces = [{ phrases: [{}, {}] }, { phrases: [{}, {}, {}] }];
assert.equal(dayNumber(new Date(2026, 2, 9)) - dayNumber(new Date(2026, 2, 8)), 1);
assert.equal(dayNumber(new Date(2026, 11, 18, 23)), dayNumber(new Date(2026, 11, 18, 0)));
assert.deepEqual(daily(pieces, 100), { index: 0, phrase: 0 });
assert.deepEqual(daily(pieces, 101), { index: 1, phrase: 2 });
assert.deepEqual(daily(pieces, 102), { index: 0, phrase: 1 });
assert.equal(cueGain(0.25, 1), 1);
assert.ok(Math.abs(cueGain(0.5, 1) - 0.5) < 1e-9);
assert.equal(cueGain(0.75, 1), 0);
for (const x of [
  null,
  '{',
  '{}',
  '[{},null]',
  '[{"quality":99,"mode":"memory","day":9,"due":16,"level":99}]',
]) {
  assert.deepEqual(loadReviews(x, pieces[0]), [null, null]);
}
const a = advance(null, 90, 'guided', 100);
assert.equal(a.due, 101);
assert.equal(reviewPlan([a], 101).nextMode, 'fade');
const b = advance(a, 90, 'fade', 101);
assert.equal(reviewPlan([b], 102).nextMode, 'memory');
const first = advance(b, 90, 'memory', 102);
assert.equal(first.level, 1);
assert.equal(first.due, 103);
assert.deepEqual(advance(first, 90, 'memory', 102), first);
const second = advance(first, 95, 'memory', 103);
assert.equal(second.due, 106);
assert.deepEqual(advance(second, 100, 'guided', 105), second);
assert.equal(advance(second, 100, 'memory', 104).due, 106);
const miss = advance(second, 40, 'memory', 105);
assert.equal(miss.due, 105);
assert.equal(miss.level, 0);
assert.deepEqual(advance(miss, 80, 'memory', 105), {
  mode: 'memory',
  day: 105,
  due: 106,
  level: 1,
  quality: 80,
});
const s = reviewPlan([second, miss], 105);
assert.equal(s.retained, 1);
assert.equal(s.due, 1);
assert.equal(s.next.phrase, 1);
assert.equal(s.nextMode, 'fade');
const result = updateReviews(
  [second, null, null],
  [{ phrase: 1 }, { phrase: 1 }, { phrase: 2 }],
  [{ judgement: 'Perfect' }, { judgement: 'Good' }, { judgement: 'Miss' }],
  'guided',
  105,
);
assert.equal(result[1].quality, 88);
assert.equal(result[2].quality, 0);
assert.deepEqual(result[0], second);
assert.deepEqual(loadReviews(JSON.stringify(result), pieces[1]), result);
assert.equal(reviewPlan(result, 105).next.phrase, 2);
for (const bad of [[], [2, 2], [1, null, 2], [2, 2, 3]]) assert.equal(pronunciationGrade(bad), null);
assert.equal(pronunciationGrade([2, 1, 0]), 50);
assert.equal(pronunciationGrade([2, 2, 2]), 100);
console.log('Recital review schedule, local records, fading and self-rating passed');
