import E from './engine.mjs';
import {toneCue, drawToneCue} from './tone-cue.mjs';

export function noteName(cents) {
  return E.svara(cents).replace(/^(re|ga|dha|ni)/, s => s[0].toUpperCase() + s.slice(1) + '♭');
}

// Retain continuous pitch in the curve. Use sustained regions for the label
// queue so a slide doesn't turn into a string of one-frame instructions.
export function buildTrace(doc, start) {
  const path = doc.raw.map(({t,p,confidence}) => ({
    t, p: confidence >= .65 ? p : null
  }));
  const notes = [];
  let run;
  for (const {t,p} of path) {
    const label = p === null ? '' : noteName(p);
    if (run?.label !== label) {
      run = {start:t, end:t, label};
      notes.push(run);
    }
    run.end = Math.min(doc.duration, t + .025);
  }
  const stable = notes.filter(n => n.label && n.end - n.start >= .095);
  if (!stable.length) throw Error('No steady notes found. Choose a clearer phrase.');
  const ps = path.filter(q => q.p !== null).map(q => q.p).sort((a,b) => a-b);
  const center = (ps[Math.floor(ps.length*.04)] + ps[Math.floor(ps.length*.96)]) / 2;
  const span = Math.max(1200, ps[Math.floor(ps.length*.96)] - ps[Math.floor(ps.length*.04)] + 400);
  return {start, end:start+doc.duration, path, notes:stable, center, span};
}

export function draw(canvas, trace, time, speed, live, now) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const scale = Math.min(2,window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w*scale) || canvas.height !== Math.round(h*scale)) {
    canvas.width = Math.round(w*scale);
    canvas.height = Math.round(h*scale);
  }
  const g = canvas.getContext('2d');
  g.setTransform(scale,0,0,scale,0,0);
  g.clearRect(0,0,w,h);
  const x = w*.32, t = time - (trace?.start || 0);
  const y = p => Math.max(48, Math.min(h-10, h*.6 - (p-(trace?.center||0))*(h-58)/(trace?.span||2400)));
  const dot = (p,color,radius) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x,y(p),radius,0,2*Math.PI);
    g.fill();
  };
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.strokeStyle = '#56475f';
  g.beginPath(); g.moveTo(x,0); g.lineTo(x,h); g.stroke();
  for (let i=-24;i<=24;i++) {
    const p = i*100;
    if (y(p)<=48 || y(p)>=h-10 || ![0,5,7].includes((i+24)%12)) continue;
    g.fillStyle = '#baa9c4';
    g.font = '12px system-ui';
    g.fillText(noteName(p),15,y(p));
    g.fillStyle = '#33293e';
    g.fillRect(30,y(p),w-30,1);
  }
  if (trace) {
    const px = w/4;
    g.strokeStyle = '#ffd18c';
    g.lineWidth = 3;
    g.beginPath();
    let active = false;
    for (const q of trace.path) {
      const cx = x+(q.t-t)*px;
      if (cx < -5) continue;
      if (cx > w+5) break;
      if (q.p===null) {active=false;continue}
      if (active) g.lineTo(cx,y(q.p));
      else g.moveTo(cx,y(q.p));
      active = true;
    }
    g.stroke();
    if (now !== null) {
      dot(now,'#ffd18c',7);
      const cue = toneCue(trace.notes,t,speed,matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (cue && t >= cue.current.start) drawToneCue(g,cue,x,y(now),w<420);
    }
  }
  if (live !== null) dot(live,'#cbb0ff',5);
}

export async function samplesFor(file,url,start,end,signal) {
  let bytes;
  if (file) bytes = await file.arrayBuffer();
  else {
    // The game only analyzes publisher audio when the host allows browser reads.
    if (!['https://upload.wikimedia.org','https://www.shivkumar.org'].includes(new URL(url).origin)) throw Error('Unsupported source.');
    const response = await fetch(url,{signal, credentials:'omit', cache:'no-store', redirect:'error'});
    if (!response.ok) throw Error('Source unavailable.');
    const reader = response.body.getReader(), chunks = [];
    let size = 0;
    while (true) {
      const {value,done} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 40*1024*1024) {
        await reader.cancel();
        throw Error('Audio exceeds the analysis limit.');
      }
      chunks.push(value);
    }
    bytes = await new Blob(chunks).arrayBuffer();
  }
  signal.throwIfAborted();
  const decoded = await new OfflineAudioContext(1,1,16000).decodeAudioData(bytes);
  signal.throwIfAborted();
  const a = Math.round(start*decoded.sampleRate), b = Math.min(decoded.length,Math.round(end*decoded.sampleRate));
  if (b-a < decoded.sampleRate*.4) throw Error('Select a longer phrase.');
  const samples = new Float32Array(b-a);
  for (let c=0;c<decoded.numberOfChannels;c++) {
    const src = decoded.getChannelData(c);
    for (let i=0;i<samples.length;i++) samples[i]+=src[a+i]/decoded.numberOfChannels;
  }
  return {samples,sampleRate:decoded.sampleRate};
}
