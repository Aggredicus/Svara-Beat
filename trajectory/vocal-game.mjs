// A private performance uses the singer's clock. Keep the continuous target,
// the attacks for cues and the player audio in the same time coordinates.
import E from './engine.mjs';
import A from './advanced.mjs';
import {noteName} from './recording-trace.mjs';

export function vocalPiece({doc, samples, sampleRate, id, title, raga, offset}) {
  E.validate(doc);
  if (!(samples instanceof Float32Array) || sampleRate !== 16000 ||
      Math.abs(samples.length/sampleRate-doc.duration) > .001 || !samples.every(Number.isFinite))
    throw Error('Recording and pitch times do not match.');
  const path = doc.raw.map(({t,p,confidence}) => ({t, p:confidence>=.65 ? p : null}));
  const notes = A.events(path,doc.duration)
    .filter(q=>q.end-q.start>=.095)
    .map(q=>({start:q.start,end:q.end,p:q.pitch,label:noteName(q.pitch),kind:'svara'}));
  if (!notes.length) throw Error('No steady notes. Try a clearer sung passage.');
  const phrases = [];
  for (const [k,n] of notes.entries()) {
    const prev = notes[k-1], part = phrases.at(-1);
    if (!part || part.count>=10 || n.start-part.start>=8 || n.start-prev.end>.65) {
      const start = Math.max(prev?.end || 0, n.start-.1, 0);
      if (part) part.end = Math.min(start, prev.end+.15);
      phrases.push({start, count:0, name:'Line '+(phrases.length+1)+' · '+(offset+start).toFixed(1)+' s'});
    }
    n.phrase = phrases.length-1;
    phrases.at(-1).count++;
  }
  phrases.at(-1).end = Math.min(doc.duration,notes.at(-1).end+.15);
  // Separate scores across different performances and edits, without storing
  // song titles, filenames, contours or the user's audio.
  let tag = 2166136261;
  for (const q of path) tag = Math.imul(tag ^ (q.p===null ? 9999 : Math.round(q.p)),16777619);
  return {id:'take-'+id+'-'+doc.tonicHz+'-'+(tag>>>0), title, raga, phrases,
    bpm:120, beats:6, tala:'Recorded timing', type:'Vocal', composer:'Private performance',
    take:{samples,sampleRate,path,notes,sa:doc.tonicHz,offset}};
}

export function vocalChart(piece, index=-1) {
  const {take,phrases} = piece;
  const {start,end} = index<0 ? {start:phrases[0].start,end:phrases.at(-1).end} : phrases[index];
  const duration = end-start;
  const annotations = take.notes.filter(n=>index<0 || n.phrase===index)
    .map(n=>({...n,start:Math.max(0,n.start-start),end:Math.min(duration,n.end-start)}));
  const path = [{t:0,p:E.at(take.path,start)},
    ...take.path.filter(q=>q.t>start && q.t<end).map(q=>({t:q.t-start,p:q.p})),
    {t:duration,p:E.at(take.path,end)}];
  return E.validate({format:'STF',version:'0.1',title:piece.title,tonicHz:take.sa,duration,
    annotations, paths:[path], audioStart:start, provenance:{kind:'automatic-local',rights:'private/unreviewed'}});
}

// Waveform-similarity overlap-add. Match a 20 ms overlap near the nominal
// source time, keeping pitch and a fixed output length for the game clock.
export function stretch(samples, speed) {
  if (speed===1) return samples;
  if (![.5,.75].includes(speed)) throw Error('Unsupported vocal speed');
  const hop=320, out=new Float32Array(Math.round(samples.length/speed));
  out.set(samples.subarray(0,2*hop));
  for(let i=hop;i<out.length;i+=hop){
    const center=Math.round(i*speed);
    let best=Math.min(center,samples.length-hop), bestScore=-Infinity;
    function match(start,end,step) {
      for(let k=Math.max(0,start); k<=Math.min(end,samples.length-2*hop); k+=step){
        let dot=0, power=1e-9;
        for(let j=0;j<hop;j+=4){
          const x=samples[k+j];
          dot+=(out[i+j]||0)*x;
          power+=x*x;
        }
        const score=dot/Math.sqrt(power);
        if(score>bestScore){bestScore=score;best=k}
      }
    }
    match(center-160,center+160,4);
    match(best-3,best+3,1);
    for(let j=0;j<2*hop && i+j<out.length;j++){
      const u=Math.min(1,j/hop);
      out[i+j]=out[i+j]*(1-u)+(samples[best+j]||0)*u;
    }
  }
  return out;
}

export function gameAudio(piece, doc, speed) {
  const {samples,sampleRate} = piece.take;
  const start=Math.round(doc.audioStart*sampleRate);
  return stretch(samples.subarray(start,start+Math.round(doc.duration*sampleRate)),speed);
}
