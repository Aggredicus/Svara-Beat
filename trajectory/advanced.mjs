import E from './engine.mjs';
const advanced = (function advanced(E){
 const finite=Number.isFinite, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),median=a=>{let b=[...a].sort((x,y)=>x-y);return b.length?b[Math.floor(b.length/2)]:null};
 const profiles={Bilawal:[0,200,400,500,700,900,1100],Yaman:[0,200,400,600,700,900,1100],Bhupali:[0,200,400,700,900],Kafi:[0,200,300,500,700,900,1000],Bhairav:[0,100,400,500,700,800,1100],Mayamalavagowla:[0,100,400,500,700,800,1100],Mohanam:[0,200,400,700,900],Shankarabharanam:[0,200,400,500,700,900,1100]};
 const tala={Teental:[4,4,4,4],Jhaptal:[2,3,2,3],Keharwa:[4,4],Dadra:[3,3],Adi:[4,2,2],Rupaka:[3],Free:[]};
 const circ=(a,b)=>Math.abs(((a-b+1800)%1200)-600);
 function autocorrelation(x,sr){
  const step=Math.max(1,Math.floor(sr/12000)),n=Math.floor(x.length/step),rate=sr/step,buf=new Float32Array(n);let mean=0;
  for(let i=0;i<n;i++){let z=0;for(let j=0;j<step;j++)z+=x[i*step+j];buf[i]=z/step;mean+=buf[i]}mean/=n;
  let energy=0;for(let i=0;i<n;i++){buf[i]-=mean;energy+=buf[i]*buf[i]}
  if(!finite(energy)||energy/n<.000036)return {hz:0,confidence:0};
  const lo=Math.max(2,Math.floor(rate/1100)),hi=Math.min(Math.floor(rate/65),Math.floor(n/2)-1),a=new Float32Array(hi+2);
  for(let lag=lo-1;lag<=hi+1;lag++){let xy=0,xx=0,yy=0;for(let i=0;i<n-lag;i++){let v=buf[i],w=buf[i+lag];xy+=v*w;xx+=v*v;yy+=w*w}a[lag]=xx*yy?xy/Math.sqrt(xx*yy):0}
  let best=0;for(let j=lo;j<=hi;j++)if(a[j]>=a[j-1]&&a[j]>=a[j+1])best=Math.max(best,a[j]);if(best<.70)return {hz:0,confidence:0};
  for(let j=lo;j<=hi;j++)if(a[j]>=a[j-1]&&a[j]>=a[j+1]&&a[j]>=Math.max(.70,best*.94)){let den=a[j-1]-2*a[j]+a[j+1],offset=den?clamp(.5*(a[j-1]-a[j+1])/den,-.5,.5):0;return {hz:rate/(j+offset),confidence:clamp(a[j],0,1)}}
  return {hz:0,confidence:0};
 }
 function ensemble(x,sr,mode="accurate"){let a=E.detect(x,sr);if(mode==="fast")return {...a,agreement:null};let b=autocorrelation(x,sr);if(!a.hz&&!b.hz)return {...a,agreement:0};if(!a.hz||!b.hz){let z=a.hz?a:b;return {...z,rms:a.rms,confidence:z.confidence*.65,agreement:0}}let delta=Math.abs(E.cents(a.hz,b.hz));if(delta>50)return {...a,confidence:a.confidence*.45,agreement:0};return {hz:Math.exp((Math.log(a.hz)*a.confidence+Math.log(b.hz)*b.confidence)/(a.confidence+b.confidence)),confidence:Math.min(a.confidence,b.confidence),rms:a.rms,agreement:1}}
 function tonicCandidates(raw,current=220){
  const a=raw.filter(q=>finite(q.p)&&q.confidence!==0);if(a.length<8)return [];
  const bins=Array(120).fill(0);for(const q of a){let pc=((q.p%1200)+1200)%1200;bins[Math.round(pc/10)%120]+=q.confidence??1}
  const peaks=bins.map((_,i)=>({pc:i*10,weight:bins[i]+.5*(bins[(i+119)%120]+bins[(i+1)%120])})).sort((x,y)=>y.weight-x.weight);
  let chosen=[];for(const p of peaks){if(chosen.some(x=>circ(x.pc,p.pc)<80))continue;let offset=p.pc>600?p.pc-1200:p.pc,hz=E.frequency(offset,current);while(hz<55)hz*=2;while(hz>880)hz/=2;chosen.push({...p,hz,support:p.weight/Math.max(1,a.length)});if(chosen.length===5)break}
  return chosen;
 }
 function rebase(d,hz){E.validate(d);if(!finite(hz)||hz<55||hz>880)throw Error("Invalid tonic");let shift=E.cents(d.tonicHz,hz),f=q=>({...q,p:q.p===null?null:q.p+shift});return E.validate({...d,tonicHz:hz,paths:d.paths.map(p=>p.map(f)),...(d.raw?{raw:d.raw.map(f)}:{})})}
 function events(path,duration,dt=.025){
  let out=[],candidate=null,count=0,first=0,active=null;
  for(let i=0;i<=Math.floor(duration/dt);i++){let t=i*dt,p=E.at(path,t),n=p===null?null:Math.round(p/100);
   if(n===null){if(active){active.end=t;out.push(active);active=null}candidate=null;count=0;continue}
   if(n===candidate)count++;else{candidate=n;count=1;first=t}
   if(count>=3&&(!active||active.note!==n)){if(active){active.end=first;out.push(active)}active={start:first,end:duration,note:n,pitch:n*100,label:E.svara(n*100)}}
  }if(active)out.push(active);return out.filter(x=>x.end-x.start>=.05)
 }
 function ornaments(path,duration){
  let result=[];for(let s=0;s<duration-.15;s+=.5){let end=Math.min(s+1,duration),p=[];for(let t=s;t<=end+1e-8;t+=.025){let v=E.at(path,t);if(v!==null)p.push(v)}if(p.length<8||p.length<.7*(end-s)/.025)continue;
   let delta=p.at(-1)-p[0],range=Math.max(...p)-Math.min(...p),turns=0,dir=0,travel=0;for(let i=1;i<p.length;i++){let d=p[i]-p[i-1];travel+=Math.abs(d);if(Math.abs(d)>3){let sign=Math.sign(d);if(dir&&sign!==dir)turns++;dir=sign}}
   let kind=range<35?"sustain":turns>=3&&range>=45?"oscillation-like":Math.abs(delta)>100&&Math.abs(delta)/Math.max(1,travel)>.75?"glide-like":range>100&&turns>=1?"rapid-turn-like":"mixed movement";
   result.push({start:s,end,kind,rangeCents:range,netCents:delta,turns,rateHz:turns/(2*(end-s)),meanSpeed:travel/(end-s)});
  }return result;
 }
 function grammar(path,duration,profile){let scale=profiles[profile];if(!scale)throw Error("Unknown scale");let notes=events(path,duration);let total=0,inside=0;const transitions={};for(let i=0;i<notes.length;i++){let q=notes[i],w=q.end-q.start;total+=w;if(scale.some(n=>circ(((q.pitch%1200)+1200)%1200,n)<=25))inside+=w;if(i){let key=notes[i-1].label+" → "+q.label;transitions[key]=(transitions[key]||0)+1}}return {profile,coverage:total?100*inside/total:null,notes,transitions,warning:"Scale membership only; not raga identity or validity."}}
 function beats(name,bpm,duration){if(!tala[name]||!finite(bpm)||bpm<30||bpm>240||!finite(duration)||duration<0||duration>300)throw Error("Invalid tala");let groups=tala[name],n=groups.reduce((a,b)=>a+b,0);if(!n)return [];let starts=[0];groups.slice(0,-1).forEach(x=>starts.push(starts.at(-1)+x));let out=[];for(let i=0;i*60/bpm<duration;i++)out.push({t:i*60/bpm,beat:i%n+1,cycle:Math.floor(i/n)+1,accent:starts.includes(i%n)});return out}
 function match(reference,actual,tolerance=.15){let a=[...actual].sort((x,y)=>x-y),used=new Set(),sum=0,errors=[];for(const t of reference){let best=-1,err=tolerance*2;for(let i=0;i<a.length;i++){if(used.has(i))continue;let z=Math.abs(t-a[i]);if(z<err){err=z;best=i}}if(best>=0){used.add(best);errors.push(err);sum+=Math.exp(-.5*(err/tolerance)**2)}}return {score:reference.length?100*sum/Math.max(reference.length,a.length):null,matched:used.size,medianMs:errors.length?median(errors)*1000:null}}
 function resampleFrames(frames,duration){let a=frames.filter(q=>finite(q.t)&&q.t>=0&&q.t<=duration).sort((a,b)=>a.t-b.t),out=[],j=0;for(let i=0;i<=Math.floor(duration/.025);i++){let t=i*.025;while(j+1<a.length&&Math.abs(a[j+1].t-t)<Math.abs(a[j].t-t))j++;out.push({t,p:a[j]&&Math.abs(a[j].t-t)<=.045&&finite(a[j].p)?a[j].p:null})}if(out.at(-1).t<duration)out.push({t:duration,p:out.at(-1).p});return out}
 function grade(d,frames,tolerance=50,exact=null){E.validate(d);let actual=resampleFrames(frames,d.duration),candidates=(exact===null?d.paths.map((_,i)=>i):[exact]);return candidates.map(i=>{let path=d.paths[i];if(!path)throw Error("Unknown path");let result=E.score({...d,paths:[path]},frames,tolerance),ref=events(path,d.duration),obs=events(actual,d.duration);let rhythm=match(ref.map(q=>q.start),obs.map(q=>q.start));result.metrics.rhythm=rhythm.score;let w=0,s=0;for(const [k,v] of Object.entries(result.metrics))if(v!==null){w+=E.weights[k];s+=v*E.weights[k]}return {...result,total:w?s/w:null,gradedWeight:w,path:i,rhythm,version:"trajectory-practice-0.2"}}).sort((a,b)=>(b.total??-1)-(a.total??-1))[0]}
 function adaptive(result){let m=result?.metrics||{},valid=Object.entries(m).filter(([k,v])=>finite(v)&&k!=="pronunciation").sort((a,b)=>a[1]-b[1]);if(!valid.length)return "foundations";return {pitch:"foundations",rhythm:"alankar",intonation:"andolan"}[valid[0][0]]||"phrase"}
 function symbolic(text,sa,bpm=90){if(!finite(bpm)||bpm<30||bpm>240)throw Error("Invalid tempo");let toks=text.trim().split(/\s+/),map={S:0,r:100,R:200,g:300,G:400,m:500,M:600,P:700,d:800,D:900,n:1000,N:1100},path=[],annotations=[],t=0,step=60/bpm;if(!toks.length||toks.length>400||toks.length*step>300)throw Error("Invalid symbolic length");for(const tok of toks){let m=/^([SrgRGmMPdDnN-])([',]?)(?::([1-8]))?$/.exec(tok);if(!m)throw Error("Unsupported token: "+tok);let dur=step*Number(m[3]||1),p=m[1]==="-"?null:map[m[1]]+(m[2]==="'"?1200:m[2]===","?-1200:0);path.push({t,p});path.push({t:t+dur-.005,p});annotations.push({start:t,end:t+dur,label:tok,kind:"symbolic"});t+=dur;if(t>300)throw Error("Maximum 300 seconds")}path.push({t,p:path.at(-1).p});return E.validate({format:"STF",version:"0.1",title:"Symbolic import",tonicHz:sa,duration:t,paths:[path],annotations,provenance:{kind:"private-import",rights:"unreviewed"}})}
 function f0(text,sa){let lines=text.trim().split(/\r?\n/).filter(x=>x.trim()&&!x.startsWith("#"));if(/^(time|timestamp)/i.test(lines[0]))lines.shift();let csv=lines.map(line=>{let p=line.trim().split(/[\s,\t]+/);if(p.length!==2)throw Error("Expected two columns: seconds and Hz");return p.join(",")}).join("\n");return E.fromCSV(csv,sa)}
 function validateMetadata(d){E.validate(d);if(d.annotations!==undefined){if(!Array.isArray(d.annotations)||d.annotations.length>20000)throw Error("Invalid annotations");for(const a of d.annotations)if(!a||!finite(a.start)||!finite(a.end)||a.start<0||a.end<=a.start||a.end>d.duration+1e-6||typeof a.label!=="string"||a.label.length>200)throw Error("Invalid annotation")}return d}
 function rights(record){let required=["composition","lyrics","recording","annotation","code","modelWeights"];let errors=[];if(!record||typeof record.id!=="string"||!record.id.trim())errors.push("Missing identity");for(const k of required){let x=record?.rights?.[k];if(!x||!["not-applicable","original-authorized","public-domain","CC0-1.0","CC-BY-4.0","written-permission"].includes(x.status)||typeof x.evidence!=="string"||!x.evidence.trim())errors.push(k+": insufficient rights evidence");if(x?.status==="CC-BY-4.0"&&!x.attribution)errors.push(k+": attribution required")}return {eligible:!errors.length,errors}}
 function evaluate(reference,estimate,tolerance=25){let n=0,voiced=0,correct=0,tp=0,fp=0,fn=0,errors=[];for(const q of reference){let p=E.at(estimate,q.t),truth=q.p!==null,guess=p!==null;n++;if(truth)voiced++;if(truth&&guess){tp++;let e=Math.abs(p-q.p);errors.push(e);if(e<=tolerance)correct++}else if(truth)fn++;else if(guess)fp++}return {frames:n,voiced,rawPitchAccuracy:voiced?correct/voiced:null,medianAbsoluteCents:median(errors),voicingF1:2*tp+fp+fn?2*tp/(2*tp+fp+fn):null}}
 return {autocorrelation,ensemble,tonicCandidates,rebase,events,ornaments,grammar,profiles,tala,beats,match,grade,adaptive,symbolic,f0,validateMetadata,rights,evaluate};
})(E);
export default advanced;
