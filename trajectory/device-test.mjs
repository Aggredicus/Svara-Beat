import assert from 'node:assert/strict';
import {summarize,describe,tones,duration,toneSeconds,micError,direction} from './device.mjs';
import {practicePitch} from './live-pitch.mjs';

// Synthetic control cases with deliberate speaker bleed and delayed guide.
function fixture({hum=true,noise=false,leaks=0,delay=.215}={}){
 const data=[];
 for(let i=0;i<duration*40;i++){
  const t=i/40;
  const audible=tones.slice(0,leaks).find(({start})=>t>=start+delay&&t<start+delay+toneSeconds);
  const hz=audible?.hz??(noise||hum&&t>5?220:0);
  data.push({t,hz,rms:hz?.05:0,confidence:hz?1:0,drawMs:65,ageMs:42});
 }
 return data;
}
assert.equal(summarize(fixture()).result,'low');
assert.equal(summarize(fixture({hum:false})).result,'weak');
assert.equal(summarize(fixture({noise:true,leaks:2})).result,'noisy');
assert.equal(summarize(fixture({leaks:1})).result,'possible');
assert.equal(summarize(fixture({leaks:3,delay:.45})).result,'bleed');
assert.equal(summarize([]).result,'insufficient');
assert.equal(summarize(fixture().filter(f=>f.t<3)).result,'insufficient');
const a=summarize(fixture({leaks:3}),{route:'raw',rate:48000,deviceId:'secret',session:'secret',tracking:'secret',calibration:{delayMs:110,validationDb:9,taps:'secret'}});
assert.equal(a.result,'bleed');assert.equal(a.quiet.levelDbfs,null);
assert.equal(a.drawP95Ms,65);assert.equal(a.deliveryP95Ms,42);
assert.equal(a.calibrationDelayMs,110);
assert.ok(Math.abs(a.detectedOnsetLagMs-215)<26);
assert.doesNotMatch(JSON.stringify(a),/secret|"hz"|"rms"|"confidence"|"t"|"taps"/);
assert.match(describe(a),/headphones/);
assert.match(micError({name:'NotFoundError'}),/Connect/);
assert.match(micError({name:'NotAllowedError'}),/Allow/);
assert.match(micError({name:'NotReadableError'}),/Close/);
assert.match(direction(.25),/room/);assert.match(direction(3),/silent/);assert.match(direction(5),/Hum/);
// Verify the real pitch estimator on the same synthetic windows.
const rendered=fixture({leaks:3}).map(row=>{
 const samples=Float32Array.from({length:1200},(_,i)=>.05*Math.sin(2*Math.PI*row.hz*i/16000));
 return {...row,...practicePitch(samples,16000,'accurate')};
});
assert.equal(summarize(rendered).result,'bleed');
console.log('Device audio controls passed (synthetic, no physical microphone).');
