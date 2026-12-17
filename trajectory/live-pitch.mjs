import A from './advanced.mjs';
// Relative-level DSP normalization ONLY in analysis; never changes audible
// microphone level, records samples, or sends them to the output.
export function inputRms(samples){
 let mean=0,sum=0;for(const x of samples){mean+=x;sum+=x*x}
 return samples.length?Math.sqrt(Math.max(0,sum/samples.length-(mean/samples.length)**2)):0;
}
export function livePitch(samples,rate,mode='accurate',normalize=true){
 const rms=inputRms(samples);
 if(!Number.isFinite(rms)||rms<.0015)return {hz:0,confidence:0,rms:rms||0,agreement:null};
 // Cap gain to 12x. Absolute floor prevents inferring pitch from digital silence.
 const boost=normalize&&rms<.018?Math.min(12,.018/rms):1;
 const z=A.ensemble(boost===1?samples:Float32Array.from(samples,x=>x*boost),rate,mode);
 return {...z,rms};
}

// The previous Accurate ensemble is intentionally unchanged for practice.
// Quiet-voice boost remains opt-in because it can amplify speaker leakage.
// The benchmark function above is preserved for comparing policies.
export function practicePitch(samples,rate,mode='accurate'){
 if(mode==='quiet')return livePitch(samples,rate,'accurate',true);
 return A.ensemble(samples,rate,mode==='fast'?'fast':'accurate');
}
