import E from './engine.mjs';
import A from './advanced.mjs';
import O from './ornaments.mjs';
const phraseGrammar = (function grammar(E,A,O){
 const pc=n=>((n%12)+12)%12, alphabet=12,alpha=.5;
 function phrases(path,duration){
  const runs=O.voicedRuns(path,duration),result=[];
  for(const run of runs){
   let events=[],candidate=null,count=0,first=0,active=null;
   for(const q of run){const n=Math.round(q.p/100);if(n===candidate)count++;else{candidate=n;count=1;first=q.t}
    if(count>=3&&(!active||active.note!==n)){if(active){active.end=first;events.push(active)}active={note:n,pc:pc(n),start:first,end:q.t}}
   }
   if(active){active.end=run.at(-1).t;events.push(active)}
   if(events.length)result.push(events)
  }return result
 }
 function train(examples){
  if(!Array.isArray(examples)||examples.length<2||examples.length>40)throw Error("Provide 2–40 labeled STF examples");
  const map=new Map();let totalPoints=0;
  for(const e of examples){
   if(!e||typeof e.label!=="string"||!e.label.trim()||e.label.length>80)throw Error("Invalid example label");
   const d=A.validateMetadata(e.doc);totalPoints+=d.paths[0].length;if(totalPoints>100000)throw Error("Example corpus exceeds 100,000 points");
   let m=map.get(e.label);if(!m){if(map.size>=12)throw Error("Maximum 12 labels");m={label:e.label,examples:0,notes:0,transitions:0,unigram:Array(12).fill(0),first:Array(12).fill(0),last:Array(12).fill(0),bi:new Map(),tri:new Map(),directions:new Map(),motifs:new Map()};map.set(e.label,m)}
   m.examples++;
   const runs=phrases(d.paths[0],d.duration);
   for(const seq of runs){
    m.first[seq[0].pc]++;m.last[seq.at(-1).pc]++;
    for(let i=0;i<seq.length;i++){
     const x=seq[i];m.notes++;m.unigram[x.pc]++;
     if(i){const prev=seq[i-1],dir=Math.sign(x.note-prev.note),key=String(prev.pc);if(!m.bi.has(key))m.bi.set(key,Array(12).fill(0));m.bi.get(key)[x.pc]++;m.transitions++;const dkey=prev.pc+":"+x.pc;if(!m.directions.has(dkey))m.directions.set(dkey,[0,0,0]);m.directions.get(dkey)[dir+1]++}
     if(i>=2){let key=seq[i-2].pc+":"+seq[i-1].pc;if(!m.tri.has(key))m.tri.set(key,Array(12).fill(0));m.tri.get(key)[x.pc]++;let motif=key+":"+x.pc;m.motifs.set(motif,(m.motifs.get(motif)||0)+1)}
    }
   }
  }
  if(map.size<2)throw Error("Need at least two different labels");
  for(const m of map.values())if(m.transitions<3)throw Error("Each label needs at least three transitions: "+m.label);
  return [...map.values()]
 }
 function prob(counts,index,n){return ((counts?.[index]||0)+alpha)/((counts?.reduce((s,x)=>s+x,0)||0)+alpha*n)}
 function rank(models,path,duration){
  const runs=phrases(path,duration),transitions=runs.reduce((n,s)=>n+Math.max(0,s.length-1),0),notes=runs.reduce((n,s)=>n+s.length,0);
  if(transitions<3)return {notes,transitions,ranking:[],decision:null,reason:"Insufficient phrase evidence (at least three transitions required).",notice:"Example-relative model, not a validated raga classifier."};
  let ranking=models.map(m=>{
   let log=0,terms=0,unseen=0,matches=new Map();
   for(const seq of runs){
    for(let i=0;i<seq.length;i++){let x=seq[i],p=prob(m.unigram,x.pc,alphabet);
     if(i===0){log+=Math.log(prob(m.first,x.pc,alphabet));terms++}
     else {let prev=seq[i-1],b=m.bi.get(String(prev.pc));if(!b?.[x.pc])unseen++;let bProb=prob(b,x.pc,alphabet);
      p=.15*p+.85*bProb;
      if(i>=2){let k=seq[i-2].pc+":"+prev.pc,t=m.tri.get(k),motif=k+":"+x.pc;if(t)p=.25*p+.75*prob(t,x.pc,alphabet);if(m.motifs.has(motif))matches.set(motif,(matches.get(motif)||0)+1)}
      log+=Math.log(p);terms++;log+=.35*Math.log(prob(m.directions.get(prev.pc+":"+x.pc),Math.sign(x.note-prev.note)+1,3));terms+=.35
     }
    }
    log+=Math.log(prob(m.last,seq.at(-1).pc,alphabet));terms++
   }
   return {label:m.label,examples:m.examples,trainingTransitions:m.transitions,meanLogLikelihood:log/terms,unseenTransitionFraction:unseen/transitions,matchedMotifs:[...matches].map(([key,count])=>({pitchClasses:key.split(":").map(Number),count})).sort((a,b)=>b.count-a.count).slice(0,12)}
  }).sort((a,b)=>b.meanLogLikelihood-a.meanLogLikelihood||a.label.localeCompare(b.label));
  const best=ranking[0],gap=best.meanLogLikelihood-ranking[1].meanLogLikelihood;
  let decision=gap>=.15&&best.unseenTransitionFraction<=.4?best.label:null;
  return {notes,transitions,ranking,decision,margin:gap,reason:decision?"Best relative example fit; not a raga identification.":"Abstained: ambiguous or unfamiliar transitions.",notice:"Smoothed sequence likelihood; heuristic thresholds, not calibrated probabilities or a validated raga classifier."}
 }
 function demo(){return [{label:"Demo A · rising groups",doc:A.symbolic("S R G P D S' - S R G P D S'",220,90)},{label:"Demo B · descending groups",doc:A.symbolic("S' D P G R S - S' D P G R S",220,90)}]}
 return {phrases,train,rank,demo}
})(E,A,O);
export default phraseGrammar;
