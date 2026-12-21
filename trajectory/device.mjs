// Recital audio preflight. Inputs are short-lived estimator outputs, never PCM.
// All times are relative to the Web Audio clock. No time correction is applied.
export const duration = 7;
export const tones = [277, 415, 330].map((hz, i) => ({ hz, start: 1 + i * 1.3 }));
export const toneSeconds = .7;
const finite = Number.isFinite;
const round = value => finite(value) ? Math.round(value*10)/10 : null;
function quantile(values,q){
  const a=values.filter(finite).sort((x,y)=>x-y);
  return a.length ? a[Math.ceil(a.length*q)-1] : null;
}
const level = frames => round(20*Math.log10(quantile(frames.map(f=>f.rms),.5)));
const voiced = f=>f.hz>0&&f.confidence>=.5;
const ratio = (frames,match)=>frames.length ? round(100*frames.filter(match).length/frames.length) : null;
const selection = (value,allowed) => allowed.includes(value)?value:null;

export function direction(time){
  if(time<1)return 'Stay silent while we sample the room.';
  if(time<5)return 'Listen to three tones. Stay silent until prompted.';
  return 'Hum a comfortable steady note now.';
}
export function micError(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError': return 'Microphone blocked. Allow microphone access for this site and in system settings, then retry.';
    case 'NotFoundError':
    case 'OverconstrainedError': return 'No usable microphone found. Connect a microphone and try again.';
    case 'NotReadableError':
    case 'AbortError': return 'Microphone unavailable. Close other audio apps or reconnect the input, then try again.';
    default:return error?.message || 'Could not start the microphone. Check the input device and retry.';
  }
}

// A quiet baseline, three distinct expected frequencies, and a voiced positive
// control distinguish guide pickup from a dead input or an already noisy room.
export function summarize(frames,config={}){
 const during=(start,end)=>frames.filter(f=>f.t>=start&&f.t<end);
 const room=during(.12,.88),hum=during(5.25,6.85);
 const roomVoiced=ratio(room,voiced),humVoiced=ratio(hum,voiced);
 const taps=[];
 const tests=tones.map(({hz,start})=>{
   const audible=during(start+.075,start+toneSeconds+.45);
   const same=f=>voiced(f)&&Math.abs(1200*Math.log2(f.hz/hz))<=50;
   const matching=audible.filter(same);
   const sequence = during(start,start+.62);
   // First of three consecutive voiced windows. This includes estimator and
   // attack effects. It is not an accurate acoustic impulse-response measurement.
   const onset=sequence.find((f,i)=>i+2<sequence.length&&sequence[i+2].t-f.t<.105&&sequence.slice(i,i+3).every(same));
   const matchPercent=ratio(audible,same);
   const heard=matching.length>=5&&matchPercent>=25;
   if(heard&&onset)taps.push((onset.t-start)*1000);
   return {frames:audible.length,matchPercent,heard,levelDbfs:level(audible)};
 });
 const enough=room.length>=10&&hum.length>=16&&tests.every(x=>x.frames>=12);
 const heard=tests.filter(x=>x.heard).length;
 let result;
 if(!enough)result='insufficient';
 else if(roomVoiced>20)result='noisy';
 else if(heard>=2)result='bleed';
 else if(heard)result='possible';
 else if(humVoiced<35)result='weak';
 else result='low';
 const output = {
   format:'SvaraAudioCheck',version:1,result,
   tracking:selection(config.tracking,['fast','accurate','quiet']),
   route:selection(config.route,['browser','calibrated','raw']),
   browserEcho:typeof config.browserEcho==='boolean'?config.browserEcho:null,
   sampleRate:round(config.rate),
   masterPercent:round(config.master),guidePercent:round(config.guide),
   calibrationDelayMs:round(config.calibration?.delayMs),
   calibrationSuppressionDb:round(config.calibration?.validationDb),
   quiet:{frames:room.length,voicedPercent:roomVoiced,levelDbfs:level(room)},
   guide:tests,
   hum:{frames:hum.length,voicedPercent:humVoiced,levelDbfs:level(hum)},
   detectedOnsetLagMs:result==='bleed'&&taps.length>=2?round(quantile(taps,.5)):null,
   deliveryP95Ms:round(quantile(frames.map(f=>f.ageMs),.95)),
   drawP95Ms:round(quantile(frames.map(f=>f.drawMs),.95)),
   drawSamples:frames.filter(f=>finite(f.drawMs)).length,
   skippedWindows:round(config.skipped),
   notice:'Diagnostic estimate only. Draw age covers processing through animation callback on the browser audio clock. No hardware latency correction or singer identification.'
 };
 return output;
}
const advice={
 insufficient:'Too few audio windows. Close other apps and repeat the check.',
 noisy:'The room already had a pitched signal. Move somewhere quieter and repeat.',
 bleed:'Guide pickup likely. Use headphones or lower the guide level and retest.',
 possible:'One test tone matched the mic. Try headphones or reduce the guide and repeat.',
 weak:'Hum was weak or missing. Check input selection, move closer or try Quiet voice, then repeat.',
 low:'Little pitch pickup measured and hum detected. Retest after changing the volume or audio route.'
};
const text=(n,suffix)=>n==null?'—':n+suffix;
export function describe(d){
  return [
    advice[d.result],
    'Matching tones '+d.guide.filter(x=>x.heard).length+'/3 · room '+text(d.quiet.levelDbfs,' dBFS')+' · voiced hum '+text(d.hum.voicedPercent,'%'),
    'Audio window to draw p95 '+text(d.drawP95Ms,' ms')+' (browser clock only).',
    d.detectedOnsetLagMs===null?'':'Approximate pickup lag '+d.detectedOnsetLagMs+' ms.',
    d.calibrationDelayMs===null?'':'Calibrated path '+d.calibrationDelayMs+' ms · validation '+d.calibrationSuppressionDb+' dB.',
  ].filter(Boolean).join(' ');
}

// Keep UI and JSON exports separate from the trusted signal path. No automatic
// settings changes and no persistent storage, even for a successful check.
export function devicePanel(button,panel,dialog,{start,cancel,save}){
 const intro='Stay silent for three guide tones, then hum when prompted. The seven-second test uses the guide level even in memory mode. No audio saved.';
 const summary=document.createElement('p'),exportButton=document.createElement('button');
 let active=false,report=null;
 summary.setAttribute('role','status');summary.textContent=intro;
 exportButton.type=button.type='button';exportButton.textContent='Save check results (JSON)';exportButton.hidden=true;
 exportButton.onclick=()=>{if(report)save('svara-audio-check.json',JSON.stringify(report,null,2),'application/json')};
 panel.replaceChildren(summary,exportButton);
 function message(value){if(summary.textContent!==value)summary.textContent=value}
 function lock(busy){
   button.disabled=busy&&!active;
   button.textContent=active?'Cancel check':'Check audio';
 }
 function finish(value,results=null){
   if(!active)return;
   active=false;report=results;
   message(value);exportButton.hidden=!report;
   lock(false);
 }
 button.onclick=()=>{
   if(active){cancel();return}
   report=null;exportButton.hidden=true;active=true;
   lock(true);message('Requesting microphone…');
   start();
 };
 dialog.addEventListener('close',()=>{if(active)cancel()});
 return {get active(){return active},lock,finish,message};
}
