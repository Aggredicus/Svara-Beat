import {FrameWindow} from './streaming.mjs';
import Q from './echo.mjs';
class SvaraCapture extends AudioWorkletProcessor {
 constructor(){
  super();this.window=new FrameWindow(sampleRate);this.channel=null;this.pending=false;this.dropped=0;this.cal=null;this.cancel=null;this.buffer=new Float32Array(128);
  this.port.onmessage=({data})=>{
   if(data.type==='connect'&&data.port){this.channel?.close();this.channel=data.port;this.channel.onmessage=({data:m})=>{
    if(m.type==='ack')this.pending=false;
    if(m.type==='model'){try{this.cancel=new Q.Canceller(sampleRate,m.model);this.window.reset();this.channel.postMessage({type:'model-ready',delayMs:m.model.delayMs,validationDb:m.model.validationDb})}catch(e){this.channel.postMessage({type:'calibration-error',message:e.message})}}
   };this.pending=false;this.window.reset()}
   else if(data.type==='calibrate'){const start=data.start,length=data.length;if(Number.isSafeInteger(start)&&start>=currentFrame&&length===Math.round(sampleRate*2.8)&&sampleRate<=96000){this.cancel=null;this.cal={start,length,ref:new Float32Array(length),mic:new Float32Array(length)};this.window.reset()}else this.channel?.postMessage({type:'calibration-error',message:'Invalid or late calibration schedule'})}
   else if(data.type==='close'){this.channel?.close();this.channel=null;this.cal=null;this.cancel=null;this.pending=false}
  };
 }
 process(inputs,outputs){
  for(const output of outputs)for(const channel of output)channel.fill(0);
  const samples=inputs[0]?.[0],ref=inputs[1]?.[0];
  if(!this.channel||!samples?.length)return true;
  if(this.cal){const c=this.cal,a=Math.max(currentFrame,c.start),z=Math.min(currentFrame+samples.length,c.start+c.length);if(z>a){c.mic.set(samples.subarray(a-currentFrame,z-currentFrame),a-c.start);if(ref)c.ref.set(ref.subarray(a-currentFrame,z-currentFrame),a-c.start)}if(currentFrame+samples.length>=c.start+c.length){this.cal=null;this.channel.postMessage({type:'calibration',mic:c.mic,ref:c.ref},[c.mic.buffer,c.ref.buffer]);this.window.reset()}return true}
  let clean=samples;if(this.cancel){if(this.buffer.length!==samples.length)this.buffer=new Float32Array(samples.length);clean=this.cancel.process(samples,ref,currentFrame,this.buffer)}
  this.window.push(clean,currentFrame,(endFrame,snapshot)=>{
   if(this.pending){this.dropped++;return}
   const data=snapshot();this.pending=true;
   this.channel.postMessage({type:'frame',samples:data,centerSeconds:(endFrame-data.length/2)/sampleRate,dropped:this.dropped},[data.buffer]);
  });return true;
 }
}
registerProcessor('svara-capture',SvaraCapture);
