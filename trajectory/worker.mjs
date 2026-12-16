import E from './engine.mjs';
import A from './advanced.mjs';
self.onmessage=({data})=>{try{let {samples,sampleRate,tonic,mode}=data;let doc=E.analyze(samples,sampleRate,tonic,value=>self.postMessage({type:'progress',value}),(x,sr)=>A.ensemble(x,sr,mode==='fast'?'fast':'accurate'));doc.analysis={mode:mode==='fast'?'fast':'accurate',tonicCandidates:A.tonicCandidates(doc.raw,tonic)};self.postMessage({type:'done',doc})}catch(e){self.postMessage({type:'error',message:e.message||String(e)})}};
