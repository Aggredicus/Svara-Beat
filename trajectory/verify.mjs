import './recordings-test.mjs';
import './ragas-test.mjs';
import './recital-test.mjs';
import E from './engine.mjs';
const regression = function regression(E){
 let checks=0,worst=0;const assert=(ok,m)=>{if(!ok)throw Error(m);checks++},throws=(f,m)=>{let caught=false;try{f()}catch{caught=true}assert(caught,m)};
 for(const sr of [44100,48000,96000])for(let m=37;m<=79;m++){let f=440*2**((m-69)/12),a=Float32Array.from({length:Math.round(sr*.075)},(_,i)=>.15*Math.sin(2*Math.PI*f*i/sr)+.08*Math.sin(4*Math.PI*f*i/sr)+.045*Math.sin(6*Math.PI*f*i/sr));let hz=E.detect(a,sr).hz,err=hz?Math.abs(E.cents(hz,f)):Infinity;worst=Math.max(worst,err);assert(err<12,"synthetic pitch "+m+" at "+sr)}
 assert(E.detect(new Float32Array(3600),48000).hz===0,"silence");
 for(const k of ["foundations","alankar","meend","andolan","agility","phrase"]){let d=E.exercise(k),frames=Array.from({length:Math.floor(d.duration/.025)+1},(_,i)=>({t:i*.025,p:E.at(d.paths[0],i*.025)}));assert(E.score(d,frames).total>99,"perfect trace");assert(E.score(d,[]).total===0,"no input");assert(E.score(d,frames.map(q=>({...q,p:q.p+200}))).metrics.pitch<1,"pitch error");assert(E.validate(JSON.parse(JSON.stringify(d))).title===d.title,"round trip");assert(E.score(d,frames).metrics.pronunciation===null,"ungraded pronunciation");assert(E.score(d,frames).gradedWeight===90,"graded weight")}
 let raw=Array.from({length:300},(_,i)=>({t:i/100,p:i>100&&i<130?null:Math.sin(i/20)*180})),c=E.simplify(raw,5);assert(raw.every(q=>q.p===null?E.at(c,q.t)===null:Math.abs(E.at(c,q.t)-q.p)<=5.000001),"compression bound");
 assert(E.fromCSV("time,hz\n0,220\n1,440",220).raw[1].p===1200,"CSV");assert(Math.abs(E.cents(E.frequency(137,220),220)-137)<1e-9,"pitch conversion");
 const d={format:"STF",version:"0.1",title:"Fixture",tonicHz:220,duration:1,paths:[[{t:0,p:0},{t:1,p:0}],[{t:0,p:200},{t:1,p:200}]]};
 const f=Array.from({length:40},(_,i)=>({t:i*.025,p:200}));assert(E.score(d,f).path===1,"alternate path");assert(E.score(d,f).total>99,"alternative accuracy");assert(E.score(d,f).total===E.score(d,f).total,"deterministic");
 for(const invalid of [{...d,version:"9"},{...d,tonicHz:0},{...d,duration:NaN},{...d,paths:[[{t:0,p:0},{t:0,p:200}]]},{...d,paths:[[{t:0,p:0},{t:1,p:5000}]]},{...d,paths:[[{t:0,p:0},{t:.5,p:0}]]},{...d,raw:[{t:0,p:0,confidence:2}]}])throws(()=>E.validate(invalid),"reject malformed STF");
 throws(()=>E.fromCSV("time,hz\n0,220\n0,440",220),"reject duplicate timestamps");
 throws(()=>E.fromCSV("time,hz\n0,220\n1,-20",220),"reject negative Hz");
 let sr=16000,samples=Float32Array.from({length:sr*2},(_,i)=>i<sr*.5||i>=sr*1.5?0:.2*Math.sin(2*Math.PI*220*i/sr)),progress=0;
 let a=E.analyze(samples,sr,220,x=>progress=x);assert(progress===1,"progress completed");assert(a.raw.length===81,"raw frames");assert(a.raw.filter(q=>q.t>.7&&q.t<1.3).every(q=>q.p!==null&&Math.abs(q.p)<12),"offline pitch");assert(a.raw.filter(q=>q.t<.3||q.t>1.7).every(q=>q.p===null),"offline silence");assert(a.raw.every(q=>q.p===null?E.at(a.paths[0],q.t)===null:Math.abs(E.at(a.paths[0],q.t)-q.p)<=8.00001),"offline compression");
 return {checks,worstCents:worst,compression:{before:raw.length,after:c.length}};
};
console.log('Synthetic regression checks:', JSON.stringify(regression(E)));

