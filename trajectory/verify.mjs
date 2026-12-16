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
