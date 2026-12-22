import assert from 'node:assert/strict';
import {catalog, filterCatalog, forStudy} from './recordings.mjs';
import {buildTrace, noteName} from './recording-trace.mjs';
import {pieces} from './recital.mjs';
import {ragas} from './ragas.mjs';
import E from './engine.mjs';

assert.equal(catalog.length,21);
assert.equal(new Set(catalog.map(c=>c.id)).size,21);
assert.ok(pieces.every(p=>forStudy(p.id)?.takes.length===6));
assert.equal(ragas.filter(r=>forStudy(r.id)).length,11);
assert.equal(filterCatalog('kaafi','')[0].raga,'Kafi');
assert.equal(filterCatalog('Deepa','Gītam').length,7);
assert.equal(filterCatalog('durga','').length,2);
assert.equal(filterCatalog('Purvi','Lesson')[0].title,'Rag Poorwi');
const takes = catalog.flatMap(c=>c.takes||[]);
assert.equal(new Set(takes.map(t=>t.url)).size,42);
assert.ok(takes.every(t=>t.url.startsWith('https://www.shivkumar.org/music/basics/deepa/') && t.hz>170 && t.hz<235));
const videos = catalog.filter(c=>c.embed);
assert.equal(new Set(videos.map(c=>c.embed)).size,9);
assert.ok(videos.every(c=>new URL(c.embed).origin==='https://www.youtube-nocookie.com'));
const lessons = catalog.filter(c=>c.license);
assert.equal(lessons.length,5);
assert.ok(lessons.every(c=>new URL(c.url).origin==='https://upload.wikimedia.org' && c.page.endsWith(c.url.split('/').pop())));
const sr = 16000;
const doc = E.analyze(Float32Array.from({length:sr*2},(_,i)=>
  i>sr*.8 && i<sr*1.2 ? 0 : .3*Math.sin(2*Math.PI*(i<sr ? 220 : 330)*i/sr)),sr,220);
const trace = buildTrace(doc, 1.5);
assert.equal(trace.end,3.5);
assert.deepEqual(trace.notes.map(n=>n.label),['Sa','Pa']);
assert.equal(E.at(trace.path,1),null);
assert.equal(noteName(-100),'Nị');
assert.equal(noteName(100),'Re♭');
assert.throws(()=>buildTrace({raw:[],duration:1},0),/steady notes/);
console.log('Recording catalog, study links, estimate labels and silence checks passed');

import {vocalPiece, vocalChart, gameAudio} from './vocal-game.mjs';
import {recitalGrade} from './recital.mjs';
const samples = Float32Array.from({length:sr*4},(_,i)=>
  i>sr*1.6 && i<sr*2.4 ? 0 : .3*Math.sin(2*Math.PI*(i<sr*2 ? 220 : 330)*i/sr));
const input = {doc:E.analyze(samples,sr,220),samples,sampleRate:sr,id:'test',title:'Test',raga:'Example',offset:13};
const piece = vocalPiece(input);
assert.equal(piece.phrases.length,2);
assert.deepEqual(vocalChart(piece).annotations.map(a=>a.label),['Sa','Pa']);
assert.equal(E.at(vocalChart(piece).paths[0],2),null);
assert.throws(()=>vocalPiece({...input,samples:samples.slice(0,sr)}),/match/);
for (const [i,hz] of [[0,220],[1,330]]) {
  const chart = vocalChart(piece,i);
  const grade = recitalGrade(chart,chart.paths[0],50);
  assert.ok(grade.total>95);
  assert.equal(chart.annotations[0].phrase,i);
  for (const speed of [1,.75,.5]) {
    const pcm = gameAudio(piece,chart,speed);
    assert.ok(Math.abs(pcm.length/sr*speed-chart.duration)<.001);
    assert.ok(Math.abs(E.detect(pcm.slice(4800,6400),sr).hz-hz)<2);
  }
}
console.log('Vocal game checks passed for audio alignment, rests, grading and three speeds');