// Import and syntax smoke checks catch missing browser module dependencies.
import A from './advanced.mjs';
import D from './datasets.mjs';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../studio.html',import.meta.url),'utf8');
const studioSource=readFileSync(new URL('../studio.mjs',import.meta.url),'utf8');
for(const m of studioSource.matchAll(/^import\s+\w+\s+from\s+['"](.+?)['"];?$/gm))await import(new URL(m[1],new URL('../studio.html',import.meta.url)));
const integration=function integration(E,A,D,html){
 let count=0;const ok=(x,m)=>{if(!x)throw Error(m);count++},reject=f=>{let yes=false;try{f()}catch{yes=true}ok(yes,"malformed data rejected")};
 let script=studioSource,ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
 ok(new Set(ids).size===ids.length,"unique DOM IDs");for(let m of script.matchAll(/\$\('([^']+)'\)/g))ok(ids.includes(m[1]),"missing DOM id "+m[1]);
 new Function(script.replace(/^\s*import .+$/gm,"").replaceAll("import.meta.url",JSON.stringify("https://example.invalid/studio.mjs")));ok(true,"studio script syntax");
 let d=D.saraga("0\t220\n0.5\t0\n1\t440",220);ok(d.raw[2].p===1200&&d.raw[1].p===null,"pitch and unvoiced");ok(d.provenance.rights==="restricted/unreviewed","restricted data");
 let rod=D.intervals("0.1\t0.4\tMeend","rod",1),phrases=D.intervals("0.2\t2\t0.5\tS R G","phrases",1),sama=D.intervals("0\n0.5\n0.5","sama",1);ok(rod[0].label==="Meend","ROD");ok(phrases[0].flag===2&&Math.abs(phrases[0].end-.7)<1e-8,"phrase");ok(sama.length===2&&sama[0].event,"sama");ok(A.validateMetadata({...d,annotations:[...rod,...phrases,...sama]})!==null,"metadata");
 reject(()=>D.saraga("0 220\n0 440",220));reject(()=>D.saraga("0 -1\n1 440",220));reject(()=>D.intervals("0.1\t2\tMeend","rod",1));reject(()=>D.intervals("0.1\t3\t.3\tSR","phrases",1));reject(()=>D.intervals(".8\n.2","sama",1));
 let worstFast=0,worstEnsemble=0;for(const sr of [16000,44100,48000])for(let m=40;m<=76;m+=3){let f=440*2**((m-69)/12),x=Float32Array.from({length:Math.round(sr*.075)},(_,i)=>.2*Math.sin(2*Math.PI*f*i/sr)+.08*Math.sin(4*Math.PI*f*i/sr));let fast=E.detect(x,sr),ensemble=A.ensemble(x,sr),a=fast.hz?Math.abs(E.cents(fast.hz,f)):Infinity,b=ensemble.hz?Math.abs(E.cents(ensemble.hz,f)):Infinity;worstFast=Math.max(worstFast,a);worstEnsemble=Math.max(worstEnsemble,b);ok(a<15&&b<15,"paired detector test")}
 let sym=A.symbolic("S R G P - G R S",220,90);ok(A.grammar(sym.paths[0],sym.duration,"Bhupali").coverage>99,"scale");ok(A.beats("Teental",60,17).at(-1).cycle===2,"tala");ok(A.beats("Free",90,10).length===0,"free");ok(A.match([0,1],[0,1]).score===100,"rhythm");ok(A.match([0,1],[.2,1.2]).score<60,"late");ok(Math.abs(E.frequency(A.rebase(sym,440).paths[0][0].p,440)-220)<.001,"rebase");ok(A.rights({id:"x",rights:{}}).eligible===false,"rights reject");ok(A.evaluate(sym.paths[0],sym.paths[0]).rawPitchAccuracy===1,"benchmark");let f=Array.from({length:Math.floor(sym.duration/.025)+1},(_,i)=>({t:i*.025,p:E.at(sym.paths[0],i*.025)}));ok(A.grade(sym,f).total>98,"exact grade");ok(A.grade(sym,[]).total===0,"silence");ok(A.adaptive({metrics:{pitch:95,rhythm:50,intonation:80}})==="alankar","adaptive");ok(A.ornaments(E.exercise("meend").paths[0],4.5).some(q=>q.kind==="glide-like"),"ornament");ok(A.tonicCandidates(Array.from({length:20},(_,i)=>({t:i/10,p:0,confidence:1})),220)[0].hz===220,"tonic");
 return {count,worstFast,worstEnsemble}
};
console.log('Studio integration:',JSON.stringify(integration(E,A,D,html)));

import {FrameWindow} from './streaming.mjs';
let windowChecks=0;for(const rate of [8000,16000,44100,48000,96000]){const w=new FrameWindow(rate),data=Float32Array.from({length:w.size+8*w.hop},(_,i)=>i);let count=0;for(let i=0;i<data.length;i+=128)w.push(data.subarray(i,i+128),i,(end,snapshot)=>{const x=snapshot();if(x.length!==w.size||x[0]!==end-w.size||x.at(-1)!==end-1||end!==w.size+count*w.hop)throw Error('Audio window integrity');count++;windowChecks++});if(count!==9)throw Error('Incorrect frame count');w.push(new Float32Array(w.size-1),data.length+10,()=>{throw Error('Discontinuous capture not reset')});w.push(new Float32Array(1),data.length+10+w.size-1,end=>{if(end!==data.length+10+w.size)throw Error('Incorrect discontinuity timestamp');windowChecks++})}console.log('Streaming window assertions:',windowChecks);

import Q from './echo.mjs';
const echoRegression=function regression(Q){
 let checks=0;const ok=(x,m)=>{if(!x)throw Error(m);checks++},reject=(f,m)=>{let pass=false;try{f()}catch{pass=true}ok(pass,m)},rows=[];
 for(const rate of [8000,16000,44100,48000]){
  let ref=Q.probe(rate),taps=[{delay:Math.round(rate*.238),gain:-.65},{delay:Math.round(rate*.253),gain:.18},{delay:Math.round(rate*.29),gain:.09}],model={rate,taps},synth=()=>new Q.Canceller(rate,{rate,taps:taps.map(t=>({...t,gain:-t.gain}))});
  let mic=synth().process(new Float32Array(ref.length),ref,0),q=Q.calibrate(ref,mic,rate);
  ok(Math.abs(q.delayMs-238)<1,'Delay');ok(q.validationDb>=20,'Held-out echo suppression');ok(q.taps.some(t=>t.gain<0),'Signed phase inversion');
  let n=rate*2,x=Float32Array.from({length:n},(_,i)=>.08*Math.sin(2*Math.PI*220*i/rate)+.04*Math.sin(2*Math.PI*330*i/rate)),v=Float32Array.from({length:n},(_,i)=>.09*Math.sin(2*Math.PI*220*i/rate+.3)+.04*Math.sin(2*Math.PI*440*i/rate)),echo=synth().process(new Float32Array(n),x,0),mix=Float32Array.from(v,(z,i)=>z+echo[i]);
  let c=new Q.Canceller(rate,q),out=new Float32Array(n);for(let i=0;i<n;i+=128)out.set(c.process(mix.subarray(i,i+128),x.subarray(i,i+128),i),i);
  let err=Float32Array.from(out,(z,i)=>z-v[i]),db=10*Math.log10(Q.energy(echo)/Q.energy(err)),ratio=Math.sqrt(Q.energy(out)/Q.energy(v));
  ok(db>20,'Voice-preserving subtraction');ok(Math.abs(ratio-1)<.02,'Voice RMS preserved');ok(c.taps.every((t,i)=>t.gain===q.taps[i].gain),'Frozen model');
  let only=new Q.Canceller(rate,q).process(v,new Float32Array(n),0);ok(only.every((z,i)=>z===v[i]),'Voice-only exact bypass');
  let gap=c.process(v.subarray(0,128),new Float32Array(128),n+rate);ok(gap.every((z,i)=>z===v[i]),'Discontinuity clears stale echo');
  reject(()=>Q.calibrate(ref,new Float32Array(ref.length),rate),'Silence not calibrated');reject(()=>Q.calibrate(ref,Float32Array.from(ref,()=>1),rate),'Clipped calibration rejected');
  let changed=mic.slice();for(let i=Math.floor(rate*1.2);i<changed.length;i++)changed[i]*=-1;reject(()=>Q.calibrate(ref,changed,rate),'Held-out changed path rejected');
  rows.push({rate,delayMs:q.delayMs,heldOutDb:q.validationDb,echoErrorReductionDb:db,voiceRmsRatio:ratio})
 }
 reject(()=>new Q.Canceller(8000,{rate:8000,taps:[{delay:-1,gain:1}]}),'Invalid delay');reject(()=>new Q.Canceller(8000,{rate:8000,taps:[{delay:10,gain:Infinity}]}),'Invalid gain');
 return {checks,rows};
};
console.log('Echo regression:',JSON.stringify(echoRegression(Q)));

import R from './reconstruction.mjs';
const reconstructionTests=function tests(R){
 let checks=0;const ok=(v,m)=>{if(!v)throw Error(m);checks++};
 const make=(fn,n=81)=>Array.from({length:n},(_,i)=>({t:i*.025,p:fn(i),confidence:.95}));
 const truePitch=i=>400+100*Math.sin(i*.025*2*Math.PI*4)+i*2;
 const truth=make(truePitch),raw=truth.map(q=>({...q}));
 for(let i of [16,17,45,46,47]){raw[i].p+=i<30?1200:-1200;raw[i].confidence=.4}
 const before=JSON.stringify(raw),x=R.reconstruct(raw,2);
 ok(x.changes.length===5,"five octave errors recovered");
 ok(JSON.stringify(raw)===before,"raw immutable");
 ok(x.points.every((q,i)=>q.t===raw[i].t),"timestamp invariant");
 ok(x.points.every((q,i)=>Math.abs(q.p-truth[i].p)<1e-8),"exact ornament preservation");
 const leap=make(i=>i<20?0:1200);for(let i=20;i<24;i++)leap[i].confidence=.4;ok(R.reconstruct(leap,2).changes.length===0,"intentional sustained octave");
 const high=make(i=>i===20?1200:0);ok(R.reconstruct(high,2).changes.length===0,"trusted brief leap preserved");
 const gap=make(i=>i>=20&&i<24?null:200);ok(R.reconstruct(gap,2).points.every((q,i)=>q.p===gap[i].p),"silence unchanged");
 const smooth=make(i=>500*Math.sin(i*.025*2*Math.PI*5));for(let i=0;i<smooth.length;i++)smooth[i].confidence=.5;ok(R.reconstruct(smooth,2).changes.length===0,"low confidence ornament not smoothed");
 const long=make(i=>i>=20&&i<28?1200:0);for(let i=20;i<28;i++)long[i].confidence=.4;ok(R.reconstruct(long,2).changes.length===0,"long excursion preserved");
 const edge=make(i=>i===0?1200:0);edge[0].confidence=.4;ok(R.reconstruct(edge,2).changes.length===0,"unanchored edge preserved");
 let rejected=false;try{R.reconstruct([{t:0,p:0,confidence:.9},{t:0,p:0,confidence:.9}],1)}catch{rejected=true}ok(rejected,"invalid times rejected");
 return {checks,corrected:x.changes.length}
};
console.log('Reconstruction regression:',JSON.stringify(reconstructionTests(R)));

import O from './ornaments.mjs';
const ornamentTests=function tests(O){
 let checks=0;const ok=(x,m)=>{if(!x)throw Error(m);checks++},mk=(fn,d=2)=>Array.from({length:Math.round(d*40)+1},(_,i)=>({t:i/40,p:fn(i/40)}));
 let rows=[];
 for(const [kind,fn] of [["sustain",()=>200],["ascending-glide",t=>100+300*t],["descending-glide",t=>700-250*t],["oscillation-like",t=>400+80*Math.sin(2*Math.PI*4*t)],["turn-like",t=>200+200*(1-Math.abs(2*(t%1)-1))]]){
  let d=mk(fn),before=JSON.stringify(d),a=O.analyze(d,2);ok(a.segments.length===2,"two windows "+kind);ok(a.segments.every(s=>s.kind===kind),"class "+kind+" "+a.segments.map(s=>s.kind));ok(JSON.stringify(d)===before,"source unchanged");if(kind==="oscillation-like"){ok(a.segments.every(s=>Math.abs(s.rateHz-4)<=.2),"frequency");ok(a.segments.every(s=>Math.abs(s.amplitudeCents-80)<8),"amplitude")}rows.push({kind,first:a.segments[0]})
 }
 const gap=mk(t=>t>.9&&t<1.1?null:t<1?0:1200),a=O.analyze(gap,2);ok(a.voicedRuns===2,"separate runs");ok(a.segments.every(s=>s.kind==="sustain"),"silence not bridged");ok(a.segments.every(s=>s.end<=.9+1e-8||s.start>=1.1-1e-8),"gap respected");
 const tiny=[{t:0,p:0},{t:.49,p:0},{t:.5,p:null},{t:.51,p:1200},{t:1,p:1200}];ok(O.analyze(tiny,1).voicedRuns===2,"sub-grid gap");ok(O.analyze(tiny,1).segments.every(s=>s.kind==="sustain"),"no sub-grid false glide");
 let base=mk(t=>300*t),offset=mk(t=>300*t+50),same=O.agreement(base,base,2),shift=O.agreement(base,offset,2);ok(same.meanAbsoluteCents===0&&same.medianVelocityError===0&&same.voicedOverlap===1,"identity");ok(Math.abs(shift.meanAbsoluteCents-50)<1e-8&&shift.medianVelocityError<1e-7,"offset distinct from velocity");ok(O.agreement(base,mk(()=>null),2).voicedOverlap===0,"missing voice");
 let rejected=false;try{O.analyze([{t:0,p:0},{t:0,p:200}],1)}catch{rejected=true}ok(rejected,"reject duplicate timestamps");return {checks,rows:rows.map(r=>({kind:r.kind,rateHz:r.first.rateHz,amplitudeCents:r.first.amplitudeCents,rangeCents:r.first.rangeCents}))}
};
console.log('Ornament geometry regression:',JSON.stringify(ornamentTests(O)));

import G from './grammar.mjs';
const phraseTests=function tests(G,A){
 let checks=0;const ok=(v,m)=>{if(!v)throw Error(m);checks++},reject=f=>{let b=false;try{f()}catch{b=true}ok(b,"reject bad corpus")};
 const examples=G.demo(),models=G.train(examples);
 const a=A.symbolic("S R G P D S'",220,110),b=A.symbolic("S' D P G R S",220,110);
 let ra=G.rank(models,a.paths[0],a.duration),rb=G.rank(models,b.paths[0],b.duration);
 ok(ra.decision===examples[0].label,"same-scale ascending fit");ok(rb.decision===examples[1].label,"same-scale descending fit");
 ok(ra.ranking[0].matchedMotifs.length>0,"motif evidence");ok(ra.margin>.15,"distinct order");
 let up=A.symbolic("S' R' G' P' D'",440,100),ru=G.rank(models,up.paths[0],up.duration);ok(ru.decision===examples[0].label,"octave and tonic invariant");
 let gap=A.symbolic("S R - G P",220,90),runs=G.phrases(gap.paths[0],gap.duration);ok(runs.length===2,"rest separates phrase");ok(G.rank(models,gap.paths[0],gap.duration).decision===null,"insufficient no cross-gap transitions");
 let short=A.symbolic("S R",220,90);ok(G.rank(models,short.paths[0],short.duration).ranking.length===0,"short phrase abstention");
 let unknown=A.symbolic("S r g m d n S'",220,90);ok(G.rank(models,unknown.paths[0],unknown.duration).decision===null,"unknown phrase abstention");
 let tie=G.train([{label:"A",doc:a},{label:"B",doc:a}]);ok(G.rank(tie,a.paths[0],a.duration).decision===null,"ambiguous fit abstention");
 ok(JSON.stringify(ra)===JSON.stringify(G.rank(models,a.paths[0],a.duration)),"deterministic ranking");
 reject(()=>G.train([]));reject(()=>G.train([{label:"x",doc:a},{label:"x",doc:b}]));reject(()=>G.train([{label:"x",doc:short},{label:"y",doc:b}]));
 return {checks,ascendingMargin:ra.margin,descendingMargin:rb.margin}
};
console.log('Phrase grammar regression:',JSON.stringify(phraseTests(G,A)));

import C from './corpus.mjs';
const corpusTests=function checks(C,A){
 let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++},bad=(fn,part)=>{let msg="";try{fn()}catch(e){msg=e.message}ok(msg.includes(part),"Expected "+part+" got "+msg)};
 const piece=(text,bpm)=>A.symbolic(text,220,bpm);
 const records=[
  {id:"a1",artist:"a",composition:"c1",recording:"r1",label:"rise",split:"train",doc:piece("S R G P D S'",90)},
  {id:"b1",artist:"b",composition:"c2",recording:"r2",label:"fall",split:"train",doc:piece("S' D P G R S",90)},
  {id:"a2",artist:"c",composition:"c3",recording:"r3",label:"rise",split:"test",doc:piece("S R G P D S'",110)},
  {id:"b2",artist:"d",composition:"c4",recording:"r4",label:"fall",split:"test",doc:piece("S' D P G R S",110)}
 ];
 for(const x of records.filter(x=>x.split==="test")){x.estimates=[{method:"identity",doc:JSON.parse(JSON.stringify(x.doc))},{method:"octave-error",doc:{...x.doc,paths:x.doc.paths.map(p=>p.map(q=>({...q,p:q.p===null?null:q.p+1200})))}}]}
 const bundle={format:"SvaraCorpus",version:"0.1",kind:"synthetic",records},copy=()=>JSON.parse(JSON.stringify(bundle));
 const p=C.prepare(bundle),report=C.evaluate(p);
 ok(p.summary.train===2&&p.summary.test===2,"split sizes");ok(!p.summary.publicReleaseApproved,"rights not approved");ok(report.grammar.accuracy===1&&report.grammar.coverage===1,"held-out grammar");ok(report.pitch[0].microPitchAccuracy25===1,"identity accuracy");ok(report.pitch[1].microPitchAccuracy25===0&&report.pitch[1].microChromaAccuracy25===1,"octave vs chroma");ok(report.pitch[1].microVoicingF1===1,"voicing");ok(JSON.stringify(report)===JSON.stringify(C.evaluate(C.prepare(bundle))),"determinism");
 for(const key of ["artist","composition","recording"]){let q=copy();q.records[2][key]=q.records[0][key].toUpperCase();bad(()=>C.prepare(q),"Train/test leakage")}
 let q=copy();q.records[2].doc=q.records[0].doc;q.records[2].estimates=[];bad(()=>C.prepare(q),"identical reference contour");
 q=copy();q.records[3].estimates.pop();bad(()=>C.evaluate(C.prepare(q)),"same held-out records");
 q=copy();q.records[3].label="unknown";bad(()=>C.evaluate(C.prepare(q)),"absent from training");
 q=copy();q.records[2].id=q.records[0].id;bad(()=>C.prepare(q),"Duplicate record ID");
 q=copy();q.records[2].estimates[0].doc.duration+=1;bad(()=>C.prepare(q),"span full duration");
 q=copy();q.records[2].doc.provenance={kind:"original-synthetic",rights:"approved"};ok(C.prepare(q).records[2].doc.provenance.rights==="unreviewed","untrusted rights stripped");
 const d=piece("S - R G",90),silent={...d,paths:[d.paths[0].map(q=>({...q,p:null}))]};const m=C.pitchMetrics(d,silent);ok(m.fn>0&&m.tp===0&&m.rawPitchAccuracy25===0&&m.voicingF1===0,"missed voice");
 const trans={...d,tonicHz:440,paths:d.paths.map(p=>p.map(q=>({...q,p:q.p===null?null:q.p-1200})))};ok(C.pitchMetrics(d,trans).rawPitchAccuracy25===1,"absolute Hz tonic rebase");
 return {checks:n,grammarAccuracy:report.grammar.accuracy,methods:report.pitch.map(x=>({method:x.method,pitch:x.microPitchAccuracy25,chroma:x.microChromaAccuracy25,voicing:x.microVoicingF1}))}
};
console.log('Corpus regression:',JSON.stringify(corpusTests(C,A)));

// Authentic Saraga files contain flag 0 although the format guide documents 1 and 2.
// Synthetic regression row, not a redistributed musical annotation.
const flagZero=D.intervals("0.1\t0\t0.5\tS R","phrases",1)[0];
if(flagZero.flag!==0||flagZero.flagMeaning!=="undocumented source value")throw Error("Flag 0 must be preserved without interpretation");
console.log("Saraga undocumented flag compatibility passed");

import X from './conversion.mjs';
const conversionTests=function tests(X,E){
 let checks=0;const ok=(v,m)=>{if(!v)throw Error(m);checks++},bad=(fn)=>{let v=false;try{fn()}catch{v=true}ok(v,"expected rejection")};
 const p=X.f0("time,hz\n10,220\n10.025,440\n10.050,0\n10.075,220\n10.4,220\n10.425,440\n10.5,220",{start:10,end:10.5,sa:220});
 ok(p.raw.length===7,"all observed rows");ok(p.raw[1].p===1200,"octave evidence");ok(p.raw[2].p===null,"source unvoiced");ok(p.raw.every(q=>q.confidence===0),"unknown confidence");ok(p.sourceExcerpt.start===10&&p.sourceExcerpt.end===10.5,"source times");ok(p.sourceExcerpt.missingIntervals.length===1,"gap recorded");ok(E.at(p.paths[0],.25)===null,"no bridged missing span");ok(p.raw.every(q=>p.paths[0].some(a=>a.t===q.t&&a.p===q.p)),"raw preservation");
 const q=X.f0("12.05 220\n12.10 220\n12.15 220",{start:12,end:12.2,sa:220});ok(q.raw.length===3&&q.paths[0][0].p===null&&q.paths[0].at(-1).p===null,"edge markers not raw evidence");
 const a=X.annotations("9.5\t0\t0.75\tS R\n10.1\t1\t0.2\tG\n10.4\t2\t1\tP\n12\t2\t1\tS","phrases",10,10.5);ok(a.length===3,"overlap selected");ok(a[0].start===0&&a[0].clipped&&a[0].flag===0&&a[0].sourceStart===9.5,"left clipping and unknown flag");ok(a[2].end===.5&&a[2].clipped,"right clipping");ok(X.annotations("9.995\n10\n10\n10.5","sama",10,10.5).length===1,"events not clipped into interval");
 ok(X.annotations("9\t10.2\tfixture","rod",10,10.5)[0].sourceStart===9,"ROD alignment");
 bad(()=>X.f0("10 220\n10 440",{start:10,end:10.5,sa:220}));bad(()=>X.f0("10 220\n10.5 -2",{start:10,end:10.5,sa:220}));bad(()=>X.f0("10 220\n10.5 220",{start:10,end:400,sa:220}));bad(()=>X.annotations("10\t3\t1\tS","phrases",10,10.5));bad(()=>X.f0("1 220\n2 440",{start:10,end:11,sa:220}));
 return {checks,observedSamples:p.raw.length,missingSpans:p.sourceExcerpt.missingIntervals.length,annotations:a.length}
};
console.log('Source conversion regression:',JSON.stringify(conversionTests(X,E)));

import SourceAcademy from './academy.mjs';
import SourceSecurity from './security.mjs';
const sourceMetaFixture=X.f0("10 220\n10.1 220\n10.2 440",{start:10,end:10.2,sa:220});
if(SourceAcademy.slice(sourceMetaFixture,0,.15).sourceExcerpt!==undefined)throw Error("Nested practice slice must not claim stale source alignment");
let rejectedSourceMeta=false;try{SourceSecurity.document({...sourceMetaFixture,sourceExcerpt:{...sourceMetaFixture.sourceExcerpt,selectedRows:999}})}catch{rejectedSourceMeta=true}if(!rejectedSourceMeta)throw Error("Invalid source excerpt metadata accepted");
console.log("Source metadata validation and nested slice checks passed");

import MusicLibrary from './library.mjs';
{
 let checks=0;const ok=(value,msg)=>{if(!value)throw Error(msg);checks++};
 const bad=fn=>{let failed=false;try{fn()}catch{failed=true}ok(failed,'invalid library input rejected')};
 const baseline=MusicLibrary.catalog();
 ok(baseline.length===36,'All original studies indexed');
 ok(MusicLibrary.search(baseline,{source:'academy',level:3}).length===6,'Filter original level');
 ok(MusicLibrary.search(baseline,{query:'  GLIDE   SLOW '}).length===1,'Multi-token normalized search');
 ok(MusicLibrary.search(baseline,{query:'teental',level:5}).length===1,'Search tala and level');
 ok(MusicLibrary.search(baseline,{source:'saved'}).length===0,'Empty saved filter');
 const original=MusicLibrary.open(baseline[0],330);
 ok(original.tonicHz===330&&original.pedagogy.id===baseline[0].id,'Academy opens at current Sa');
 const hostile={...original,title:'<b>Private fixture</b>',pedagogy:{...original.pedagogy,category:{toString:0}},provenance:{kind:'original-synthetic',rights:'approved'}};
 const docs=MusicLibrary.importBatch([JSON.stringify(hostile),JSON.stringify(original)]);
 ok(docs.length===2&&docs.every(d=>d.pedagogy.id===null&&d.provenance.rights==='unreviewed'),'Batch sanitizes every import');
 const rows=MusicLibrary.catalog([original],docs);
 ok(rows.length===39&&MusicLibrary.search(rows,{source:'session'}).length===2,'Unified indexing');
 ok(MusicLibrary.search(rows,{query:'private fixture'})[0].category===null,'Malformed display metadata ignored');
 const saved=MusicLibrary.open(rows[0],440);
 ok(saved.tonicHz===330&&saved.pedagogy.id===null,'Saved copy retains original Sa without granting Academy identity');
 saved.paths[0][0].p=999;ok(original.paths[0][0].p!==999,'Editing cannot mutate library snapshot');
 bad(()=>MusicLibrary.importBatch([]));bad(()=>MusicLibrary.importBatch(Array(11).fill('{}')));
 bad(()=>MusicLibrary.importBatch([JSON.stringify(original),'{"__proto__":{}}']));
 bad(()=>MusicLibrary.importBatch([' '.repeat(5*1024*1024+1)]));
 bad(()=>MusicLibrary.serializeSaved(Array(21).fill(original)));
 ok(SourceSecurity.localList(MusicLibrary.serializeSaved([original])).length===1,'Saved serialization round trips');
 bad(()=>MusicLibrary.serializeSaved([{...original,paths:[]}]));
 console.log('Music library regression checks:',checks);
}

import AudioBenchmark from './audio-benchmark.mjs';
{
 let checks=0;const ok=(v,m)=>{if(!v)throw Error(m);checks++};
 const bad=fn=>{let caught=false;try{fn()}catch{caught=true}ok(caught,'reject malformed benchmark input')};
 const refText='time,hz\n10,220\n10.025,0\n10.05,440\n10.075,220\n10.099,220\n10.1,440';
 const ref=AudioBenchmark.reference(refText,{kind:'f0',start:10,duration:.1,sa:220,nulls:'unvoiced'});
 ok(ref.observed===5&&ref.points.length===5,'Native F0 excludes end boundary and retains source samples');
 const unknown=AudioBenchmark.reference(refText,{kind:'f0',start:10,duration:.1,sa:220,nulls:'unknown'});
 ok(unknown.excludedUnknown===1&&unknown.points.length===4,'Unknown zero is not annotated silence');
 const estimate={tonicHz:440,duration:.1,raw:[{t:0,p:-1200},{t:.025,p:null},{t:.05,p:-1200},{t:.075,p:-1100},{t:.1,p:-1200}]};
 const m=AudioBenchmark.score(ref,estimate,.025);
 ok(m.matched===4&&m.unmatched===1&&m.alignmentCoverage===.8,'Synthetic duplicate endpoint cannot inflate alignment');
 ok(m.voicing.tp===3&&m.voicing.tn===1&&m.voicing.fp===0&&m.voicing.fn===0,'Voicing confusion');
 ok(m.rawPitchAccuracy25Matched===1/3&&m.rawPitchAccuracy50Matched===1/3,'Absolute pitch and different tonics');
 ok(m.rawChromaAccuracy50Matched===2/3&&m.overallAccuracy50Matched===.5,'Octave error separated from chroma');
 ok(m.medianAbsoluteCents===100,'Median cents error');
 const stf={format:'STF',version:'0.1',title:'Input fixture',tonicHz:220,duration:.2,paths:[[{t:0,p:0},{t:.2,p:0}]],raw:[{t:0,p:0,confidence:0},{t:.05,p:100,confidence:0},{t:.1,p:null,confidence:0},{t:.15,p:0,confidence:0},{t:.2,p:0,confidence:0}]};
 const r2=AudioBenchmark.reference(JSON.stringify(stf),{kind:'stf',start:.05,duration:.1,sa:440,nulls:'unvoiced'});
 ok(r2.points.length===2&&r2.points[0].t===0&&r2.tonicHz===220&&r2.points[1].p===null,'STF uses raw observation times, not target path or supplied tonic');
 bad(()=>AudioBenchmark.reference(JSON.stringify({...stf,raw:undefined}),{kind:'stf',start:0,duration:.1,sa:220,nulls:'unvoiced'}));
 bad(()=>AudioBenchmark.reference(JSON.stringify(stf),{kind:'stf',start:.15,duration:.1,sa:220,nulls:'unvoiced'}));
 bad(()=>AudioBenchmark.reference(refText,{kind:'f0',start:0,duration:61,sa:220,nulls:'unvoiced'}));
 bad(()=>AudioBenchmark.reference(refText,{kind:'f0',start:10,duration:.1,sa:220,nulls:'ambiguous'}));
 const sr=AudioBenchmark.RATE,duration=2,samples=Float32Array.from({length:sr*duration},(_,i)=>i<sr*.5||i>=sr*1.5?0:.2*Math.sin(2*Math.PI*220*i/sr)+.06*Math.sin(4*Math.PI*220*i/sr));
 // Omit transitions by design, so this measures steady synthetic pitch/silence, not onset precision.
 const referenceRows=Array.from({length:80},(_,i)=>i*.025).filter(t=>t<.4||t>.6&&t<1.4||t>1.6).map(t=>[t+7,t>.6&&t<1.4?220:0].join(',')).join('\n');
 const progress=[];const settings={audioStart:0,referenceStart:7,duration,sa:220,kind:'f0',nulls:'unvoiced'};
 const report=AudioBenchmark.run(samples,sr,referenceRows,settings,p=>progress.push(p));
 ok(report.results.length===2&&report.results.every(x=>x.detectorFrames===80),'Actual two-detector inference on identical PCM');
 ok(report.results.every(x=>x.metrics.alignmentCoverage===1&&x.metrics.rawPitchAccuracy50Matched>.95&&x.metrics.voicing.f1>.95),'Steady harmonic/silence fixture');
 ok(report.results.every(x=>x.metrics.medianAbsoluteCents<5),'Synthetic pitch median');
 ok(progress.some(p=>p.mode==='fast'&&p.value===1)&&progress.some(p=>p.mode==='accurate'&&p.value===1),'Both detectors finish');
 ok(report.referenceVerified===false&&report.publicReleaseApproved===false,'No implied validation or rights');
 bad(()=>AudioBenchmark.run(samples,48000,referenceRows,settings));
 bad(()=>AudioBenchmark.run(samples,sr,referenceRows,{...settings,duration:1}));
 console.log('Paired audio benchmark regression:',JSON.stringify({checks,fixture:'synthetic harmonic tone and silence; transition frames deliberately omitted',results:report.results.map(x=>({mode:x.mode,coverage:x.metrics.alignmentCoverage,pitch50:x.metrics.rawPitchAccuracy50Matched,voicingF1:x.metrics.voicing.f1,medianCents:x.metrics.medianAbsoluteCents}))}));
}

// Audio startup, bounded analysis gain, adversarial train/holdout and Lab score bridge.
import {outputGain,volume,microphoneConstraints,readyAudio,signalLevel,COUNT_IN_SECONDS,countdownLabel,countInPCM,COUNT_IN_PEAK,COUNT_IN_TONE_SECONDS,COUNT_IN_LEAD_SECONDS} from './audio-ux.mjs';
import {livePitch,practicePitch} from './live-pitch.mjs';
import {vocalPlan} from './vocal-plan.mjs';
import {experiment,experimentAudio,renderVoice,wav,RATE} from './adversarial.mjs';
{
 const assert=(await import('node:assert/strict')).default;
 assert.equal(outputGain(0),0);assert.equal(outputGain(100),1);assert.equal(volume(999),100);assert.equal(volume('invalid'),80);
 assert.ok(outputGain(80)>outputGain(30));assert.equal(COUNT_IN_SECONDS,3);
 assert.deepEqual([3.12,3,2.01,2,1.01,1,.001,0,-.25,NaN].map(countdownLabel),['','3','3','2','2','1','1','','',''],'Count in 3–2–1, blank at the downbeat');
 assert.equal(microphoneConstraints('browser').audio.echoCancellation,true);assert.equal(microphoneConstraints('raw').audio.echoCancellation,false);
 assert.equal(microphoneConstraints('raw').audio.autoGainControl,false);assert.match(signalLevel(.002),/very quiet/);
 const fake={state:'running',currentTime:0,resume:async()=>{}},clock=setInterval(()=>fake.currentTime+=.04,20);
 try{assert.equal(await readyAudio(fake,()=>true,500),true)}finally{clearInterval(clock)}
 assert.equal(await readyAudio(fake,()=>false,100),false);
 await assert.rejects(()=>readyAudio({state:'suspended',currentTime:0,resume:()=>new Promise(()=>{})},()=>true,30),/did not resume/);
 const quiet=Float32Array.from({length:1200},(_,i)=>.004*Math.sin(2*Math.PI*220*i/16000));
 assert.equal(E.detect(quiet,16000).hz,0);assert.ok(Math.abs(livePitch(quiet,16000).hz-220)<2);
 // Restore the former detector exactly (not the score target, no automatic gain).
 for(const rate of [16000,44100,48000,96000])for(const amp of [.003,.01,.05,.2])for(const hz of [145,220,330]){
  const frame=Float32Array.from({length:Math.round(rate*.075)},(_,i)=>amp*(Math.sin(2*Math.PI*hz*i/rate)+.42*Math.sin(4*Math.PI*hz*i/rate)));
  assert.deepEqual(practicePitch(frame,rate,'accurate'),A.ensemble(frame,rate,'accurate'),'Default old Accurate parity');
  assert.deepEqual(practicePitch(frame,rate,'fast'),A.ensemble(frame,rate,'fast'),'Default old Fast parity');
 }
 assert.equal(practicePitch(quiet,16000,'accurate').hz,0,'Low level leaked guide does not become a newly detected pitch');
 assert.ok(Math.abs(practicePitch(quiet,16000,'quiet').hz-220)<2,'Optional quiet mode still works');
 assert.ok(COUNT_IN_LEAD_SECONDS>=.3);
 for(const rate of [8000,16000,44100,48000,96000]){
  const tone=countInPCM(rate);assert.equal(tone.length,3*rate);
  for(let i=0;i<3;i++){
   const a=tone.subarray(i*rate,(i+1)*rate),end=Math.round(COUNT_IN_TONE_SECONDS*rate);
   const rms=Math.sqrt(a.subarray(0,end).reduce((acc,x)=>acc+x*x,0)/end);
   assert.ok(rms>.13&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=COUNT_IN_PEAK+1e-7),'Three audible, bounded rendered tones');
   assert.ok(a.subarray(end).every(x=>x===0),'Each tone has a quiet gap; no zero beat');
  }
 }

 assert.ok(livePitch(quiet,16000).rms<.004);assert.equal(livePitch(new Float32Array(1200),16000).hz,0);
 const doc=E.exercise('meend'),plan=vocalPlan(doc);
 assert.deepEqual(plan.path,doc.paths[0].map(({t,p})=>({t,p})));
 assert.throws(()=>vocalPlan(doc,2));assert.throws(()=>vocalPlan({...doc,tonicHz:880},0));
 const voice=renderVoice(plan,'quiet',101,1);
 assert.deepEqual(renderVoice(plan,'quiet',101,1).samples,voice.samples);
 assert.notDeepEqual(renderVoice(plan,'quiet',203,1).samples,voice.samples);
 assert.equal(new DataView(wav(voice.samples)).getUint32(40,true),voice.samples.length*2);
 const report=experiment(doc);assert.equal(report.train.length,4);assert.equal(report.holdout.length,4);
 assert.ok(report.splits.train.every(s=>!report.splits.holdout.includes(s)));
 const baseline=report.holdout[0],candidate=report.holdout[2];
 assert.ok(candidate.meanOverall>baseline.meanOverall+.08,'Quiet-input normalization improves held-out synthetic result');
 assert.ok(candidate.scenarios.filter(q=>q.scenario==='quiet').every(q=>q.pitch50>.85),'Quiet voicing recovered');
 assert.ok(candidate.scenarios.filter(q=>q.scenario==='guideOnly').every(q=>q.falseAlarm!==null),'Guide-only false alarms explicitly measured');
 const imported=experimentAudio(voice.samples,voice.reference);
 assert.equal(imported.source,'user-supplied synthetic PCM; commanded/unverified reference');
 assert.ok(imported.holdout.every(q=>Number.isFinite(q.meanOverall)));
 console.log('Adversarial microphone regression: '+JSON.stringify({selection:report.selection,train:report.train.map(q=>[q.policy,q.meanOverall]),holdout:report.holdout.map(q=>[q.policy,q.meanOverall]),guideOnlyFalseAlarm:candidate.scenarios.filter(q=>q.scenario==='guideOnly').map(q=>q.falseAlarm)}));
}
