import E from './engine.mjs';
import {buildTrace, draw, noteName, samplesFor} from './recording-trace.mjs';

const $ = id => document.getElementById(id);
function stamp(t) {
  const tenths = Math.round(t*10);
  return Math.floor(tenths/600) + ':' + (tenths%600/10).toFixed(1).padStart(4,'0');
}
const stopStream = s => s?.getTracks().forEach(track => track.stop());

export function practice(audio, file, url, status) {
  let a = 0, b = audio.duration, loop = false, trace, job, worker, session;
  let raf, ended = false, hits = 0, total = 0, last = -1;
  const allowed = !!(file || url);
  const valid = () => $('sa').value !== '' && $('sa').checkValidity();
  $('speed').value = '1';
  $('analyze').hidden = !allowed;
  $('help').textContent = allowed ?
    'Set A and B around 1–60 seconds. Trace phrase ' + (file ? 'analyzes the selected passage locally.' :
      'loads the NCERT audio from Wikimedia for on-device analysis.') :
    'Sing along shows your live pitch. Set A and B, then try Play in game. If the archive blocks analysis, open an authorized local copy.';
  function limits() {
    $('loop').setAttribute('aria-pressed',String(loop));
    $('range').textContent = 'A ' + stamp(a) + '  ·  B ' + (Number.isFinite(b) ? stamp(b) : 'end') +
      (loop ? '  ·  Repeating' : '');
  }
  function revealChart() {
    $('visual').hidden = false;
    const bounds = $('visual').getBoundingClientRect();
    if (bounds.bottom > innerHeight || bounds.top < 0)
      $('visual').scrollIntoView({block:'center'});
  }
  function stopMic() {
    if (session) {
      stopStream(session.stream);
      session.ctx.close().catch(()=>{});
    }
    session = null;
    $('mic').textContent = 'Sing along';
    $('mic').setAttribute('aria-pressed','false');
    $('visual').hidden = !trace;
    $('live').textContent = '';
  }
  function cancel() {
    job?.abort();
    worker?.terminate();
    job = worker = null;
    $('analyze').disabled = false;
  }
  function resetTrace() {
    cancel();
    trace = null;
    stopMic();
    $('replay').hidden = true;
    $('score').textContent = $('target').textContent = '';
  }
  function redraw() {
    if (!trace && !session) return;
    const t = audio.currentTime;
    const now = trace ? E.at(trace.path,t-trace.start) : null;
    let live = null;
    if (session?.node) {
      const {node,buffer,ctx} = session;
      node.getFloatTimeDomainData(buffer);
      const reading = E.detect(buffer,ctx.sampleRate);
      if (reading.hz && reading.confidence >= .7) live = E.cents(reading.hz,Number($('sa').value));
      $('live').textContent = 'You · ' + (live === null ? '—' : noteName(live));
      // Allow the analyser to fill and collect a short sample before displaying a percentage.
      if (ctx.currentTime >= session.readyAt && now !== null && !audio.paused && Math.abs(t-last) >= .025) {
        last = t;
        total++;
        if (live !== null && Math.abs(live-now) <= 50) hits++;
        if (total >= 5) $('score').textContent = 'Within 50 cents · ' + Math.round(100*hits/total) + '% of sampled target frames';
      }
    }
    $('target').textContent = trace ? 'Estimate · ' + (now === null ? '—' : noteName(now)) : '';
    draw($('contour'),trace,t,audio.playbackRate,live,now);
  }
  const play = () => audio.play().catch(() => {
    if (!ended) {
      stopMic();
      status('Press play on the recording to continue.');
    }
  });
  function frame() {
    if (ended) return;
    if (!audio.paused && !audio.seeking && audio.currentTime >= b && (loop || trace)) {
      if (loop) audio.currentTime = a;
      else audio.pause();
    }
    redraw();
    if (!audio.paused || session) raf = requestAnimationFrame(frame);
  }
  function refresh() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }
  function mark(start,end) {
    if (end-start < .5) return status('B must be at least half a second after A.');
    resetTrace();
    a = start;
    b = end;
    limits();
    status('');
  }
  $('markA').onclick = () => mark(audio.currentTime, audio.currentTime>=b ? audio.duration : b);
  $('markB').onclick = () => mark(a,audio.currentTime);
  $('reset').onclick = () => {
    loop = false;
    mark(0,audio.duration);
  };
  $('loop').onclick = () => {
    loop = !loop;
    limits();
    if (loop) {
      audio.currentTime = a;
      play();
    }
  };
  $('speed').onchange = () => audio.playbackRate = Number($('speed').value);
  $('sa').oninput = () => {resetTrace();status('')};
  $('replay').onclick = () => {
    audio.currentTime = a;
    play();
  };
  $('analyze').onclick = async () => {
    if (!allowed || !valid()) return status('Choose a Sa between 55 and 880 Hz.');
    if (!Number.isFinite(audio.duration) || audio.duration>1200)
      return status('Use audio up to 20 minutes long for tracing.');
    if (b-a > 60 || b-a < .5)
      return status('Seek to a sung line and use Set A and Set B to choose up to 60 seconds.');
    audio.pause();
    resetTrace();
    const task = job = new AbortController();
    const fail = message => {
      if (task !== job) return;
      cancel();
      status(message);
    };
    $('analyze').disabled = true;
    status('Preparing audio…');
    try {
      const data = await samplesFor(file,url,a,b,task.signal);
      if (task !== job) return;
      worker = new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'});
      worker.onerror = () => fail('Pitch analysis unavailable. Try a shorter passage.');
      worker.onmessage = ({data:m}) => {
        if (task !== job) return;
        if (m.type === 'progress') return status('Tracing · ' + Math.round(m.value*100) + '%');
        if (m.type !== 'done') return fail('Could not trace this passage.');
        try { trace = buildTrace(m.doc,a) }
        catch (e) { return fail(e.message) }
        cancel();
        audio.pause();
        audio.currentTime = a;
        $('replay').hidden = false;
        revealChart();
        status('Gold follows estimated pitch. Sing along adds your voice in lavender.');
        refresh();
      };
      worker.postMessage({...data,tonic:Number($('sa').value),mode:'fast'},[data.samples.buffer]);
    } catch {
      fail('Cannot decode this source. Try an authorized local WAV or MP3.');
    }
  };
  $('mic').onclick = async () => {
    if (session) {
      stopMic();
      audio.pause();
      status('Microphone off.');
      return;
    }
    if (!valid()) return status('Choose a Sa between 55 and 880 Hz.');
    if (job) return status('Wait for tracing to finish.');
    if (!navigator.mediaDevices?.getUserMedia) return status('Microphone needs HTTPS and browser permission.');
    let current;
    try {
      current = session = {ctx:new AudioContext()};
      $('mic').textContent = 'Cancel mic';
      $('mic').setAttribute('aria-pressed','true');
      await current.ctx.resume();
      if (current !== session) return;
      const stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true},video:false});
      if (current !== session) return stopStream(stream);
      current.stream = stream;
      const node = current.node = current.ctx.createAnalyser();
      node.fftSize = 4096;
      current.buffer = new Float32Array(node.fftSize);
      current.ctx.createMediaStreamSource(stream).connect(node);
      current.readyAt = current.ctx.currentTime + node.fftSize/current.ctx.sampleRate;
      $('mic').textContent = 'Stop singing';
      revealChart();
      status('Microphone on · use headphones.');
      last = -1;
      hits = total = 0;
      $('score').textContent = '';
      if (trace || loop || audio.ended) audio.currentTime = a;
      play();
      refresh();
    } catch {
      if (session === current) {
        stopMic();
        status('Could not start the microphone. Check your browser permissions.');
      }
    }
  };
  audio.onplay = audio.onseeked = refresh;
  audio.onpause = () => {
    if (audio.ended && loop) return;
    const wasSinging = !!session;
    stopMic();
    if (wasSinging) status('Microphone off.');
    refresh();
  };
  audio.onended = () => {
    if (loop) {
      audio.currentTime = a;
      play();
    } else stopMic();
  };
  window.addEventListener('resize',refresh);
  function hide() {
    if (document.hidden) {
      audio.pause();
      stopMic();
    }
  }
  document.addEventListener('visibilitychange',hide);
  resetTrace();
  limits();
  function dispose() {
    ended = true;
    window.removeEventListener('resize',refresh);
    document.removeEventListener('visibilitychange',hide);
    audio.onplay = audio.onseeked = audio.onpause = audio.onended = null;
    cancelAnimationFrame(raf);
    resetTrace();
    for (const id of ['markA','markB','reset','mic','analyze','loop','replay']) $(id).onclick = null;
    $('speed').onchange = $('sa').oninput = null;
  }
  dispose.gameRange = () => {
    audio.pause();
    cancel();
    stopMic();
    if (!valid()) throw Error('Choose a Sa between 55 and 880 Hz.');
    const end = b-a>300 ? a+60 : b;
    return {start:a,end,tonic:Number($('sa').value)};
  };
  return dispose;
}
