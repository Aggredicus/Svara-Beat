// Record a new sung example only after the external player has been removed.
// A cancelled request may still resolve after the permission prompt disappears.
export function referenceMic({before, onFile, status}) {
  const $ = id => document.getElementById(id);
  const dialog = $('referenceDialog');
  const stopTracks = stream => stream?.getTracks().forEach(track=>track.stop());
  let active;
  function cancel() {
    const previous = active;
    active = null;
    if (previous) {
      clearInterval(previous.timer);
      if (previous.recorder?.state==='recording') previous.recorder.stop();
      stopTracks(previous.stream);
    }
    if (dialog.open) dialog.close();
  }
  function finish() {
    if (active?.recorder?.state!=='recording') return;
    $('finishReference').disabled = true;
    active.recorder.stop();
    stopTracks(active.stream);
  }
  async function start() {
    before();
    const current = active = {};
    $('refStatus').textContent = 'Waiting for microphone access…';
    $('finishReference').disabled = true;
    dialog.showModal();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:true,video:false});
      if (current!==active) return stopTracks(stream);
      current.stream = stream;
      const recorder = current.recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = e => {if (e.data.size) chunks.push(e.data)};
      recorder.onerror = () => {
        if (active!==current) return;
        cancel();
        status('Could not record. Try a local audio file.');
      };
      recorder.onstop = () => {
        if (active!==current) return;
        cancel();
        const file = new File(chunks,'My sung example',{type:recorder.mimeType});
        if (file.size) onFile(file);
        else status('No sound recorded. Try again.');
      };
      recorder.start();
      const start = performance.now();
      const tick = () => {
        const seconds = (performance.now()-start)/1000;
        $('refStatus').textContent = 'Recording · '+Math.floor(seconds)+' / 60 s';
        $('finishReference').disabled = seconds<1;
        if (seconds>=60) finish();
      };
      tick();
      current.timer = setInterval(tick,250);
    } catch {
      if (current!==active) return;
      cancel();
      status('Microphone unavailable. Check permission or choose a local file.');
    }
  }
  $('recordLine').hidden = !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder;
  $('recordLine').onclick = start;
  $('discardReference').onclick = cancel;
  $('finishReference').onclick = finish;
  dialog.oncancel = e => { e.preventDefault(); cancel() };
  document.addEventListener('visibilitychange',()=>{if(document.hidden) cancel()});
  return cancel;
}
