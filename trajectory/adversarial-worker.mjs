import {experiment} from './adversarial.mjs';
self.onmessage=({data})=>{try{const result=experiment(data.doc,data.path,data.tonic,value=>self.postMessage({type:'progress',value}));self.postMessage({type:'done',result})}catch(e){self.postMessage({type:'error',message:e.message||String(e)})}};
