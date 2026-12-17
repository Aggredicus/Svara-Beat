import E from './engine.mjs';
import A from './advanced.mjs';
import B from './audio-benchmark.mjs';
import {livePitch} from './live-pitch.mjs';
import {vocalPlan} from './vocal-plan.mjs';

export const RATE=16000, HOP=.025;
export const SCENARIOS=Object.freeze({
 clean:{amp:.18,noise:.001,vibrato:8,detune:0},
 quiet:{amp:.006,noise:.0005,vibrato:8,detune:0},
 noise:{amp:.12,noise:.035,vibrato:12,detune:15},
 ornament:{amp:.16,noise:.003,vibrato:55,detune:-18},
 weakFundamental:{amp:.11,noise:.003,vibrato:6,detune:0,weak:true},
 speakerBleed:{amp:.07,noise:.003,vibrato:20,detune:75,bleed:.06},
 lateAttack:{amp:.12,noise:.008,vibrato:14,detune:10,delay:.12},
 guideOnly:{amp:0,noise:.003,vibrato:0,detune:0,bleed:.12}
});
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const rnd=x=>Math.round(x*10000)/10000;
export function renderVoice(plan,scenario='clean',seed=1,limit=4){
 if(!Object.hasOwn(SCENARIOS,scenario)||!Number.isSafeInteger(seed)||!Number.isFinite(limit)||limit<=0)throw Error('Invalid synthetic scenario');
 const s=SCENARIOS[scenario],random=rng(seed),duration=Math.min(plan.duration,limit,60),n=Math.floor(duration*RATE),samples=new Float32Array(n),reference=[],phaseOffset=random()*Math.PI*2;
 const timbre=.65+random()*.35,rate=4+random()*2,detune=s.detune+(random()-.5)*12;
 let phase=0,guide=0,previous=false,onset=0;
 for(let i=0;i<n;i++){
  const t=i/RATE,sourceTime=t-(s.delay||0),p=E.at(plan.path,sourceTime),target=E.at(plan.path,Math.max(0,t-.034));
  const voiced=p!==null&&s.amp>0;
  if(voiced&&!previous)onset=t;
  previous=voiced;
  let y=0;
  if(voiced){
   const cents=p+detune+s.vibrato*Math.sin(2*Math.PI*rate*t+phaseOffset),hz=E.frequency(cents,plan.tonicHz);
   phase=(phase+2*Math.PI*hz/RATE)%(2*Math.PI);
   // Continuous source/filter-style harmonic voice, not a sampled singer.
   const env=Math.min(1,(t-onset)/.018,(duration-t)/.03),fundamental=s.weak?.08:.8;
   y=s.amp*env*(fundamental*Math.sin(phase)+timbre*.58*Math.sin(2*phase)+.42*Math.sin(3*phase)+.19*Math.sin(4*phase)+.11*Math.sin(5*phase));
  }
  if(target!==null&&s.bleed){guide=(guide+2*Math.PI*E.frequency(target,plan.tonicHz)/RATE)%(2*Math.PI);y+=s.bleed*Math.sin(guide)}
  samples[i]=Math.max(-1,Math.min(1,y+s.noise*(2*random()-1)));
  if(i%Math.round(RATE*HOP)===0){
   const pTruth=voiced?p+detune+s.vibrato*Math.sin(2*Math.PI*rate*t+phaseOffset):null;
   // Transition windows remain in the score (difficult, centered estimation).
   reference.push({t,p:pTruth});
  }
 }
 return {samples,reference:{tonicHz:plan.tonicHz,points:reference},duration:n/RATE};
}
const POLICIES=[
 {name:'fast legacy',mode:'fast',normalize:false,threshold:.5,legacy:true},
 {name:'accurate legacy',mode:'accurate',normalize:false,threshold:.5,legacy:true},
 {name:'accurate normalized · 0.5',mode:'accurate',normalize:true,threshold:.5},
 {name:'accurate normalized · 0.65',mode:'accurate',normalize:true,threshold:.65}
];
function evaluate(fixture,policy){
 const raw=[],win=Math.round(RATE*.075),hop=Math.round(RATE*HOP),buffer=new Float32Array(win);
 for(let i=0;i<fixture.samples.length;i+=hop){
  buffer.fill(0);const from=i-Math.floor(win/2),a=Math.max(0,from),b=Math.min(fixture.samples.length,from+win);buffer.set(fixture.samples.subarray(a,b),a-from);
  const z=policy.legacy?A.ensemble(buffer,RATE,policy.mode):livePitch(buffer,RATE,policy.mode,policy.normalize);
  raw.push({t:i/RATE,p:z.hz>0&&z.confidence>=policy.threshold?E.cents(z.hz,fixture.reference.tonicHz):null});
 }
 return B.score(fixture.reference,{raw,duration:fixture.duration,tonicHz:fixture.reference.tonicHz},HOP);
}
// Select on training seeds; evaluate every frozen candidate on disjoint seeds.
// Score includes false voice on guide-only, not just pitch on voiced examples.
function runExperiment(makeFixture,seconds,progress,source){
 const scenarios=Object.keys(SCENARIOS),splits={train:[101,203],holdout:[307,409]};
 let done=0;const total=scenarios.length*4*POLICIES.length;
 function run(seeds){
  const results=POLICIES.map(p=>({policy:p.name,scenarios:[]}));
  for(const scenario of scenarios)for(const seed of seeds){
   const f=makeFixture(scenario,seed);
   POLICIES.forEach((p,i)=>{const m=evaluate(f,p);results[i].scenarios.push({scenario,seed,pitch50:m.rawPitchAccuracy50Matched,falseAlarm:m.voicing.falseAlarm,voicingF1:m.voicing.f1,overall:m.overallAccuracy50Matched});progress(++done/total)})
  }
  return results.map(r=>({...r,meanOverall:rnd(r.scenarios.reduce((a,q)=>a+(q.overall??0),0)/r.scenarios.length)}));
 }
 const train=run(splits.train),selection=[...train].sort((a,b)=>b.meanOverall-a.meanOverall)[0].policy,holdout=run(splits.holdout);
 return {format:'SvaraAdversarialEvaluation',version:1,source,splits,selection,train,holdout,seconds,notice:'Selection uses training seeds only. Held-out perturbations share the same source melody; this is not independent singer or device validation. Guide-only false positives can persist. No automatic profile change.'};
}
export function experiment(doc,pathIndex=0,tonic=doc.tonicHz,progress=()=>{}){
 const plan=vocalPlan(doc,pathIndex,tonic),seconds=Math.min(plan.duration,3);
 if(seconds<.1)throw Error('Stress test needs at least 0.1 seconds');
 return runExperiment((scenario,seed)=>renderVoice(plan,scenario,seed,seconds),seconds,progress,'synthetic harmonic voice');
}
// Actual Svara Lab PCM (or other authorized synthetic reference) gets
// independent deterministic stress perturbations; reference pitch is never
// used by the detector. Guide bleed comes from its own reference oscillator.
// For external PCM, ornament and weak-fundamental are simulated via tremolo
// and first-difference emphasis rather than claiming exact resynthesis.
export function experimentAudio(samples,reference,progress=()=>{}){
 if(!(samples instanceof Float32Array)||samples.length<1600||samples.length>960000||samples.some(x=>!Number.isFinite(x)))throw Error('Expected bounded 16 kHz mono audio');
 const seconds=Math.min(samples.length/RATE,3),n=Math.floor(seconds*RATE),original=samples.subarray(0,n),points=reference.points.filter(q=>q.t<seconds);
 if(points.length<2)throw Error('At least two aligned reference points needed');
 let peak=0;for(const x of original)peak=Math.max(peak,Math.abs(x));if(peak<.00001)throw Error('Input is silent');
 return runExperiment((scenario,seed)=>{
  const spec=SCENARIOS[scenario],random=rng(seed),out=new Float32Array(n),delay=scenario==='lateAttack'?Math.round(.12*RATE):0;
  let phase=0,j=0,previous=0;const sourcePhase=random()*2*Math.PI;
  const pointAt=t=>{while(j+1<points.length&&points[j+1].t<=t)j++;const p=points[j];return p&&Math.abs(p.t-t)<=.05?p.p:null};
  for(let i=0;i<n;i++){
   const t=i/RATE,x=i>=delay?original[i-delay]/peak:0,p=pointAt(t);
   let y=x*spec.amp;
   if(scenario==='weakFundamental')y=(x-previous)*spec.amp*2;
   if(scenario==='ornament')y*=.7+.3*Math.sin(2*Math.PI*5*t+sourcePhase);
   previous=x;
   if(p!==null&&spec.bleed){phase=(phase+2*Math.PI*E.frequency(p,reference.tonicHz)/RATE)%(2*Math.PI);y+=spec.bleed*Math.sin(phase)}
   out[i]=Math.max(-1,Math.min(1,y+spec.noise*(2*random()-1)));
  }
  const ref=points.map(q=>({...q,t:q.t+delay/RATE,p:scenario==='guideOnly'?null:q.p})).filter(q=>q.t<seconds);
  return {samples:out,duration:seconds,reference:{tonicHz:reference.tonicHz,points:ref}};
 },seconds,progress,'user-supplied synthetic PCM; commanded/unverified reference');
}
export function wav(samples,rate=RATE){
 const b=new ArrayBuffer(44+2*samples.length),v=new DataView(b);
 const str=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
 str(0,'RIFF');v.setUint32(4,b.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,samples.length*2,true);
 for(let i=0;i<samples.length;i++)v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);
 return b;
}
