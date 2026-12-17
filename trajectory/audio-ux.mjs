// Audio UX policy; no microphone monitoring, network or device identifiers.
export const DEFAULT_VOLUME=80;
export const COUNT_IN_SECONDS=3,COUNT_IN_LEAD_SECONDS=.45;
export const COUNT_IN_PEAK=.34,COUNT_IN_TONE_SECONDS=.28;
// A single, pre-rendered buffer avoids scheduling three tiny oscillator
// envelopes independently on a resource-constrained phone. The last 720 ms
// are silent before the downbeat. Master output volume still applies.
export function countInPCM(rate){
 if(!Number.isFinite(rate)||rate<8000||rate>192000)throw Error('Unsupported count-in sample rate');
 const out=new Float32Array(Math.round(rate*COUNT_IN_SECONDS)),freq=[740,880,1047];
 for(let beat=0;beat<COUNT_IN_SECONDS;beat++){
  const offset=Math.round(beat*rate),length=Math.round(COUNT_IN_TONE_SECONDS*rate);
  for(let i=0;i<length;i++){
   const t=i/rate,env=Math.max(0,Math.min(1,t/.012,(COUNT_IN_TONE_SECONDS-t)/.11)),phase=2*Math.PI*freq[beat]*t;
   out[offset+i]=COUNT_IN_PEAK*env*(.82*Math.sin(phase)+.18*Math.sin(2*phase));
  }
 }
 return out;
}
export const DEFAULT_GUIDE_LEVEL=55;
// Audio-clock seconds remaining. The pre-scheduling lead and downbeat itself
// are deliberately blank: only 3, 2 and 1 appear during the audible count-in.
export function countdownLabel(remaining){
 return Number.isFinite(remaining)&&remaining>0&&remaining<=COUNT_IN_SECONDS?String(Math.ceil(remaining)):'';
}
export const GUIDE_PEAK=.28, BEAT_PEAK=.09, DRONE_PEAK=.04;
export function volume(value){
 const n=Number(value);return Number.isFinite(n)?Math.max(0,Math.min(100,n)):DEFAULT_VOLUME;
}
export function outputGain(value){return (volume(value)/100)**1.4}
export function microphoneConstraints(mode){
 return {audio:{channelCount:{ideal:1},echoCancellation:mode==='browser',noiseSuppression:false,autoGainControl:false}};
}
// Wait for the actual audio clock, not a wall-clock guess after getUserMedia.
// The outer timeout also handles a resume() promise that never settles.
export async function readyAudio(ctx,isCurrent=()=>true,timeout=4500){
 const deadline=performance.now()+timeout;
 let timer;
 try{
  await Promise.race([ctx.resume(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Audio output did not resume. Check your device and try again.')),timeout)})]);
 }finally{clearTimeout(timer)}
 if(!isCurrent())return false;
 const start=ctx.currentTime;
 while(isCurrent()&&(ctx.state!=='running'||ctx.currentTime-start<.12)){
  if(performance.now()>=deadline)throw Error('Audio clock not running. Check your media output or Bluetooth route and try again.');
  await new Promise(resolve=>setTimeout(resolve,30));
 }
 return isCurrent();
}
export function signalLevel(rms){
 if(!Number.isFinite(rms)||rms<=0)return 'no signal';
 const db=20*Math.log10(rms);
 return Math.round(db)+' dBFS · '+(db<-44?'very quiet':db>-6?'loud · reduce input if clipping':'signal detected');
}
