import {samplesFor} from './recording-trace.mjs';
import {vocalPiece} from './vocal-game.mjs';

const $ = id => document.getElementById(id);
const dialog = $('gameDialog');
let task, frame;

function analyze(samples, sampleRate, tonic, signal, progress) {
  return new Promise((resolve,reject) => {
    const worker = new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'});
    function finish(fn,value) {
      signal.removeEventListener('abort',abort);
      worker.terminate();
      fn(value);
    }
    function abort(){ finish(reject,signal.reason) }
    signal.addEventListener('abort',abort,{once:true});
    worker.onerror = () => finish(reject,Error('Analysis unavailable. Try a shorter passage.'));
    worker.onmessage = ({data}) => {
      if (data.type==='progress') progress(data.value);
      else if (data.type==='done') finish(resolve,data.doc);
      else finish(reject,Error('Could not find a melody. Try a clearer sung passage.'));
    };
    // The parent keeps the original PCM until the game has its own copy.
    worker.postMessage({samples,sampleRate,tonic,mode:'fast'});
  });
}

export function closeGame() {
  task?.abort();
  task = null;
  if (frame) {
    frame.dispatchEvent(new Event('stopgame'));
    frame.vocalSession = null;
    frame.remove();
    frame = null;
  }
  if (dialog.open) dialog.close();
  document.body.classList.remove('inGame');
}
$('cancelGame').onclick = closeGame;
dialog.oncancel = e => {e.preventDefault();closeGame()};

export async function launchGame({item,file,url,tonic,start,end,status}) {
  closeGame();
  const controller = task = new AbortController();
  const {signal} = controller;
  const progress = text => $('preparing').textContent = text;
  const timer = setTimeout(()=>controller.abort(),90000);
  progress('Opening recording…');
  $('loadingGame').hidden = false;
  document.body.classList.add('inGame');
  dialog.showModal();
  try {
    const {samples,sampleRate} = await samplesFor(file,url,start,end,signal);
    signal.throwIfAborted();
    const doc = await analyze(samples,sampleRate,tonic,signal,
      f=>progress('Finding notes · '+Math.round(f*100)+'%'));
    signal.throwIfAborted();
    const session = {doc,samples,sampleRate,id:item.id,title:item.title,raga:item.raga,offset:start};
    vocalPiece(session); // Reject a silent or invalid target before entering the game.
    progress('Setting up the stage…');
    await new Promise((resolve,reject)=>{
      const view = frame = document.createElement('iframe');
      view.title = 'Perform · ' + item.title;
      view.vocalSession = session;
      view.src = 'studio.html#vocal-game';
      const abort = ()=>reject(signal.reason);
      signal.addEventListener('abort',abort,{once:true});
      view.addEventListener('gameready',()=>{
        signal.removeEventListener('abort',abort);
        view.vocalSession = null;
        $('loadingGame').hidden = true;
        view.focus();
        resolve();
      },{once:true});
      view.addEventListener('leavegame',closeGame,{once:true});
      dialog.append(view);
    });
  } catch (e) {
    if (task !== controller) return;
    closeGame();
    if (e instanceof TypeError && item.takes && !file) {
      status('The archive allows playback here but did not supply readable audio. Use the full score below or choose an authorized local copy for recorded timing.');
      $('scoreLink').focus();
    } else status(e.name==='AbortError' ? 'Loading took too long. Try a shorter local recording.' :
      e instanceof TypeError || e.name==='EncodingError' ? 'Cannot read this recording. Try a local WAV or MP3.' : e.message);
  } finally {
    clearTimeout(timer);
  }
}
