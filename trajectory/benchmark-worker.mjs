import B from './audio-benchmark.mjs';
self.onmessage=({data})=>{
 try{
  const {samples,sampleRate,refText,settings}=data;
  const report=B.run(samples,sampleRate,refText,settings,progress=>self.postMessage({type:'progress',...progress}));
  self.postMessage({type:'done',report});
 }catch(e){self.postMessage({type:'error',message:e?.message||String(e)})}
};
