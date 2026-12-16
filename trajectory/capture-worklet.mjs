import {FrameWindow} from './streaming.mjs';
class SvaraCapture extends AudioWorkletProcessor {
 constructor(){
  super();this.window=new FrameWindow(sampleRate);this.channel=null;this.pending=false;this.dropped=0;
  this.port.onmessage=({data})=>{
   if(data.type==='connect'&&data.port){this.channel?.close();this.channel=data.port;this.channel.onmessage=({data:m})=>{if(m.type==='ack')this.pending=false};this.pending=false;this.window.reset()}
   else if(data.type==='close'){this.channel?.close();this.channel=null;this.pending=false}
  };
 }
 process(inputs,outputs){
  // Never monitor microphone audio through the speakers.
  for(const output of outputs)for(const channel of output)channel.fill(0);
  const samples=inputs[0]?.[0];
  if(this.channel&&samples?.length)this.window.push(samples,currentFrame,(endFrame,snapshot)=>{
   if(this.pending){this.dropped++;return}
   const data=snapshot();this.pending=true;
   this.channel.postMessage({type:'frame',samples:data,centerSeconds:(endFrame-data.length/2)/sampleRate,dropped:this.dropped},[data.buffer]);
  });
  return true;
 }
}
registerProcessor('svara-capture',SvaraCapture);
