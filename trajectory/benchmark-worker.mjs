import B from './audio-benchmark.mjs';
import {experimentAudio} from './adversarial.mjs';
self.onmessage=({data})=>{
 try{
  const {samples,sampleRate,refText,settings}=data;
  if(data.stress){const ref=B.reference(refText,{kind:settings.kind,start:settings.referenceStart,duration:settings.duration,sa:settings.sa,nulls:settings.nulls});const report=experimentAudio(samples,ref,value=>self.postMessage({type:'stress-progress',value}));self.postMessage({type:'stress-done',report});return}
  const report=B.run(samples,sampleRate,refText,settings,progress=>self.postMessage({type:'progress',...progress}));
  self.postMessage({type:'done',report});
 }catch(e){self.postMessage({type:'error',message:e?.message||String(e)})}
};
