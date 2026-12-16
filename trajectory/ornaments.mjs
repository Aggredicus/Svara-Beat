import E from './engine.mjs';
const laboratory = (function laboratory(E){
 const finite=Number.isFinite,dt=.025,median=a=>{let s=[...a].sort((x,y)=>x-y);return s.length?s[Math.floor(s.length/2)]:null};
 function validate(path,duration){if(!Array.isArray(path)||path.length<2||path.length>20000||!finite(duration)||duration<=0||duration>300)throw Error("Invalid contour");let t=-1;for(const q of path){if(!q||!finite(q.t)||q.t<=t||q.t<0||q.t>duration+1e-8||!(q.p===null||finite(q.p)&&Math.abs(q.p)<=4800))throw Error("Invalid contour point");t=q.t}if(path[0].t!==0||Math.abs(t-duration)>1e-6)throw Error("Contour must span duration")}
 function voicedRuns(path,duration){
  validate(path,duration);const runs=[];let active=[];
  // Split at every explicit unvoiced boundary, even if the gap is shorter than the analysis grid.
  let segment=[];const flush=()=>{if(segment.length>=2){let a=segment[0].t,z=segment.at(-1).t,pts=[];for(let k=0;k<=Math.floor((z-a)/dt+1e-8);k++){let t=Math.min(z,a+k*dt),p=E.at(segment,t);if(p!==null)pts.push({t,p})}if(pts.length>=2)runs.push(pts)}segment=[]};
  for(const q of path){if(q.p===null)flush();else segment.push(q)}flush();return runs
 }
 function spectrum(y){
  const n=y.length;if(n<24)return {rateHz:null,periodicity:0,amplitudeCents:null};
  // Remove linear trend before fitting sine/cosine. The fit is a descriptor, not a pitch smoother.
  const mt=(n-1)/2,mean=y.reduce((s,v)=>s+v,0)/n;
  let num=0,den=0;for(let i=0;i<n;i++){num+=(i-mt)*(y[i]-mean);den+=(i-mt)**2}
  const slope=num/den,v=y.map((p,i)=>p-mean-slope*(i-mt)),energy=v.reduce((s,p)=>s+p*p,0);
  if(energy/n<20)return {rateHz:null,periodicity:0,amplitudeCents:null};
  let best={rateHz:null,periodicity:0,amplitudeCents:null};
  // Require at least two cycles in the observed window.
  for(let f=1;f<=8.00001;f+=.1){if(f*(n-1)*dt<2)continue;let ss=0,cc=0,sc=0,ys=0,yc=0;
   for(let i=0;i<n;i++){let a=2*Math.PI*f*i*dt,s=Math.sin(a),c=Math.cos(a);ss+=s*s;cc+=c*c;sc+=s*c;ys+=v[i]*s;yc+=v[i]*c}
   let d=ss*cc-sc*sc;if(d<1e-8)continue;let a=(ys*cc-yc*sc)/d,b=(yc*ss-ys*sc)/d,fit=Math.max(0,Math.min(1,(a*ys+b*yc)/energy));
   if(fit>best.periodicity)best={rateHz:Math.round(f*10)/10,periodicity:fit,amplitudeCents:Math.hypot(a,b)}
  }return best
 }
 function describe(points){
  if(points.length<8)return null;let y=points.map(q=>q.p),span=points.at(-1).t-points[0].t;if(span<=0)return null;
  let min=Math.min(...y),max=Math.max(...y),range=max-min,net=y.at(-1)-y[0],vel=[],acc=[],travel=0,turns=0,direction=0,extreme=y[0];
  // Turning points with 15-cent hysteresis; avoid counting small tracking jitter as ornament.
  for(let i=1;i<y.length;i++){let d=y[i]-y[i-1],v=d/dt;vel.push(v);travel+=Math.abs(d);if(i>1)acc.push((v-vel.at(-2))/dt);
   if(direction===0){if(Math.abs(y[i]-extreme)>=15){direction=Math.sign(y[i]-extreme);extreme=y[i]}}
   else if(direction>0){if(y[i]>extreme)extreme=y[i];else if(extreme-y[i]>=15){turns++;direction=-1;extreme=y[i]}}
   else{if(y[i]<extreme)extreme=y[i];else if(y[i]-extreme>=15){turns++;direction=1;extreme=y[i]}}
  }
  let periodic=spectrum(y),monotonicity=travel?Math.abs(net)/travel:0,kind="mixed";
  if(range<35)kind="sustain";
  else if(turns>=3&&range>=45&&periodic.periodicity>=.65)kind="oscillation-like";
  else if(Math.abs(net)>=80&&monotonicity>=.8)kind=net>0?"ascending-glide":"descending-glide";
  else if(turns>=1&&range>=65)kind="turn-like";
  return {start:points[0].t,end:points.at(-1).t,kind,samples:y.length,rangeCents:range,netCents:net,turns,monotonicity,medianAbsVelocity:median(vel.map(Math.abs)),maxAbsVelocity:Math.max(...vel.map(Math.abs)),rmsCurvature:Math.sqrt(acc.reduce((s,v)=>s+v*v,0)/Math.max(1,acc.length)),rateHz:kind==="oscillation-like"?periodic.rateHz:null,amplitudeCents:kind==="oscillation-like"?periodic.amplitudeCents:null,periodicity:periodic.periodicity};
 }
 function analyze(path,duration){
  const runs=voicedRuns(path,duration),segments=[];
  // Nonoverlapping windows, except a short final tail is folded into the preceding window.
  for(const run of runs){for(let i=0;i<run.length;){let end=Math.min(run.length,i+41);if(run.length-end<8)end=run.length;let q=describe(run.slice(i,end));if(q)segments.push(q);if(end===run.length)break;i=end-1}}
  const counts={};for(const s of segments)counts[s.kind]=(counts[s.kind]||0)+1;
  return {version:"ornament-geometry-1",sampleIntervalSeconds:dt,voicedRuns:runs.length,segments,counts,notice:"Geometric descriptors, not expert ornament identities or calibrated probabilities."}
 }
 function agreement(reference,estimate,duration){
  validate(reference,duration);validate(estimate,duration);let matched=0,refVoiced=0,estVoiced=0,sum=0,n=0,last=null,velocityErrors=[];
  for(let i=0;i<=Math.floor(duration/dt+1e-8);i++){let t=Math.min(duration,i*dt),a=E.at(reference,t),b=E.at(estimate,t);n++;if(a!==null)refVoiced++;if(b!==null)estVoiced++;if(a!==null&&b!==null){matched++;sum+=Math.abs(a-b);if(last)velocityErrors.push(Math.abs((a-last.a)-(b-last.b))/dt);last={a,b}}else last=null}
  return {frames:n,matched,referenceVoiced:refVoiced,estimateVoiced:estVoiced,voicedOverlap:refVoiced+estVoiced-matched?matched/(refVoiced+estVoiced-matched):null,meanAbsoluteCents:matched?sum/matched:null,medianVelocityError:median(velocityErrors),notice:"Same-time diagnostic only; no temporal warping, no changes to grades."}
 }
 return {analyze,describe,agreement,voicedRuns}
})(E);
export default laboratory;
