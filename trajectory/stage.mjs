import { vocalPiece, vocalChart } from './vocal-game.mjs';
import { forStudy } from './recordings.mjs';
import { ragas } from './ragas.mjs';
import { initCatalog } from './catalog-ui.mjs';
import { pieces as songs, arrange, streaks } from './recital.mjs';
import { clock, roll } from './roll.mjs';
import { paint } from './landscape.mjs';
const $ = (id) => document.getElementById(id);
const make = (tag, label = '') => {
  const el = document.createElement(tag);
  el.textContent = label;
  return el;
};
const pad = (n) => String(n).padStart(2, '0');
const key = 'svara.recital.v1.';
const letter = (v) => (v >= 97 ? 'S' : v >= 90 ? 'A' : v >= 80 ? 'B' : v >= 70 ? 'C' : v >= 60 ? 'D' : 'F');
function read(k) {
  try {
    return localStorage.getItem(key + k);
  } catch {
    return null;
  }
}
function store(k, v) {
  try {
    localStorage.setItem(key + k, v);
    return true;
  } catch {
    return false;
  }
}
function grade(piece, mode) {
  const val = Number(read(piece.id + mode));
  return val > 0 && val <= 100 ? val : 0;
}
export function initStage(api) {
  const requested = location.hash.match(/^#ragas(?:\/([a-z-]+))?$/i);
  const songRequest = location.hash.match(/^#perform\/([a-z-]+)$/);
  const session = location.hash === '#vocal-game' && window.frameElement?.vocalSession;
  const take = session ? vocalPiece(structuredClone(session)) : null;
  if (take) {
    document.body.classList.add('vocal-game');
    $('tonic').value = take.take.sa;
    $('guide').checked = true;
    $('metronome').checked = false;
    $('metronome').closest('label').hidden = true;
    $('tonic').closest('label').hidden = true;
    $('backToVocals').hidden = false;
    $('backToVocals').onclick = () => window.frameElement?.dispatchEvent(new Event('leavegame'));
  }
  const chart = (p,sa,part) => p.take ? vocalChart(p,part) : arrange(p,sa,part);
  const catalog = initCatalog();
  const choice = $('ragaChoice');
  choice.replaceChildren(...ragas.map((p,i) => new Option(p.title + ' · ' + p.thaat + ' thaat', i)));
  choice.onchange = () => select(Number(choice.value), -1);
  let pieces = take ? [take] : requested || (!location.hash && read('section')==='ragas') ? ragas : songs,
    index = 0,
    phrase = -1,
    active = false,
    busy = false;
  let memory = false,
    loop = false,
    piece,
    doc,
    lastAttack = -1,
    studio;
  const controls = [
    'tonic',
    'tolerance',
    'tracking',
    'echoMode',
    'outputVolume',
    'guide',
    'guideVolume',
    'drone',
    'metronome',
  ].map((id) => {
    const label = $(id).closest('label'),
      anchor = document.createComment(id);
    label.before(anchor);
    return { label, anchor };
  });
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (target.id === 'roll') api.draw();
      else paint(target, target.id === 'art' ? index : Number(target.dataset.index));
    }
  });
  observer.observe($('art'));
  observer.observe($('roll'));
  const records = [];
  function populate(requestedId) {
    const training = pieces === ragas;
    const saved = requestedId || read(training ? 'raag' : 'piece');
    index = Math.max(0, pieces.findIndex(p => p.id === saved));
    records.forEach(({btn})=>observer.unobserve(btn.firstChild));
    records.length = 0;
    $('setlist').replaceChildren();
    choice.hidden = !training;
    $('shelfTitle').textContent = take ? 'Vocal' : training ? 'Rāgas' : 'Setlist';
    $('browse').lastChild.textContent = take ? 'Vocal' : training ? 'Rāgas' : 'Setlist';
    $('recital').classList.toggle('training', training);
    pieces.forEach((p, i) => {
      const btn = make('button'),
        art = make('canvas'),
        text = make('span'),
        badge = make('small');
      art.setAttribute('aria-hidden', 'true');
      art.dataset.index = i;
      observer.observe(art);
      text.append(make('strong', p.title), make('small', (p.thaat ? p.thaat + ' thaat' : p.raga) + '  ·  ' + clock(chart(p).duration)));
      btn.append(art, text, badge);
      btn.onclick = () => {
        select(i, -1);
        window.scrollTo(0, 0);
      };
      records.push({ btn, badge });
      $('setlist').append(btn);
    });
    catalog(pieces);
  }
  populate(requested?.[1] ? 'raag-' + requested[1].toLowerCase() : songRequest?.[1]);
  function updateShelf() {
    let count = 0;
    records.forEach(({ btn, badge }, i) => {
      const guided = grade(pieces[i], 'guided'),
        recall = grade(pieces[i], 'memory');
      if (recall >= 80) count++;
      badge.textContent = recall ? 'M · ' + letter(recall) : guided ? letter(guided) : pad(i + 1);
      badge.title = 'Best guided ' + Math.round(guided) + '% · memory ' + Math.round(recall) + '%';
      btn.setAttribute('aria-pressed', String(i === index));
    });
    $('complete').textContent = count + ' / ' + pieces.length + ' memorized';
    const best = grade(piece, memory ? 'memory' : 'guided');
    $('record').textContent =
      (memory ? 'Memory' : 'Guided') + ' best  ·  ' + (best ? Math.round(best) + '%' : '—');
  }
  function select(i, part) {
    if (busy) return;
    index = i;
    piece = pieces[i];
    phrase = part;
    if (!take) store(piece.thaat ? 'raag' : 'piece', piece.id);
    if (!take) store('section', piece.thaat ? 'ragas' : 'songs');
    if(piece.thaat) choice.value = i;
    doc = chart(piece, api.sa(), part);
    api.set(doc);
    $('diagnostics').textContent = '';
    $('song').textContent = piece.title;
    const recording = forStudy(piece.id);
    $('vocals').href = 'recordings.html' + (recording ? '#' + recording.id : '');
    $('edition').textContent = take ? 'Recorded vocal · Estimated' : (piece.thaat ? 'Rāga  ' : 'Gītam  ') + pad(i + 1) + '   /   ' + pad(pieces.length);

    $('part').replaceChildren(
      new Option(take ? 'Full take' : piece.thaat ? 'Full study' : 'Full piece', '-1'),
      ...piece.phrases.map((p, k) => new Option(pad(k + 1) + ' · ' + p.name, k)),
    );
    $('part').value = part;
    $('timeline').replaceChildren(
      ...piece.phrases.flatMap(({ name, notes }, k) => {
        if (part !== -1 && part !== k) return [];
        const el = make('button'),
          n = take ? piece.phrases[k].end-piece.phrases[k].start : notes.split(' ').length;
        el.dataset.duration = take ? n : (n * 60) / piece.bpm;
        el.style.flexGrow = n;
        el.title = 'Practice phrase ' + (k + 1) + ' · ' + name;
        el.setAttribute('aria-label', el.title);
        el.onclick = () => select(index, k);
        return [el];
      }),
    );
    $('roll').setAttribute(
      'aria-label',
      piece.title + ' · ' + doc.annotations.length + ' svaras. Gold target and lavender voice.',
    );
    $('streak').textContent = '';
    $('rate').value = $('speed').value;
    setTempo();
    updateShelf();
    paint($('art'), i);
    lock(false);
    hint();
    api.draw();
  }
  function hint() {
    $('message').textContent = memory
      ? 'Sing without the tune or note cues. Listen still plays the melody.'
      : loop
        ? 'Listen repeats until you press Stop. Singing records one score.'
        : 'Listen first, then sing along. Use headphones for a clearer score.';
  }
  function setTempo() {
    if (take) {
      $('tags').textContent = piece.raga + ' · Original audio · Sa ' + piece.take.sa + ' Hz';
      return;
    }
    $('tags').textContent = [
      piece.thaat ? piece.thaat + ' thaat' : piece.raga,
      piece.tala,
      +(piece.bpm * Number($('rate').value)).toFixed(2) + ' BPM',
    ].join('   ·   ');
  }
  function open(section = pieces) {
    if (busy || !api.idle()) return;
    const changed = section !== pieces;
    if (changed) {
      pieces = section;
      phrase = -1;
      populate();
    }
    $('recitalTab').setAttribute('aria-pressed', String(pieces===songs));
    $('ragaTab').setAttribute('aria-pressed', String(pieces===ragas));
    if (active) {
      if (changed) select(index, phrase);
      return;
    }
    studio = api.swap();
    active = true;
    document.body.classList.add('recital');
    $('learnTab').setAttribute('aria-pressed', 'false');
    $('studioTab').setAttribute('aria-pressed', 'false');
    const tonic = Number(read('tonic')),
      rate = read('rate');
    if (!take && tonic >= 55 && tonic <= 880) $('tonic').value = tonic;
    $('speed').value = take ? '1' : ['1', '.75', '.5'].includes(rate) ? rate : '1';
    $('soundControls').append(...controls.map((o) => o.label));
    select(index, phrase);
  }
  function tools(tab) {
    // Resume the previous tool if the user stepped out mid-edit.
    if (active && tab === 'practice' && $('editorTab').getAttribute('aria-pressed') === 'true')
      tab = 'editor';
    if (busy || !api.idle()) return;
    if (active) {
      active = false;
      document.body.classList.remove('recital');
      for (const { label, anchor } of controls) anchor.after(label);
      api.restore(studio);
    }
    $('recitalTab').setAttribute('aria-pressed', 'false');
    $('ragaTab').setAttribute('aria-pressed','false');
    highlight(tab);
    api.tab(tab);
  }
  function highlight(tab) {
    $('learnTab').setAttribute('aria-pressed', String(tab === 'academy'));
    $('studioTab').setAttribute('aria-pressed', String(tab !== 'academy'));
  }
  function lock(on) {
    busy = on;
    $('ragaTab').disabled = choice.disabled = $('recitalTab').disabled = on;
    if (!active) return;
    for (const id of ['studioTab', 'learnTab', 'part', 'rate', 'follow', 'recall', 'resetRecital', 'browse'])
      $(id).disabled = on;
    for (const btn of document.querySelectorAll('#timeline button,#setlist button')) btn.disabled = on;
    $('prev').disabled = on || phrase === -1;
    $('next').disabled = on || phrase === piece.phrases.length - 1;
    $('halt').hidden = !on;
    $('hear').hidden = $('perform').hidden = on;
    $('guide').disabled = on || memory;
    $('guideVolume').disabled = memory;
    $('key').textContent = 'Sa ' + $('tonic').value + ' Hz';
    document.body.classList.toggle('playing', on);
    if (on) {
      lastAttack = -1;
      $('streak').textContent = '';
      if ($('roll').getBoundingClientRect().bottom > innerHeight || $('roll').getBoundingClientRect().top < 0)
        $('roll').scrollIntoView({ block: 'center' });
    }
  }
  function mode(choice) {
    memory = choice;
    $('follow').setAttribute('aria-pressed', String(!memory));
    $('recall').setAttribute('aria-pressed', String(memory));
    $('streak').textContent = '';
    lock(false);
    updateShelf();
    hint();
    api.draw();
  }
  function draw(time, frames, run, replay) {
    if (!active || !doc) return;
    const singing = run?.sing || replay;
    roll({
      doc,
      piece,
      frames,
      time,
      blind: memory && !replay && !run?.check && (run?.sing || !run),
      speed: replay ? 1 : Number($('speed').value),
      singing,
      check: run?.check,
    });
    if (run?.sing && !run.check && time !== null) {
      const i = doc.annotations.findLastIndex((a) => a.end <= time - 0.1);
      if (i > lastAttack) {
        lastAttack = i;
        const { judgement, combo } = streaks(doc, frames, run.tolerance).notes[i];
        $('streak').textContent = judgement + (combo ? ' ×' + combo : '');
      }
    }
  }
  function finish(run, result, frames) {
    if (!active || run.check) return;
    if (!run.finished) {
      $('message').textContent = 'Stopped early. No score saved.';
      return;
    }
    if (!run.sing) {
      if (loop && !document.hidden) api.start(false);
      else $('message').textContent = 'Ready to sing? Try the same passage from memory.';
      return;
    }
    const stats = streaks(doc, frames, run.tolerance);
    const total = result.total ?? 0,
      modeName = memory ? 'memory' : 'guided';
    let suffix = phrase < 0 ? (take ? 'Recorded passage' : 'Full performance') : 'Phrase ' + (phrase + 1);
    if (phrase < 0 && total > grade(piece, modeName)) {
      suffix += store(piece.id + modeName, total) ? ' · New personal best' : ' · Storage unavailable';
    }
    updateShelf();
    $('resultTitle').textContent = piece.title;
    const summary = $('summary'),
      hero = make('div');
    hero.append(make('strong', letter(total)), make('span', Math.round(total) + '% · ' + suffix));
    summary.replaceChildren(hero);
    for (const [name, value] of Object.entries({ ...result.metrics, 'best streak': stats.peak })) {
      const line = make('div');
      line.append(
        make('span', name),
        make(
          'b',
          value == null
            ? 'Ungraded'
            : Math.round(value) + (name === 'best streak' ? (value === 1 ? ' note' : ' notes') : '%'),
        ),
      );
      summary.append(line);
    }
    const trouble = doc.annotations.find((_, i) => stats.notes[i].judgement === 'Miss');
    $('reviewPhrase').hidden = !trouble || phrase !== -1;
    $('reviewPhrase').onclick = () => {
      $('result').close();
      mode(false);
      select(index, trouble.phrase);
    };
    $('recommend').textContent = trouble
      ? 'Try phrase ' +
        (trouble.phrase + 1) +
        ' at a slower tempo. Listen for ' +
        trouble.label +
        ' in “' +
        piece.phrases[trouble.phrase].name +
        '”.'
      : memory
        ? 'Sing again to reinforce the melody.'
        : 'Try singing the same music from memory.';
    $('advance').hidden = !!take && phrase < 0;
    $('advance').textContent =
      phrase < 0 ? (piece.thaat ? 'Next rāga' : 'Next piece') : phrase === piece.phrases.length - 1 ? (piece.thaat ? 'Full study' : 'Full piece') : 'Next phrase';
    if (take) $('recommend').textContent += ' Pitch estimates may include accompaniment.';
    $('settings').close();
    $('how').close();
    $('result').showModal();
    $('message').textContent = letter(total) + ' · ' + Math.round(total) + '% · ' + suffix;
  }
  $('recitalTab').onclick = () => open(songs);
  $('ragaTab').onclick = () => open(ragas);
  $('studioTab').onclick = () => tools('practice');
  $('learnTab').onclick = () => tools('academy');
  $('tips').onclick = () => $('how').showModal();
  $('browse').onclick = () => $('shelf').scrollIntoView({ block: 'start' });
  $('part').onchange = () => select(index, Number($('part').value));
  $('prev').onclick = () => select(index, phrase - 1);
  $('next').onclick = () => select(index, phrase + 1);
  $('rate').onchange = () => {
    $('speed').value = $('rate').value;
    if (!take) store('rate', $('rate').value);
    setTempo();
    api.draw();
  };
  $('mix').onclick = () => $('settings').showModal();
  $('settings').onclose = () => {
    if (!active) return;
    if (!take) store('tonic', $('tonic').value);
    $('key').textContent = 'Sa ' + $('tonic').value + ' Hz';
    api.draw();
  };
  $('follow').onclick = () => mode(false);
  $('recall').onclick = () => mode(true);
  $('repeat').onclick = () => {
    loop = !loop;
    $('repeat').setAttribute('aria-pressed', String(loop));
    hint();
  };
  $('hear').onclick = () => api.start(false);
  $('perform').onclick = () => api.start(true);
  $('halt').onclick = () => api.stop();
  $('again').onclick = () => {
    $('result').close();
    api.start(true);
  };
  $('trace').onclick = () => {
    $('result').close();
    $('replay').click();
  };
  $('advance').onclick = () => {
    $('result').close();
    if (phrase < 0) select((index + 1) % pieces.length, -1);
    else select(index, phrase === piece.phrases.length - 1 ? -1 : phrase + 1);
  };
  $('resetRecital').onclick = () => {
    if (!confirm('Clear guided and memory best scores for all ' + pieces.length + (piece.thaat ? ' rāgas' : ' pieces') + ' on this device?')) return;
    try {
      for (const p of pieces)
        for (const mode of ['guided', 'memory']) localStorage.removeItem(key + p.id + mode);
      updateShelf();
    } catch {
      $('message').textContent = 'Storage unavailable.';
    }
  };
  return {
    open,
    lock,
    finish,
    draw,
    highlight,
    get piece() {
      return active ? piece : null;
    },
    get silent() {
      return active && memory;
    },
    status(text, count) {
      if (!active) return;
      $('entryCount').hidden = !count;
      $('entryCount').textContent = count ? text : '';
      $('message').textContent = count ? 'Get ready…' : text || 'Sing with the beat';
    },
    level() {
      if (active) $('diagnostics').textContent = $('inputLevel').textContent;
    },
  };
}
