import E from './engine.mjs';
import A from './advanced.mjs';
import S from './security.mjs';
import X from './conversion.mjs';

const RATE=16000, MAX_SECONDS=60, MODES=['fast','accurate'];
const finite=Number.isFinite;
const divide=(a,b)=>b?a/b:null;
const median=xs=>{const a=[...xs].sort((x,y)=>x-y);return a.length?(a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2:null};
function window(start,duration){
 if(!finite(start)||start<0||!finite(duration)||duration<.1||duration>MAX_SECONDS)throw Error('Choose a nonnegative start and a 0.1–60 second interval');
 return start+duration;
}
function reference(text,{kind,start,duration,sa,nulls}){
 const end=window(start,duration);
 if(!['f0','stf'].includes(kind)||!['unknown','unvoiced'].includes(nulls))throw Error('Choose reference format and null semantics');
 let d,raw;
 if(kind==='f0'){
  d=X.f0(text,{start,end,sa});raw=d.raw.filter(q=>q.t<duration-1e-9);
 }else{
  d=S.importDocument(text);
  if(!d.raw?.length)throw Error('Reference STF needs actual raw frames, not an interpolated practice path');
  if(end>d.duration+1e-8)throw Error('Reference interval exceeds the STF duration');
  raw=d.raw.filter(q=>q.t>=start&&q.t<end-1e-9).map(q=>({...q,t:q.t-start}));
 }
 const observed=raw.length,excludedUnknown=raw.filter(q=>q.p===null&&nulls==='unknown').length;
 const points=raw.filter(q=>q.p!==null||nulls==='unvoiced').map(q=>({t:q.t,p:q.p}));
 if(points.length<2)throw Error('At least two evaluable reference samples required');
 return {points,tonicHz:d.tonicHz,observed,excludedUnknown,firstTime:points[0].t,lastTime:points.at(-1).t,kind,nulls};
}
// Evaluate raw detector frames only. Never score interpolated paths or the
// artificial endpoint appended by E.analyze. A nearest frame can serve more
// than one reference sample; metrics are reference-sample weighted.
function score(ref,est,hop){
 if(!finite(hop)||hop<=0||!est.raw?.length)throw Error('Missing detector frames');
 const frames=est.raw.filter(q=>q.t<est.duration-1e-9);
 const shift=1200*Math.log2(ref.tonicHz/est.tonicHz);
 let tp=0,tn=0,fp=0,fn=0,unmatched=0,p25=0,p50=0,c50=0,j=0;
 const errors=[],offsets=[];
 for(const q of ref.points){
  while(j+1<frames.length&&Math.abs(frames[j+1].t-q.t)<Math.abs(frames[j].t-q.t))j++;
  const z=frames[j],delta=z?Math.abs(z.t-q.t):Infinity;
  if(delta>hop/2+1e-8){unmatched++;continue}
  offsets.push(delta*1000);
  if(q.p===null){if(z.p===null)tn++;else fp++;continue}
  if(z.p===null){fn++;continue}
  tp++;const e=z.p-(q.p+shift),a=Math.abs(e);
  errors.push(e);if(a<=25+1e-8)p25++;if(a<=50+1e-8)p50++;
  if(Math.min(a%1200,1200-a%1200)<=50+1e-8)c50++;
 }
 const matched=tp+tn+fp+fn;
 return {referenceSamples:ref.points.length,matched,unmatched,alignmentCoverage:divide(matched,ref.points.length),
  medianAlignmentMs:median(offsets),voicing:{tp,tn,fp,fn,recall:divide(tp,tp+fn),falseAlarm:divide(fp,fp+tn),f1:divide(2*tp,2*tp+fp+fn)},
  rawPitchAccuracy25Matched:divide(p25,tp+fn),rawPitchAccuracy50Matched:divide(p50,tp+fn),
  rawChromaAccuracy50Matched:divide(c50,tp+fn),overallAccuracy50Matched:divide(p50+tn,matched),
  medianAbsoluteCents:median(errors.map(Math.abs)),medianSignedCents:median(errors),
  rmseCents:errors.length?Math.sqrt(errors.reduce((s,e)=>s+e*e,0)/errors.length):null};
}
function run(samples,sampleRate,refText,settings,progress=()=>{}){
 const {audioStart,referenceStart,duration,sa,kind,nulls}=settings;
 window(audioStart,duration);window(referenceStart,duration);
 if(sampleRate!==RATE||!(samples instanceof Float32Array)||samples.length!==Math.round(duration*sampleRate)||samples.length>MAX_SECONDS*RATE||samples.some(x=>!finite(x)))throw Error('Invalid bounded mono benchmark audio');
 if(!finite(sa)||sa<55||sa>880)throw Error('Confirm Sa in 55–880 Hz');
 const actualDuration=samples.length/sampleRate;
 const ref=reference(refText,{kind,start:referenceStart,duration:actualDuration,sa,nulls});
 const results=[];
 for(const mode of MODES){
  const start=performance.now();
  const est=E.analyze(samples,sampleRate,sa,v=>progress({mode,value:v}),(x,sr)=>A.ensemble(x,sr,mode));
  const elapsedMs=performance.now()-start;
  results.push({mode,algorithm:mode==='fast'?'YIN':'YIN + autocorrelation ensemble',analysisMs:elapsedMs,detectorFrames:est.raw.length-1,
   metrics:score(ref,est,Math.round(sampleRate*.025)/sampleRate)});
 }
 return {format:'SvaraAudioBenchmark',version:'0.1',protocol:'native-raw-nearest-half-hop-v1',
  settings:{audioStart,referenceStart,duration:actualDuration,tonicHz:sa,sampleRate,windowMs:75,hopMs:25,referenceKind:kind,nullSemantics:nulls},
  reference:{observedSamples:ref.observed,evaluableSamples:ref.points.length,excludedUnknown:ref.excludedUnknown,firstEvaluableTime:ref.firstTime,lastEvaluableTime:ref.lastTime},
  results,referenceVerified:false,publicReleaseApproved:false,
  notice:'User-supplied reference and alignment are unverified. Matched-only metrics use observed reference samples (not time weighting); unmatched samples reduce alignment coverage and do not mean silence. Pitch and chroma use absolute Hz via cents, independent of reference tonic. Timing is local analysis computation only, not real-time microphone latency. One paired excerpt is not a population benchmark.'};
}
export default {RATE,MAX_SECONDS,reference,score,run};
