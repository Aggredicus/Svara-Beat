import E from './engine.mjs';
self.onmessage=({data})=>{try{const doc=E.analyze(data.samples,data.sampleRate,data.tonic,value=>self.postMessage({type:'progress',value}));self.postMessage({type:'done',doc})}catch(e){self.postMessage({type:'error',message:e.message||String(e)})}};
