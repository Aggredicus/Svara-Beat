import E from './engine.mjs';
import G from './grammar.mjs';
import S from './security.mjs';
const corpus = (function corpus(E,G,S){
 const finite=Number.isFinite, median=xs=>{let a=[...xs].sort((x,y)=>x-y);return a.length?(a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2:null};
 const field=(v,k,max=160)=>{if(typeof v!=="string"||!v.trim()||v.length>max)throw Error("Invalid "+k);return v.trim()};
 const norm=v=>v.normalize("NFKC").trim().toLowerCase();
 function cleanDoc(d){return S.importDocument(JSON.stringify(d))}
 function signature(d){return JSON.stringify([d.duration,d.paths[0].map(q=>[q.t,q.p===null?null:Math.round((q.p+1200*Math.log2(d.tonicHz/220))*1000)/1000])])}
 function prepare(bundle){
  S.bounded(bundle);if(!bundle||bundle.format!=="SvaraCorpus"||bundle.version!=="0.1"||!Array.isArray(bundle.records)||bundle.records.length<2||bundle.records.length>40)throw Error("Expected SvaraCorpus 0.1 with 2–40 records");
  const kind=bundle.kind;if(!["synthetic","user-supplied"].includes(kind))throw Error("Declare corpus kind synthetic or user-supplied");
  const rows=[],ids=new Set(),total={points:0};const seen=new Map(),splits={train:0,test:0},leakage=[];
  function group(key,part){const old=seen.get(key);if(old&&old!==part)leakage.push(key.slice(0,220));else seen.set(key,part)}
  for(const x of bundle.records){
   if(!x||!["train","test"].includes(x.split))throw Error("Every record needs train or test split");
   const id=field(x.id,"id"),artist=field(x.artist,"artist pseudonym"),composition=field(x.composition,"composition ID"),recording=field(x.recording,"recording ID"),label=field(x.label,"label");
   if(ids.has(norm(id)))throw Error("Duplicate record ID");ids.add(norm(id));splits[x.split]++;
   const doc=cleanDoc(x.doc);total.points+=doc.paths.reduce((s,p)=>s+p.length,0)+(doc.raw?.length||0);
   const estimates=[];
   if(x.estimates!==undefined){if(!Array.isArray(x.estimates)||x.estimates.length>8)throw Error("Expected up to eight named estimates");const names=new Set();for(const z of x.estimates){const method=field(z.method,"method",80);if(names.has(norm(method)))throw Error("Duplicate estimate method");names.add(norm(method));let estimate=cleanDoc(z.doc);if(Math.abs(estimate.duration-doc.duration)>1e-6)throw Error("Reference and estimate duration must match: "+id);total.points+=estimate.paths.reduce((s,p)=>s+p.length,0)+(estimate.raw?.length||0);estimates.push({method,doc:estimate})}}
   if(total.points>100000)throw Error("Corpus exceeds 100,000 combined points");
   for(const [k,v] of [["artist",artist],["composition",composition],["recording",recording]])group(k+":"+norm(v),x.split);
   // Exact normalized contour duplicate check, in addition to declared identity separation.
   const sig="contour:"+signature(doc),old=seen.get(sig);if(old&&old!==x.split)leakage.push("identical reference contour: "+id);else seen.set(sig,x.split);
   rows.push({id,artist,composition,recording,label,split:x.split,doc,estimates})
  }
  if(!splits.train||!splits.test)throw Error("Both train and test splits required");
  if(leakage.length)throw Error("Train/test leakage: "+[...new Set(leakage)].slice(0,10).join("; "));
  return {kind,records:rows,summary:{train:splits.train,test:splits.test,points:total.points,publicReleaseApproved:false,identityNotice:"Separation checked using supplied IDs and exact reference contours, not independently verified identities or near-duplicate detection."}}
 }
 function pitchMetrics(ref,est){
  const truth=ref.raw?.length?ref.raw:ref.paths[0],path=est.paths[0],shift=1200*Math.log2(est.tonicHz/ref.tonicHz),errs=[];
  let tp=0,fp=0,fn=0,tn=0,pitchHits=0,chromaHits=0;
  for(const q of truth){let a=q.p,b=E.at(path,q.t);if(b!==null)b+=shift;if(a===null&&b===null)tn++;else if(a===null)fp++;else if(b===null)fn++;else{tp++;let d=Math.abs(a-b);errs.push(d);if(d<=25)pitchHits++;let chroma=Math.min(d%1200,1200-d%1200);if(chroma<=25)chromaHits++}}
  return {frames:truth.length,tp,fp,fn,tn,pitchHits,chromaHits,rawPitchAccuracy25:tp+fn?pitchHits/(tp+fn):null,rawChromaAccuracy25:tp+fn?chromaHits/(tp+fn):null,voicingF1:2*tp+fp+fn?2*tp/(2*tp+fp+fn):null,medianAbsoluteCents:median(errs)}
 }
 function evaluate(prepared){
  const train=prepared.records.filter(x=>x.split==="train"),test=prepared.records.filter(x=>x.split==="test"),models=G.train(train.map(x=>({label:x.label,doc:x.doc})));
  let known=new Set(models.map(x=>x.label));if(test.some(x=>!known.has(x.label)))throw Error("Test label absent from training; use a separate open-set study");
  const predictions=test.map(x=>{const p=G.rank(models,x.doc.paths[0],x.doc.duration);return {id:x.id,expected:x.label,predicted:p.decision,correct:p.decision===x.label,abstained:p.decision===null}});
  const labels=[...known].sort(),perLabel=labels.map(label=>{let rows=predictions.filter(x=>x.expected===label);return {label,examples:rows.length,correct:rows.filter(x=>x.correct).length,abstained:rows.filter(x=>x.abstained).length}});
  const methods=[...new Set(test.flatMap(x=>x.estimates.map(e=>e.method)))].sort();
  let pitch=[];
  for(const method of methods){
   const pairs=test.map(x=>({x,e:x.estimates.find(z=>z.method===method)}));if(pairs.some(p=>!p.e))throw Error("Every compared method must cover the same held-out records: "+method);
   const rows=pairs.map(({x,e})=>({id:x.id,...pitchMetrics(x.doc,e.doc)})),sum=k=>rows.reduce((s,v)=>s+v[k],0),tp=sum("tp"),fp=sum("fp"),fn=sum("fn");
   pitch.push({method,records:rows.length,frames:sum("frames"),microPitchAccuracy25:tp+fn?sum("pitchHits")/(tp+fn):null,microChromaAccuracy25:tp+fn?sum("chromaHits")/(tp+fn):null,microVoicingF1:2*tp+fp+fn?2*tp/(2*tp+fp+fn):null,perRecord:rows})
  }
  return {format:"SvaraCorpusReport",version:"0.1",kind:prepared.kind,split:prepared.summary,grammar:{records:test.length,accuracy:predictions.filter(x=>x.correct).length/test.length,coverage:predictions.filter(x=>!x.abstained).length/test.length,perLabel,predictions},pitch,notice:"User-supplied labels, identity and reference quality are unverified. No audio inference executed in this comparison; pitch estimates are supplied files. Synthetic examples are not real-vocal validation. No public rights approval."}
 }
 return {prepare,evaluate,pitchMetrics}
})(E,G,S);
export default corpus;
