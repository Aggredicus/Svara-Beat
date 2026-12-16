// Svara Beat trajectory engine — no external dependencies.
const engine = (function factory(){
 const finite=Number.isFinite,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const cents=(hz,sa)=>hz>0&&sa>0?1200*Math.log2(hz/sa):null;
 const frequency=(p,sa)=>sa*2**(p/1200);
 const weights={pitch:45,rhythm:25,intonation:20,pronunciation:10};
 const labels=["Sa","re","Re","ga","Ga","Ma","Ma♯","Pa","dha","Dha","ni","Ni"];
 function svara(p){let n=Math.round(p/100),k=((n%12)+12)%12,o=Math.floor(n/12);return labels[k]+(o>0?"′".repeat(Math.min(o,4)):o<0?"̣".repeat(Math.min(-o,4)):"")}
 function validate(d){
  if(!d||d.format!=="STF"||d.version!=="0.1"||typeof d.title!=="string"||d.title.length>160||!finite(d.tonicHz)||d.tonicHz<55||d.tonicHz>880||!finite(d.duration)||d.duration<=0||d.duration>300||!Array.isArray(d.paths)||!d.paths.length||d.paths.length>8)throw Error("Invalid STF 0.1 header");
  for(const path of d.paths){
   if(!Array.isArray(path)||!path.length||path.length>20000)throw Error("Invalid trajectory length");
   let last=-1;
   for(const q of path){if(!q||!finite(q.t)||q.t<0||q.t>d.duration+1e-8||q.t<=last||!(q.p===null||finite(q.p)&&Math.abs(q.p)<=4800)||q.confidence!==undefined&&(!finite(q.confidence)||q.confidence<0||q.confidence>1))throw Error("Invalid trajectory point");last=q.t}
   if(path[0].t!==0||Math.abs(last-d.duration)>1e-6)throw Error("Trajectory must span full duration");
  }
  if(d.raw!==undefined){if(!Array.isArray(d.raw)||d.raw.length>20000)throw Error("Invalid raw samples");let last=-1;for(const q of d.raw){if(!q||!finite(q.t)||q.t<0||q.t>d.duration+1e-8||q.t<=last||!(q.p===null||finite(q.p)&&Math.abs(q.p)<=4800)||!finite(q.confidence)||q.confidence<0||q.confidence>1)throw Error("Invalid raw sample");last=q.t}}
  return d;
 }
 function at(path,t){if(t<path[0].t||t>path.at(-1).t)return null;let lo=0,hi=path.length-1;while(hi-lo>1){let m=(hi+lo)>>1;if(path[m].t<=t)lo=m;else hi=m}let a=path[lo],b=path[hi];if(t===a.t)return a.p;if(t===b.t)return b.p;if(a.p===null||b.p===null)return null;return a.p+(b.p-a.p)*(t-a.t)/(b.t-a.t)}
 // Preserve silence boundaries and bound vertical interpolation error on sampled points.
 function simplify(path,tolerance=8){if(path.length<3)return path.map(q=>({...q}));let keep=new Set([0,path.length-1]);for(let i=1;i<path.length;i++)if((path[i].p===null)!==(path[i-1].p===null)){keep.add(i-1);keep.add(i)}let cuts=[...keep].sort((a,b)=>a-b),stack=cuts.slice(1).map((b,i)=>[cuts[i],b]);while(stack.length){let [a,b]=stack.pop();if(b-a<2||path[a].p===null||path[b].p===null)continue;let worst=tolerance,idx=-1;for(let i=a+1;i<b;i++){let d=Math.abs(path[i].p-(path[a].p+(path[b].p-path[a].p)*(path[i].t-path[a].t)/(path[b].t-path[a].t)));if(d>worst){worst=d;idx=i}}if(idx>=0){keep.add(idx);stack.push([a,idx],[idx,b])}}return [...keep].sort((a,b)=>a-b).map(i=>({...path[i]}))}
 // Cumulative mean normalized difference; confidence is heuristic, not calibrated probability.
 function detect(input,sr){
  const stride=Math.max(1,Math.floor(sr/16000)),rate=sr/stride,n=Math.floor(input.length/stride),x=new Float32Array(n);
  let sum=0;for(let i=0;i<n;i++){let z=0;for(let k=0;k<stride;k++)z+=input[i*stride+k];x[i]=z/stride;sum+=x[i]}
  let mean=sum/n,energy=0;for(let i=0;i<n;i++){x[i]-=mean;energy+=x[i]*x[i]}
  const rms=Math.sqrt(energy/n);if(!finite(rms)||rms<0.006)return {hz:0,confidence:0,rms:rms||0};
  const low=Math.max(2,Math.floor(rate/1100)),high=Math.min(Math.floor(rate/65),Math.floor(n/2)-1),d=new Float32Array(high+2),size=n-high-1;if(high<=low||size<32)return {hz:0,confidence:0,rms};
  let accum=0;for(let lag=1;lag<=high+1;lag++){let s=0;for(let j=0;j<size;j++){let delta=x[j]-x[j+lag];s+=delta*delta}accum+=s;d[lag]=accum?s*lag/accum:1}
  let k=-1;for(let lag=low;lag<=high;lag++)if(d[lag]<.15){k=lag;while(k<high&&d[k+1]<d[k])k++;break}
  if(k<0)return {hz:0,confidence:0,rms};
  const a=d[k-1],b=d[k],c=d[k+1],den=a-2*b+c,delta=den?clamp(.5*(a-c)/den,-.5,.5):0;
  return {hz:rate/(k+delta),confidence:clamp(1-b,0,1),rms};
 }
 function analyze(samples,sr,sa,onProgress=()=>{},detector=detect){
  if(!finite(sr)||sr<8000||sr>192000||!finite(sa)||sa<55||sa>880||!samples.length||samples.length/sr>300)throw Error("Audio must be 0–300 seconds at a supported sample rate");
  const duration=samples.length/sr,hop=Math.max(1,Math.round(sr*.025)),win=Math.round(sr*.075),buffer=new Float32Array(win),raw=[];
  for(let i=0;i<samples.length;i+=hop){buffer.fill(0);let begin=i-Math.floor(win/2),a=Math.max(0,begin),b=Math.min(samples.length,begin+win);buffer.set(samples.subarray(a,b),a-begin);let r=detector(buffer,sr),p=cents(r.hz,sa);raw.push({t:i/sr,p:p===null||Math.abs(p)>4800?null:p,confidence:r.confidence});if(raw.length%100===0)onProgress(i/samples.length)}
  raw.push({...raw.at(-1),t:duration});onProgress(1);
  return validate({format:"STF",version:"0.1",title:"Local transcription",tonicHz:sa,duration,paths:[simplify(raw)],raw,provenance:{kind:"automatic-local",rights:"private/unreviewed"}});
 }
 function exercise(kind="foundations",sa=220){
  const specs={foundations:[0,200,400,500,700,500,400,200,0],alankar:[0,200,400,200,400,500,400,500,700,500,400,200,0],meend:[0,400,700,200,0],andolan:[200,200,400,200,0],agility:[0,400,200,500,400,700,500,200,0],phrase:[0,200,400,700,500,400,200,0]};
  let values=specs[kind];if(!values)throw Error("Unknown exercise");const path=[],step=kind==="agility"?.38:kind==="alankar"?.5:.9;
  for(let i=0;i<values.length;i++){const a=values[i],b=values[i+1]??a;for(let j=0;j<30;j++){let u=j/30,p=a;if(kind==="meend")p=a+(b-a)*(1-Math.cos(Math.PI*u))/2;else if(kind==="andolan")p=a+45*Math.sin(4*Math.PI*u)*Math.sin(Math.PI*u);else if(u>.82)p=a+(b-a)*(u-.82)/.18;path.push({t:(i+u)*step,p})}}
  const duration=values.length*step;path.push({t:duration,p:values.at(-1)});
  return validate({format:"STF",version:"0.1",title:kind[0].toUpperCase()+kind.slice(1)+" · original exercise",tonicHz:sa,duration,paths:[simplify(path,2)],provenance:{kind:"original-synthetic",rights:"original exercise; not an expert-validated rendition"},pedagogy:{category:kind}});
 }
 function scorePath(path,frames,duration,tolerance=50){
  const grid=.025,observed=frames.filter(q=>finite(q.t)&&q.t>=0&&q.t<=duration).sort((a,b)=>a.t-b.t);
  let idx=0,targetCount=0,hit=0,shape=0,shapeN=0,prev=null,prevTarget=null,prevTime=null,targetOn=[],actualOn=[],wasTarget=false,wasActual=false;
  for(let t=0;t<duration;t+=grid){let p=at(path,t);while(idx+1<observed.length&&Math.abs(observed[idx+1].t-t)<Math.abs(observed[idx].t-t))idx++;let q=observed[idx],v=q&&Math.abs(q.t-t)<=.045&&finite(q.p)?q.p:null;
   if(p!==null&&!wasTarget)targetOn.push(t);if(v!==null&&!wasActual)actualOn.push(t);wasTarget=p!==null;wasActual=v!==null;
   if(p!==null){targetCount++;if(v!==null){hit+=Math.exp(-.5*((v-p)/tolerance)**2);if(prev!==null&&prevTarget!==null&&t-prevTime<.04){shape+=Math.exp(-.5*(((v-prev)-(p-prevTarget))/35)**2);shapeN++}}}
   prev=v;prevTarget=p;prevTime=t;
  }
  const pitch=targetCount?100*hit/targetCount:null;
  // Voicing onset timing, not a complete tala or note-onset metric.
  let onset=0,used=new Set();for(const t of targetOn){let best=-1,dist=.25;actualOn.forEach((a,i)=>{if(!used.has(i)&&Math.abs(a-t)<dist){dist=Math.abs(a-t);best=i}});if(best>=0){used.add(best);onset+=Math.exp(-.5*(dist/.10)**2)}}
  const rhythm=targetOn.length?100*onset/Math.max(targetOn.length,actualOn.length):null;
  const intonation=targetCount&&shapeN?100*shape/Math.max(1,targetCount-targetOn.length):targetCount?0:null;
  const metrics={pitch,rhythm,intonation,pronunciation:null};let w=0,s=0;for(const k of Object.keys(weights))if(metrics[k]!==null){w+=weights[k];s+=weights[k]*metrics[k]}return {metrics,total:w?s/w:null,gradedWeight:w,version:"trajectory-practice-0.1"};
 }
 function score(d,frames,tolerance=50){validate(d);if(!finite(tolerance)||tolerance<5||tolerance>200)throw Error("Invalid tolerance");return d.paths.map((p,i)=>({...scorePath(p,frames,d.duration,tolerance),path:i})).sort((a,b)=>(b.total??-1)-(a.total??-1))[0]}
 function fromCSV(text,sa){const lines=text.trim().split(/\r?\n/);if(lines[0].trim().toLowerCase()==="time,hz")lines.shift();if(lines.length>20000)throw Error("Too many samples");let raw=lines.map(line=>{let [t,f,...rest]=line.split(",");if(rest.length||!t?.trim()||f===undefined||!f.trim())throw Error("Expected time,hz");let h=Number(f);if(!finite(h)||h<0)throw Error("Invalid frequency");return {t:Number(t),p:cents(h,sa),confidence:0}});if(!raw.length)throw Error("Empty CSV");if(raw[0].t>0)raw.unshift({t:0,p:null,confidence:0});let duration=raw.at(-1).t;return validate({format:"STF",version:"0.1",title:"Imported F0",tonicHz:sa,duration,paths:[simplify(raw)],raw,provenance:{kind:"private-import",rights:"unreviewed"}})}
 return {cents,frequency,svara,validate,at,simplify,detect,analyze,exercise,score,fromCSV,weights};
})();
export default engine;
