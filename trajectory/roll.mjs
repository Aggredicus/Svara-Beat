import { noteName } from './recording-trace.mjs';
import { drawToneCue, toneCue } from './tone-cue.mjs';
import E from './engine.mjs';
import { syllable } from './recital.mjs';
const $ = (id) => document.getElementById(id);
const write = (el, str) => {
  if (el.textContent !== str) el.textContent = str;
};
export function clock(s) {
  return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
}

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let cueKey = '',
  activeSlot = -1;
function cues(doc, piece, i, slot, blind) {
  const key = [piece.id, i, blind].join(':');
  const line = $('words');
  if (key !== cueKey) {
    cueKey = key;
    activeSlot = -1;
    const tokens = piece.take ? Array(piece.phrases[i].count).fill('') : piece.phrases[i].notes.split(' ');
    const notes = doc.annotations.filter((a) => a.phrase === i);
    let j = 0;
    line.replaceChildren(
      ...tokens.map((token, k) => {
        const span = document.createElement('span');
        if (k === piece.beats) span.className = 'divide';
        span.textContent = blind ? '•' : token === '.' ? '—' : notes[j++].label;
        return span;
      }),
    );
  }
  if (activeSlot !== slot) {
    line.children[activeSlot]?.classList.remove('now');
    line.children[slot]?.classList.add('now');
    activeSlot = slot;
  }
}
export function roll({ doc, piece, frames, time, blind, speed, playing, singing, check }) {
  const cv = $('roll'),
    g = cv.getContext('2d'),
    { width: w, height: h } = cv.getBoundingClientRect();
  if (!w || !h) return;
  const d = Math.min(devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) {
    cv.width = Math.round(w * d);
    cv.height = Math.round(h * d);
  }
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, w, h);
  const t = Math.min(time ?? 0, doc.duration - 0.00001);
  const beat = 60 / piece.bpm,
    notes = doc.annotations;
  const cue = toneCue(notes, t, speed, reduced.matches) || {current:notes.at(-1)};
  const pitch = E.at(doc.paths[0],t);
  const waiting = !!piece.take && (pitch === null || t < cue.current.start || t >= cue.current.end);
  const label = p => piece.take ? noteName(p) : syllable(p,piece.spelling);
  const current = cue.current,
    phrase = current.phrase;
  const first = notes.find((a) => a.phrase === phrase);
  const slot = piece.take ? (waiting ? -1 : notes.indexOf(current)-notes.indexOf(first)) : Math.floor((t - first.start) / beat + 1e-8);
  cues(doc, piece, phrase, slot, blind);
  const inset = w < 520 ? 39 : 54,
    width = w - inset,
    pad = 16, compact = w < 520 || h < 175,
    top = compact ? 44 : 49;
  const dx = width / (w < 520 ? piece.beats + 1.3 : piece.beats * 2 + 1.3);
  const x0 = inset + Math.min(width * .4, Math.max(34, Math.min(dx * 2.55, (t / beat + .48) * dx)));
  const X = (q) => x0 + ((q - t) / beat) * dx;
  const pitches = [...new Set(notes.map((a) => a.p))].sort((a, b) => a - b);
  let low = pitches[0],
    high = pitches.at(-1);
  if (high - low < 400) {
    low -= 200;
    high += 200;
  }
  const Y = (p) => h - pad - ((p - low) / (high - low)) * (h - pad - top);
  const dot = (x, y, r, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, 2 * Math.PI);
    g.fill();
  };
  function stroke(color, weight) {
    g.lineWidth = weight;
    g.strokeStyle = color;
    g.stroke();
  }
  const gold = '#ffd18c',
    voice = '#c1a5ff';
  g.font = '500 ' + (w < 520 ? 11 : 12) + 'px system-ui';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let prev = -Infinity;
  for (const p of pitches.slice().reverse()) {
    const y = Y(p);
    g.beginPath();
    g.moveTo(inset, y);
    g.lineTo(w, y);
    stroke(p % 1200 ? '#ffffff10' : '#ffd19b30', 1);
    if (y - prev < 12) continue;
    g.fillStyle = p === current.p && !blind ? gold : '#aea3b7';
    g.fillText(label(p), inset * 0.45, y);
    prev = y;
  }
  g.save();
  g.beginPath();
  g.rect(inset, 0, width, h);
  g.clip();
  const start = Math.max(0, t - ((x0 - inset) / dx) * beat),
    end = Math.min(doc.duration, t + ((w - x0) / dx) * beat);
  if (!piece.take) for (let k = Math.ceil(start / beat); k <= end / beat; k++) {
    const x = X(k * beat),
      down = k % piece.beats === 0;
    g.setLineDash(down ? [] : [2, 5]);
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    stroke(down ? '#c8aad137' : '#ffffff19', 1);
    if (down) dot(x, h - 5, 2, gold);
  }
  g.setLineDash([]);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (!blind) {
    const path = doc.paths[0];
    g.beginPath();
    if(piece.take) {
      let connected=false;
      for(const q of path){
        if(q.t<start-.025) continue;
        if(q.t>end+.025) break;
        if(q.p===null){ connected=false; continue }
        if(connected) g.lineTo(X(q.t),Y(q.p));
        else g.moveTo(X(q.t),Y(q.p));
        connected=true;
      }
      stroke('#fda95920',10);
      stroke(gold,3.2);
    } else {
    g.moveTo(X(start), Y(E.at(path, start)));
    for (const q of path) if (q.t > start && q.t < end) g.lineTo(X(q.t), Y(q.p));
    g.lineTo(X(end), Y(E.at(path, end)));
    stroke('#fda95920', 10);
    stroke(gold, 3.2);
    g.lineTo(X(end), h);
    g.lineTo(X(start), h);
    g.closePath();
    const fill = g.createLinearGradient(0, 0, 0, h);
    fill.addColorStop(0, '#fcb26228');
    fill.addColorStop(1, '#ffb93800');
    g.fillStyle = fill;
    g.fill();
    }
    for (const a of notes)
      if (a.start >= start && a.start <= end) {
        dot(X(a.start), Y(a.p), 4.2, gold);
        dot(X(a.start), Y(a.p), 2, '#302030');
      }
  }
  if (!check) {
    g.beginPath();
    g.moveTo(x0, 0);
    g.lineTo(x0, h);
    stroke(blind ? voice : '#ffd18c9c', 1.5);
    if (!blind && pitch!==null) {
      const y = Y(pitch);
      dot(x0, y, 14, '#ffcf802c');
      dot(x0, y, 8, gold);
      dot(x0, y, 5, '#fff6de');
    }
  }
  const last = frames.at(-1);
  if (singing && !check) {
    let pen = false;
    g.beginPath();
    for (let k = frames.length - 1; k >= 0; k--) {
      const q = frames[k];
      if (q.t > t + 0.025) continue;
      if (q.t < start) break;
      if (q.p === null) {
        pen = false;
        continue;
      }
      if (pen) g.lineTo(X(q.t), Y(q.p));
      else g.moveTo(X(q.t), Y(q.p));
      pen = true;
    }
    stroke(voice, 3);
    const recent = frames.findLast((q) => q.t <= t + 0.025);
    if (recent && recent.p !== null && t - recent.t < 0.2) {
      const y = Math.max(7, Math.min(h - 7, Y(recent.p)));
      dot(x0, y, 11, '#be8bff44');
      dot(x0, y, 6, voice);
      dot(x0, y, 2, '#fff');
    }
  }
  g.restore();
  if (!blind && !check && waiting) {
    const next = notes.find(n=>n.start>t);
    const text = next ? 'Next ' + next.label : 'Rest';
    g.fillStyle=gold;
    g.font='bold 14px system-ui';
    g.fillText(text,x0+25,18);
    write($('toneText'),text);
  } else if (!blind && !check) {
    drawToneCue(g, cue, x0, Y(pitch), compact);
    const upcoming = cue.next ? ' · Next ' + cue.next.label : '';
    write($('toneText'), 'Sing ' + current.label + upcoming);
  } else write($('toneText'), '');
  write($('elapsed'), clock(t / speed));
  write($('length'), clock(doc.duration / speed));
  if (!check && !singing)
    write(
      $('feedback'),
      'Phrase ' + (phrase + 1) + ' / ' + piece.phrases.length + ' · ' + piece.phrases[phrase].name,
    );
  if (singing && !check && last && !blind && time !== null) {
    const q = frames.findLast((f) => f.t <= t + 0.025);
    if (q?.p != null) {
      const expected = E.at(doc.paths[0],q.t);
      const delta = Math.round(q.p - expected);
      write($('feedback'), expected===null ? label(q.p) : label(q.p) + ' · ' + (delta > 0 ? '+' : '') + delta + '¢');
    } else write($('feedback'), 'Listening…');
  } else if (blind) write($('feedback'), 'Phrase ' + (phrase + 1) + ' · Recall');
  const index = phrase - doc.annotations[0].phrase;
  const origin = piece.take ? piece.phrases[phrase].start-doc.audioStart : first.start;
  for (let k = 0; k < $('timeline').children.length; k++) {
    const segment = $('timeline').children[k];
    const value =
      (k < index
        ? 100
        : k > index
          ? 0
          : Math.max(0,Math.min(100, (100 * (t - origin)) / +segment.dataset.duration))
      ).toFixed(1) + '%';
    if (segment.style.getPropertyValue('--played') !== value) segment.style.setProperty('--played', value);
  }
}
