import {referenceMic} from './reference-mic.mjs';
import {launchGame, closeGame} from './vocal-launch.mjs';
import {catalog, filterCatalog, keys} from './recordings.mjs';
import {practice} from './recording-practice.mjs';

const $ = id => document.getElementById(id);
const status = message => $('status').textContent = message;
let item, audio, objectURL, dispose, localFile;
const take = () => item.takes?.[$('key').selectedIndex];
const tonic = () => take()?.hz ?? ({'A♭':207.65,'B♭':233.08,B:246.94})[item.key] ?? 220;

const cancelReference = referenceMic({before:clear,onFile:openAudio,status});

function clear() {
  cancelReference();
  closeGame();
  localFile = null;
  dispose?.();
  dispose = null;
  if (audio) {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    audio = null;
  }
  $('media').replaceChildren();
  if (objectURL) URL.revokeObjectURL(objectURL);
  objectURL = null;
  $('tools').hidden = true;
  $('localName').textContent = '';
  $('hint').hidden = false;
  $('file').value = '';
  $('sa').value = tonic();
  $('playGame').textContent = item.embed ? 'Play with audio file' : 'Play in game';
  $('gameInfo').textContent = item.embed ?
    'Play an authorized file or record yourself singing this bandish. The game scores against the recording you choose.' :
    item.takes ? 'Try recorded timing from the archive, or play the complete written arrangement below.' :
    'Start with the first minute, or play the lesson and mark a sung passage with Set A and Set B.';
  $('scoreLink').href = item.takes ? 'studio.html#perform/' + item.id :
    'studio.html#ragas/' + (item.id.startsWith('raag-') ? item.id.slice(5) : item.raga.toLowerCase());
  $('scoreLink').textContent = item.takes ? 'Play full score · synthesized guide' : 'Practice ' + item.raga + ' · rāga warm-up';
  $('scoreLink').hidden = false;
  status('');
}

function select(entry, scroll = false) {
  item = entry;
  $('key').value = 'A';
  clear();
  $('title').textContent = item.title;
  $('genre').textContent = [item.group, item.raga, item.length, item.key && 'Key ' + item.key].filter(Boolean).join(' · ');
  $('artist').textContent = item.credit;
  $('pitch').hidden = !item.takes;
  $('license').hidden = !item.license;
  if (item.license) $('license').href = item.license;
  $('source').href = item.page;
  $('source').textContent = item.license ? 'Source & credits ↗' : 'Source & notation ↗';
  $('load').textContent = item.embed ? 'Load YouTube player' : 'Play recording';
  $('hint').textContent = item.embed ?
    'Loads YouTube on request. Use the video controls to listen. For pitch practice, open your own authorized audio below.' :
    item.takes ? 'Streams from Shivkumar.org on request. Pick a key, then loop a line and sing along.' :
    'Streams an NCERT lesson from Wikimedia on request. Find a sung passage before tracing the melody.';
  history.replaceState(null, '', '#' + item.id);
  for (const b of $('list').children) {
    if (b.dataset.id === item.id) b.setAttribute('aria-current','true');
    else b.removeAttribute('aria-current');
  }
  if (scroll) {
    $('player').focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
}

function render() {
  const entries = filterCatalog($('find').value, $('group').value);
  $('count').textContent = entries.length + ' of ' + catalog.length;
  $('list').replaceChildren(...entries.map(entry => {
    const button = document.createElement('button');
    const n = document.createElement('b'), title = document.createElement('span'), meta = document.createElement('small');
    button.dataset.id = entry.id;
    if (entry === item) button.setAttribute('aria-current','true');
    n.textContent = String(catalog.indexOf(entry) + 1).padStart(2, '0');
    title.textContent = entry.title;
    meta.textContent = entry.raga + ' · ' + (entry.length ? 'NCERT · ' + entry.length :
      entry.embed ? 'Bandish · ' + entry.key : 'Gītam · 6 keys');
    title.append(meta);
    button.append(n,title);
    button.onclick = () => select(entry,true);
    return button;
  }));
  if (!entries.length) $('list').textContent = 'No matches. Try another rāga or clear the filter.';
}

function openAudio(file) {
  if (file && (!file.size || file.size > 40 * 1024 * 1024)) {
    status('Choose a nonempty file up to 40 MB.');
    return;
  }
  clear();
  const player = audio = document.createElement('audio');
  player.controls = true;
  player.preservesPitch = true;
  $('media').append(player);
  status('Opening audio…');
  player.onerror = () => {
    if (player !== audio) return;
    clear();
    status(file ? 'Could not play that file. Try WAV or MP3.' :
      'Audio unavailable in this browser. Open the original source above or use an authorized file.');
  };
  player.onloadedmetadata = () => {
    if (player !== audio || dispose) return;
    $('localName').textContent = file ? 'On device · ' + file.name : 'Streaming · ' + (take()?.key || item.credit);
    $('hint').hidden = true;
    status('');
    $('tools').hidden = false;
    if (file) $('playGame').focus({preventScroll:true});
    localFile = file;
    $('playGame').textContent = 'Play in game';
    $('gameInfo').textContent = 'Play the recording or mark A–B to play just that passage. Selections over 5 minutes start with the first minute.';
    $('scoreLink').hidden = !!file;
    dispose = practice(player, file, item.url, status);
  };
  player.src = file ? (objectURL = URL.createObjectURL(file)) : take()?.url || item.url;
  if (!file) player.play().catch(() => {
    if (player === audio) status('Press play on the audio controls, or open the original source.');
  });
}
$('playGame').onclick = () => {
  if (item.embed && !localFile) {
    $('file').click();
    return;
  }
  try {
    if (audio && !dispose) return status('Wait for the recording to load.');
    const range = dispose ? dispose.gameRange() : {start:0,end:item.takes ? 300 : 60,tonic:tonic()};
    status('');
    launchGame({item,file:localFile,url:take()?.url || item.url,status,...range});
  } catch (error) {status(error.message)}
};
$('load').onclick = () => {
  if (!item.embed) return openAudio();
  clear();
  const video = document.createElement('iframe');
  video.title = item.title + ' · ' + item.credit;
  video.allowFullscreen = true;
  video.allow = 'microphone \'none\'; camera \'none\'; encrypted-media; picture-in-picture';
  video.src = item.embed;
  $('media').append(video);
  status('If the video is unavailable, try Source & notation.');
};
$('file').onchange = () => {
  const file = $('file').files[0];
  if (file) openAudio(file);
};
$('key').replaceChildren(...keys.map(([key]) => new Option(key,key)));
$('key').onchange = clear;
$('find').oninput = $('group').onchange = render;
window.addEventListener('pagehide',clear);
function fromHash() {
  select(catalog.find(c => c.id === location.hash.slice(1)) || catalog[0]);
}
window.addEventListener('hashchange', () => {
  if (location.hash !== '#collection') fromHash();
});
document.querySelector('a[href="#collection"]').onclick = e => {
  e.preventDefault();
  $('collection').scrollIntoView();
  $('find').focus({preventScroll:true});
};
fromHash();
render();
