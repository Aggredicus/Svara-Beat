import assert from 'node:assert/strict';
import {ragas} from './ragas.mjs';
import {arrange, beatGrid, recitalGrade} from './recital.mjs';
import E from './engine.mjs';

const openings = [
  [-1,2,4,6,9,11,12], [4,2,4,7,9,11,12], [10,9,5,7,9,5,4],
  [0,8,7,8,5,7], [4,6,7,4,5,4], [0,9,6,9,6,4,1],
  [0,0,2,2,3,3,5,5], [2,5,7,10,8,7], [5,3,0,1,0], [-4,-1,0,1,3],
];
assert.equal(new Set(ragas.map(p=>p.id)).size,14);
assert.equal(new Set(ragas.map(p=>p.thaat)).size,10);
for(const [i,p] of ragas.entries()){
  const song=arrange(p,196);
  assert.equal(song.pedagogy.tradition,'Hindustani');
  assert.equal(song.tonicHz,196);
  assert.equal(beatGrid(p,song.duration).filter(b=>b.accent).length,6);
  for(const k of [0,1,2]){
    const line=arrange(p,196,k);
    const ns=line.annotations;
    assert.equal(line.duration,8*(60/84));
    assert.deepEqual(ns.map(n=>n.p),song.annotations.filter(n=>n.phrase===k).map(n=>n.p));
    if(k===0 && i<10) assert.deepEqual(ns.map(n=>n.p/100),openings[i]);
    if(k) assert.equal(ns.at(-1).p,k===1?1200:0);
    const frames=Array.from({length:Math.ceil(line.duration/.025)},(_,j)=>({t:j*.025,p:E.at(line.paths[0],j*.025)}));
    assert.ok(recitalGrade(line,frames,50).total>98,p.title+' '+k);
  }
}
assert.deepEqual(arrange(ragas[0],220,0).annotations.map(n=>n.label),['Nị','Re','Ga','Ma♯','Dha','Ni','Sa′']);
console.log('14 rāgas · 42 individual phrases and full arrangements passed');

import { toneCue } from './tone-cue.mjs';
for (const speed of [.5,.75,1]) {
  for (const p of ragas) {
    const ns = arrange(p).annotations;
    for (const [i,n] of ns.entries()) {
      const start = toneCue(ns,n.start,speed);
      assert.equal(start.current,n);
      assert.equal(start.next,ns[i+1]);
      assert.equal(start.shift,0);
      const handoff = toneCue(ns,n.end - .08*speed,speed);
      assert.ok(Math.abs(handoff.shift - (start.next ? .5 : 0))<1e-9);
      assert.equal(toneCue(ns,n.end - .08*speed,speed,true).shift,0);
      assert.equal(toneCue(ns,n.end,speed)?.current,ns[i+1]);
    }
  }
}
console.log('Syllable handoff passed at all three speeds, including holds, repeats and reduced motion');
