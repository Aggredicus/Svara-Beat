import {practicePitch} from './live-pitch.mjs';
import Q from './echo.mjs';
let channel=null;
self.onmessage=({data})=>{
 if(data.type!=='connect'||!data.port)return;
 const rate=data.rate,mode=data.mode==='quiet'?'quiet':data.mode==='fast'?'fast':'accurate';
 if(!Number.isFinite(rate)||rate<8000||rate>192000){self.postMessage({type:'error',message:'Unsupported sample rate'});return}
 channel?.close();channel=data.port;
 channel.onmessage=({data:m})=>{
  if(m.type==='calibration'){try{const model=Q.calibrate(m.ref,m.mic,rate);channel.postMessage({type:'model',model})}catch(e){self.postMessage({type:'calibration-error',message:e.message||String(e)})}return}
  if(m.type==='model-ready'||m.type==='calibration-error'){self.postMessage(m);return}
  if(m.type!=='frame')return;
  try{
   const start=performance.now(),z=practicePitch(m.samples,rate,mode);
   self.postMessage({type:'pitch',...z,centerSeconds:m.centerSeconds,dropped:m.dropped,computeMs:performance.now()-start});
  }catch(e){self.postMessage({type:'error',message:e.message||String(e)})}
  finally{channel.postMessage({type:'ack'})}
 };
 self.postMessage({type:'ready'});
};
