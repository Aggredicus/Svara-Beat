import A from './advanced.mjs';
let channel=null;
self.onmessage=({data})=>{
 if(data.type!=='connect'||!data.port)return;
 const rate=data.rate,mode=data.mode==='accurate'?'accurate':'fast';
 if(!Number.isFinite(rate)||rate<8000||rate>192000){self.postMessage({type:'error',message:'Unsupported sample rate'});return}
 channel?.close();channel=data.port;
 channel.onmessage=({data:m})=>{
  if(m.type!=='frame')return;
  try{
   const start=performance.now(),z=A.ensemble(m.samples,rate,mode);
   self.postMessage({type:'pitch',...z,centerSeconds:m.centerSeconds,dropped:m.dropped,computeMs:performance.now()-start});
  }catch(e){self.postMessage({type:'error',message:e.message||String(e)})}
  finally{channel.postMessage({type:'ack'})}
 };
 self.postMessage({type:'ready'});
};
