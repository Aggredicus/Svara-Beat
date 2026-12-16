import E from './engine.mjs';
const reconstruction = (function reconstruction(E){
 const finite=Number.isFinite;
 // Review-only MAP-like three-state octave lattice. Costs are heuristic, not probabilities.
 // Trusted frames, gaps, and sustained notes anchor the original contour.
 function reconstruct(raw,duration){
  if(!Array.isArray(raw)||raw.length<2||raw.length>20000||!finite(duration)||duration<=0||duration>300)throw Error("Invalid reconstruction input");
  let prior=-1;
  for(const q of raw){if(!q||!finite(q.t)||q.t<=prior||q.t<0||q.t>duration||!(q.p===null||finite(q.p)&&Math.abs(q.p)<=4800)||!finite(q.confidence)||q.confidence<0||q.confidence>1)throw Error("Invalid raw frame");prior=q.t}
  if(raw[0].t!==0||Math.abs(raw.at(-1).t-duration)>1e-6)throw Error("Raw frames must span transcription");
  const points=raw.map(q=>({...q})),changes=[];
  // Only consider short, uncertain islands bounded by reliable voiced observations.
  // A sustained octave change is never folded to match a musical target.
  for(let i=1;i<raw.length-1;){
   if(raw[i].p===null||raw[i].confidence>=.75){i++;continue}
   let j=i;while(j+1<raw.length-1&&raw[j+1].p!==null&&raw[j+1].confidence<.75&&raw[j+1].t-raw[j].t<=.06)j++;
   const a=raw[i-1],z=raw[j+1],span=z.t-a.t;
   if(a.p!==null&&z.p!==null&&a.confidence>=.75&&z.confidence>=.75&&span<=.150001&&Math.abs(z.p-a.p)<=350&&raw[i].t-a.t<=.06&&z.t-raw[j].t<=.06){
    const candidates=[];
    for(let k=i;k<=j;k++){
     const q=raw[k],expected=a.p+(z.p-a.p)*(q.t-a.t)/span,delta=q.p-expected;
     const opts=[0,-1200,1200].map(shift=>({shift,p:q.p+shift,cost:Math.pow((q.p+shift-expected)/90,2)+(shift?3+8*q.confidence:0)})).filter(c=>Math.abs(c.p)<=4800);
     candidates.push({q,expected,opts,delta})
    }
    // Minimum-cost path with a local derivative continuity penalty.
    const costs=[],back=[];
    for(let k=0;k<candidates.length;k++){
     const c=candidates[k];costs[k]=[];back[k]=[];
     for(let m=0;m<c.opts.length;m++){
      const cur=c.opts[m];if(!k){costs[k][m]=cur.cost;back[k][m]=-1;continue}
      let best=Infinity,ix=0;const prev=candidates[k-1];
      for(let n=0;n<prev.opts.length;n++){let dv=(cur.p-prev.opts[n].p)-(c.expected-prev.expected),v=costs[k-1][n]+cur.cost+Math.min(50,(dv/100)**2);if(v<best){best=v;ix=n}}
      costs[k][m]=best;back[k][m]=ix;
     }
    }
    let last=costs.at(-1),ix=last.indexOf(Math.min(...last)),selected=[];
    for(let k=candidates.length-1;k>=0;k--){selected[k]=candidates[k].opts[ix];ix=back[k][ix]}
    // Require the entire island to support an octave error, not a real excursion.
    if(selected.every((c,k)=>c.shift!==0&&Math.abs(c.p-candidates[k].expected)<=100&&Math.abs(candidates[k].delta)>=1050)&&selected.every(c=>c.shift===selected[0].shift)){
     for(let k=0;k<selected.length;k++){let n=i+k;points[n].p=selected[k].p;changes.push({index:n,t:raw[n].t,from:raw[n].p,to:points[n].p,reason:"short-uncertain-octave-island"})}
    }
   }
   i=j+1
  }
  return {points,changes,stats:{frames:raw.length,voiced:raw.filter(q=>q.p!==null).length,uncertain:raw.filter(q=>q.p!==null&&q.confidence<.75).length,corrected:changes.length,method:"bounded-octave-lattice-v1",confidence:"heuristic; not calibrated probability"}}
 }
 function report(raw,duration){const x=reconstruct(raw,duration);return {...x.stats,changes:x.changes}}
 function apply(d){E.validate(d);if(!d.raw)throw Error("No raw pitch evidence");const result=reconstruct(d.raw,d.duration);return {...result,path:E.simplify(result.points,8)}}
 return {reconstruct,report,apply}
})(E);
export default reconstruction;
