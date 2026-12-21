// Each annotation is one attack, regardless of its duration or its neighbours'
// pitch. Use score time, which already includes the transport's speed factor.
export function toneCue(notes, time, speed, reduced = false) {
  const index = notes.findIndex(note => note.end > time);
  if (index < 0) return null;
  const current = notes[index], next = notes[index + 1], after = notes[index + 2];
  const lead = Math.min(.16 * speed, (current.end - current.start) * .35);
  const u = reduced || !next || !lead ? 0 : Math.max(0, 1 - (current.end - time) / lead);
  return { current, next, after, shift: u * u * (3 - 2 * u) };
}

export function drawToneCue(g, cue, x, y, compact) {
  const { current, next, after, shift } = cue;
  const step = compact ? 57 : 65;
  const height = compact ? 26 : 30;
  const middle = y - height / 2 - 13;
  g.save();
  g.fillStyle = '#ffd18c';
  g.beginPath();
  g.moveTo(x - 5, y - 14);
  g.lineTo(x + 5, y - 14);
  g.lineTo(x, y - 9);
  g.fill();
  function chip(note, slot, weight, opacity) {
    if (!note || opacity <= 0) return;
    g.globalAlpha = opacity;
    const cx = x + step * (slot - shift);
    const w = step - 6, h = height - 3 * (1 - weight);
    g.beginPath();
    g.roundRect(cx - w / 2, middle - h / 2, w, h, 8);
    g.fillStyle = weight >= .5 ? '#ffd18c' : '#2c2232';
    g.fill();
    g.strokeStyle = weight >= .5 ? '#ffe0b4' : '#a59281';
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = weight >= .5 ? '#261627' : '#fff1d9';
    g.font = 'bold ' + ((compact ? 14 : 16) + 3 * weight) + 'px system-ui';
    g.fillText(note.label, cx, middle, w - 4);
  }
  chip(current, 0, 1 - shift, 1 - shift);
  chip(next, 1, shift, .9 + .1 * shift);
  chip(after, 2, 0, .9 * shift);
  g.restore();
}
