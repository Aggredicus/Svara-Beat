import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import E from './engine.mjs';
import {vocalPlan} from './vocal-plan.mjs';
import B from './audio-benchmark.mjs';
import {experimentAudio} from './adversarial.mjs';
const html=readFileSync(process.argv[2]||'../lab/index.html','utf8');
const main=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)][0][1];
const api=new Function('document','window',main.slice(0,main.lastIndexOf('window.SvaraTest='))+'return {renderVocalTrajectory,vocalReference};')({},{});
const doc=E.exercise('meend'),plan=vocalPlan(doc);
const pcm=api.renderVocalTrajectory(plan,'aa'),n=Math.floor(pcm.data.length/2),samples=Float32Array.from({length:n},(_,i)=>(pcm.data[2*i]+pcm.data[2*i+1])/2);
const refText=api.vocalReference(plan),ref=B.reference(refText,{kind:'f0',start:0,duration:n/16000,sa:plan.tonicHz,nulls:'unvoiced'});
const report=B.run(samples,16000,refText,{audioStart:0,referenceStart:0,duration:n/16000,sa:plan.tonicHz,kind:'f0',nulls:'unvoiced'});
const stress=experimentAudio(samples,ref);
console.log(JSON.stringify({actualSvaraLabRenderer:true,duration:n/16000,baseline:report.results.map(x=>({mode:x.mode,pitch50:x.metrics.rawPitchAccuracy50Matched,median:x.metrics.medianAbsoluteCents})),train:stress.train.map(x=>[x.policy,x.meanOverall]),holdout:stress.holdout.map(x=>[x.policy,x.meanOverall]),selection:stress.selection,quiet:stress.holdout.map(x=>[x.policy,x.scenarios.filter(q=>q.scenario==='quiet').map(q=>q.pitch50)])},null,2));

assert.ok(report.results.every(x=>x.metrics.rawPitchAccuracy50Matched>.9));
assert.ok(stress.holdout[2].meanOverall>stress.holdout[0].meanOverall+.05);
