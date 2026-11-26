/* Music Tuner – the floating on-page DJ panel (Shadow DOM, built with DOM APIs
 * only; no innerHTML, so it is safe under YouTube's Trusted Types policy). */
(() => {
  'use strict';
  const MT = window.MusicTuner;
  if (!MT || MT.modules.panel) return;
  MT.modules.panel = true;

  // ---- tiny DOM helpers -------------------------------------------------------------
  function el(tag, props, ...children) {
    const n = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null) continue;
        if (k === 'class') n.className = v;
        else if (k === 'text') n.textContent = v;
        else if (k === 'on') for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
        else if (k === 'style') for (const [sk, sv] of Object.entries(v)) n.style.setProperty(sk, sv);
        else if (k in n && typeof v !== 'string') n[k] = v;
        else n.setAttribute(k, v);
      }
    }
    for (const c of children.flat()) if (c != null) n.append(c.nodeType ? c : document.createTextNode(String(c)));
    return n;
  }
  const SVGNS = 'http://www.w3.org/2000/svg';
  function svg(paths, viewBox = '0 0 24 24', fill = false) {
    const s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', viewBox);
    s.setAttribute('fill', fill ? 'currentColor' : 'none');
    s.setAttribute('stroke', fill ? 'none' : 'currentColor');
    s.setAttribute('stroke-width', '2');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    for (const d of paths) {
      const p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', d);
      s.append(p);
    }
    return s;
  }
  function logo() {
    const s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('class', 'logo');
    s.setAttribute('aria-hidden', 'true');
    const add = (tag, attrs, style) => { const n = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); n.setAttribute('style', style); s.append(n); };
    add('circle', { cx: '12', cy: '12', r: '11' }, 'fill: var(--ink)');
    add('circle', { cx: '12', cy: '12', r: '7.5', fill: 'none', 'stroke-width': '1' }, 'stroke: var(--bg); opacity: .35');
    add('circle', { cx: '12', cy: '12', r: '4.6' }, 'fill: var(--accent)');
    add('circle', { cx: '12', cy: '12', r: '1.5' }, 'fill: var(--ink)');
    return s;
  }

  const ICONS = {
    tune: ['M9 3v7a3 3 0 0 0 6 0V3', 'M12 13v8'],
    karaoke: ['M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z', 'M6 11a6 6 0 0 0 12 0', 'M12 17v4'],
    fx: ['M13 2L4 14h7l-1 8 9-12h-7z'],
    beats: ['M4 8c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z', 'M4 8v8c0 1.7 3.6 3 8 3s8-1.3 8-3V8'],
    pads: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
    loops: ['M17 2l3 3-3 3', 'M3 11V9a4 4 0 0 1 4-4h13', 'M7 22l-3-3 3-3', 'M21 13v2a4 4 0 0 1-4 4H4'],
    settings: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'],
  };

  const fmtTime = (t) => {
    if (t == null || !isFinite(t)) return '–';
    const m = Math.floor(t / 60);
    const s = (t - m * 60).toFixed(1).padStart(4, '0');
    return `${m}:${s}`;
  };
  const signed = (v, d = 0) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(d);
  const ensureEngine = () => MT.engine.ensure().catch(() => {});

  // ---- reusable controls ------------------------------------------------------------
  function slider({ label, path, min, max, step, fmt = (v) => String(v), snap = null }) {
    const def = path.split('.').reduce((o, k) => o[k], MT.defaults);
    const input = el('input', { type: 'range', min, max, step, title: 'Double-click to reset' });
    const val = el('span', { class: 'val' });
    const paint = (v) => {
      input.value = v;
      val.textContent = fmt(v);
      const pct = ((v - min) / (max - min)) * 100;
      const zero = min < 0 && max > 0 ? ((0 - min) / (max - min)) * 100 : 0;
      input.style.setProperty('--a', Math.min(zero, pct) + '%');
      input.style.setProperty('--b', Math.max(zero, pct) + '%');
    };
    input.addEventListener('input', () => {
      let v = parseFloat(input.value);
      if (snap != null && Math.abs(v - snap.at) < snap.within) v = snap.at;
      MT.set(path, v);
    });
    input.addEventListener('dblclick', () => MT.set(path, def));
    MT.on('change:' + path, paint);
    paint(MT.get(path));
    return el('div', { class: 'row' }, el('label', { text: label, title: label }), input, val);
  }

  function toggle(path, title, sub) {
    const t = el('button', { class: 'toggle', 'aria-label': title, on: { click: () => MT.set(path, !MT.get(path)) } });
    const paint = (v) => { t.classList.toggle('on', !!v); t.setAttribute('aria-pressed', String(!!v)); };
    MT.on('change:' + path, paint);
    paint(MT.get(path));
    return el('div', { class: 'switch' }, el('div', { class: 'text' }, title, sub ? el('small', { text: sub }) : null), t);
  }

  function btn(text, onClick, cls = '') {
    return el('button', { class: 'btn ' + cls, text, on: { click: onClick } });
  }

  // a group of buttons bound to one state path (radio style)
  function seg(path, options, cls = 'chips') {
    const wrap = el('div', { class: cls });
    const buttons = options.map(([value, text]) => {
      const b = btn(text, () => MT.set(path, value));
      b.dataset.v = String(value);
      wrap.append(b);
      return b;
    });
    const paint = (v) => buttons.forEach((b) => b.classList.toggle('on', b.dataset.v === String(v)));
    MT.on('change:' + path, paint);
    paint(MT.get(path));
    return wrap;
  }

  const section = (title, ...children) => el('div', { class: 'section' }, title ? el('h3', null, ...[].concat(title)) : null, ...children);

  // ---- pages -------------------------------------------------------------------------
  function tunePage() {
    const num = el('span', { class: 'num' });
    const eff = el('span', { class: 'sub' });
    const paintKey = () => {
      const t = MT.state.tune;
      num.textContent = signed(t.semitones);
      let total = t.semitones + t.cents / 100;
      if (t.turntable) total += 12 * Math.log2(t.speed);
      eff.textContent = t.turntable || t.cents ? `heard: ${signed(total, 2)} st` : '';
    };
    MT.on('change:tune', paintKey);
    paintKey();
    const stepKey = (d) => MT.set('tune.semitones', MT.clamp(MT.state.tune.semitones + d, -12, 12));

    const speedNum = el('span', { class: 'num' });
    const paintSpeed = () => { speedNum.textContent = MT.state.tune.speed.toFixed(2); };
    MT.on('change:tune.speed', paintSpeed);
    paintSpeed();

    const presets = el('div', { class: 'grid3' },
      MT.presets.PRESETS.map((p) => {
        const b = btn(p.name, () => MT.presets.apply(p.id));
        MT.on('change:runtime.preset', (id) => b.classList.toggle('on', id === p.id));
        return b;
      }));
    // any manual change clears the "active preset" highlight
    MT.on('change', (path) => {
      if (/^(tune|fx|karaoke)\./.test(path) && MT.runtime.preset && !presetApplying) MT.set('runtime.preset', null);
    });

    return [
      section(['Transpose', el('span', { text: 'semitones' })],
        el('div', { class: 'readout' }, num, el('span', { class: 'unit', text: 'st' }), eff),
        el('div', { class: 'flex' }, btn('−1', () => stepKey(-1), 'wide'), btn('Reset', () => { MT.set('tune.semitones', 0); MT.set('tune.cents', 0); }, 'wide'), btn('+1', () => stepKey(1), 'wide')),
        slider({ label: 'Key', path: 'tune.semitones', min: -12, max: 12, step: 1, fmt: (v) => signed(v) }),
        slider({ label: 'Fine tune', path: 'tune.cents', min: -50, max: 50, step: 1, fmt: (v) => signed(v) + '¢' })),
      section(['Speed', el('span', { text: 'tempo' })],
        el('div', { class: 'readout' }, speedNum, el('span', { class: 'unit', text: '×' })),
        slider({ label: 'Speed', path: 'tune.speed', min: 0.25, max: 2.5, step: 0.01, fmt: (v) => v.toFixed(2) + '×', snap: { at: 1, within: 0.025 } }),
        seg('tune.speed', [[0.5, '0.5×'], [0.75, '0.75×'], [0.9, '0.9×'], [1, '1×'], [1.1, '1.1×'], [1.25, '1.25×'], [1.5, '1.5×'], [2, '2×']]),
        toggle('tune.turntable', 'Vinyl mode', 'Pitch follows speed, like a turntable')),
      section('Presets', presets),
    ];
  }
  let presetApplying = false;
  const origApply = MT.presets.apply.bind(MT.presets);
  MT.presets.apply = (id) => { presetApplying = true; try { origApply(id); } finally { presetApplying = false; } };

  function karaokePage() {
    const big = btn('Remove vocals', () => MT.set('karaoke.on', !MT.state.karaoke.on), 'big wide');
    MT.on('change:karaoke.on', (v) => { big.classList.toggle('on', v); big.textContent = v ? 'Vocals removed ✓' : 'Remove vocals'; });
    if (MT.state.karaoke.on) { big.classList.add('on'); big.textContent = 'Vocals removed ✓'; }
    const cc = btn('Lyrics / captions', () => {
      const ok = MT.captions.set(!MT.captions.isOn());
      if (!ok) setStatus('This video has no captions button.', true);
    }, 'wide');
    return [
      section('Karaoke',
        el('div', { class: 'flex' }, big),
        slider({ label: 'Vocals', path: 'karaoke.vocal', min: 0, max: 1, step: 0.01, fmt: (v) => Math.round(v * 100) + '%' }),
        slider({ label: 'Strength', path: 'karaoke.strength', min: 0, max: 1, step: 0.01, fmt: (v) => Math.round(v * 100) + '%' }),
        toggle('karaoke.isolate', 'Isolate vocals', 'Hear only the voice (acapella)'),
        el('div', { class: 'flex' }, cc, btn('Karaoke preset', () => MT.presets.apply('karaoke'), 'wide'))),
      section('Vocal band',
        slider({ label: 'Low edge', path: 'karaoke.low', min: 60, max: 600, step: 10, fmt: (v) => v + ' Hz' }),
        slider({ label: 'High edge', path: 'karaoke.high', min: 2000, max: 16000, step: 100, fmt: (v) => (v / 1000).toFixed(1) + ' k' }),
        el('div', { class: 'hint' },
          'Removes sound mixed to the center, where lead vocals usually sit, and keeps the bass and kick. ',
          el('b', { text: 'Works best on stereo studio mixes.' }),
          ' Use the Tune tab to move the key to your range.')),
    ];
  }

  function fxPage() {
    const db = (v) => (v <= -29.5 ? 'kill' : signed(v, 0) + ' dB');
    return [
      section('Filter',
        slider({ label: 'LPF ◂ ▸ HPF', path: 'fx.filter', min: -1, max: 1, step: 0.01, fmt: (v) => (v === 0 ? 'off' : v < 0 ? 'LP ' + Math.round(-v * 100) : 'HP ' + Math.round(v * 100)), snap: { at: 0, within: 0.04 } })),
      section('EQ',
        slider({ label: 'Low', path: 'fx.low', min: -30, max: 8, step: 0.5, fmt: db }),
        slider({ label: 'Mid', path: 'fx.mid', min: -30, max: 8, step: 0.5, fmt: db }),
        slider({ label: 'High', path: 'fx.high', min: -30, max: 8, step: 0.5, fmt: db }),
        slider({ label: 'Bass boost', path: 'fx.bass', min: 0, max: 15, step: 0.5, fmt: (v) => '+' + v + ' dB' })),
      section('Echo',
        slider({ label: 'Amount', path: 'fx.echo', min: 0, max: 1, step: 0.01, fmt: (v) => Math.round(v * 100) + '%' }),
        slider({ label: 'Feedback', path: 'fx.echoFeedback', min: 0, max: 0.9, step: 0.01, fmt: (v) => Math.round(v * 100) + '%' }),
        seg('fx.echoBeats', [[0.25, '1/4'], [0.5, '1/2'], [0.75, '3/4'], [1, '1 beat'], [2, '2 beats']])),
      section('Reverb & flanger',
        slider({ label: 'Reverb', path: 'fx.reverb', min: 0, max: 1, step: 0.01, fmt: (v) => Math.round(v * 100) + '%' }),
        slider({ label: 'Room size', path: 'fx.reverbSize', min: 0.3, max: 6, step: 0.1, fmt: (v) => v.toFixed(1) + ' s' }),
        slider({ label: 'Flanger', path: 'fx.flanger', min: 0, max: 1, step: 0.01, fmt: (v) => Math.round(v * 100) + '%' })),
    ];
  }

  function beatsPage() {
    const T = MT.tempo, D = MT.drums;
    const play = btn('▶ Start drums', () => { ensureEngine(); D.toggle(); }, 'big wide');
    MT.on('drums-running', (on) => { play.classList.toggle('on', on); play.textContent = on ? '■ Stop drums' : '▶ Start drums'; });

    const bpmNum = el('span', { class: 'num' });
    const bpmSub = el('span', { class: 'sub' });
    const paintBpm = () => {
      bpmNum.textContent = T.effectiveBPM().toFixed(1);
      const src = { detected: 'detected', tap: 'tapped', manual: 'manual', previous: 'last song', default: 'default' }[MT.runtime.bpmSource] || '';
      const rate = T.rate();
      bpmSub.textContent = `${src}${Math.abs(rate - 1) > 0.001 ? ` · ${T.base().toFixed(1)} at 1×` : ''}`;
    };
    MT.on('change:drums.bpm', paintBpm);
    MT.on('change:runtime.bpmSource', paintBpm);
    MT.on('change:tune.speed', () => setTimeout(paintBpm, 50));
    paintBpm();

    const detect = btn('Detect BPM', async () => {
      try {
        await T.detect();
        setStatus('BPM locked to the song.');
      } catch (e) { setStatus(e.message || String(e), true); }
    }, 'cyan wide');
    MT.on('change:runtime.detecting', (on) => {
      detect.textContent = '';
      if (on) detect.append(el('span', { class: 'spin' }), 'Listening…');
      else detect.append('Detect BPM');
      detect.disabled = on;
    });
    const tap = btn('Tap tempo', () => { ensureEngine(); T.tap(); }, 'wide');

    const cells = {};
    const grid = el('div', { class: 'steps' });
    for (const t of D.TRACKS) {
      grid.append(el('span', { class: 'lbl', text: t.name }));
      cells[t.id] = [];
      for (let s = 0; s < 16; s++) {
        const c = el('button', { class: 'cell' + (s % 4 === 0 ? ' q' : ''), 'aria-label': `${t.name} step ${s + 1}`, on: { click: () => D.toggleCell(t.id, s) } });
        cells[t.id].push(c);
        grid.append(c);
      }
    }
    const paintGrid = () => {
      const g = D.grid();
      for (const t of D.TRACKS) {
        for (let s = 0; s < 16; s++) {
          const v = g[t.id][s];
          cells[t.id][s].classList.toggle('x', v === 'x');
          cells[t.id][s].classList.toggle('o', v === 'o');
        }
      }
    };
    MT.on('change:drums.grid', paintGrid);
    MT.on('change:drums.pattern', paintGrid);
    paintGrid();
    let lastStep = -1;
    MT.on('drum-step', (s) => {
      if (lastStep >= 0) for (const t of D.TRACKS) cells[t.id][lastStep].classList.remove('now');
      if (s >= 0) for (const t of D.TRACKS) cells[t.id][s].classList.add('now');
      lastStep = s;
    });

    const patterns = seg('drums.pattern', Object.entries(D.PATTERNS).map(([id, p]) => [id, p.name]));
    patterns.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => D.setPattern(b.dataset.v), true));

    const root = el('select', { 'aria-label': '808 key', on: { change: (e) => MT.set('drums.root', e.target.value) } },
      D.NOTES.map((n) => el('option', { value: n, text: n })));
    root.value = MT.state.drums.root;
    MT.on('change:drums.root', (v) => { root.value = v; });

    return [
      section(null, el('div', { class: 'flex' }, play)),
      section(['Tempo', el('span', { text: 'BPM' })],
        el('div', { class: 'readout' }, bpmNum, el('span', { class: 'unit', text: 'BPM' }), bpmSub),
        el('div', { class: 'flex' }, detect, tap),
        el('div', { class: 'grid4' },
          btn('−1', () => T.setBPM(T.base() - 1, 'manual')), btn('−0.1', () => T.setBPM(T.base() - 0.1, 'manual')),
          btn('+0.1', () => T.setBPM(T.base() + 0.1, 'manual')), btn('+1', () => T.setBPM(T.base() + 1, 'manual')),
          btn('÷2', () => T.scale(0.5)), btn('×2', () => T.scale(2)),
          btn('◂ 10ms', () => T.nudge(-10)), btn('10ms ▸', () => T.nudge(10))),
        el('div', { class: 'flex' }, btn('Tap on the “1”', () => { ensureEngine(); T.tapDownbeat(); }, 'wide')),
        toggle('drums.sync', 'Lock to song', 'Drums follow the video: pause, seek, loops, speed')),
      section('Pattern', patterns, grid,
        el('div', { class: 'flex' }, btn('Clear', () => D.clear()), el('span', { class: 'hint', text: 'Click a step: hit → soft → off' }))),
      section('Drum mix',
        slider({ label: 'Volume', path: 'drums.volume', min: 0, max: 1.5, step: 0.01, fmt: (v) => Math.round(v * 100) + '%' }),
        slider({ label: 'Swing', path: 'drums.swing', min: 0, max: 0.6, step: 0.01, fmt: (v) => Math.round(v * 100) + '%' }),
        toggle('drums.pump', 'Sidechain pump', 'Song ducks on every kick'),
        slider({ label: 'Pump depth', path: 'drums.pumpDepth', min: 0.1, max: 0.9, step: 0.01, fmt: (v) => Math.round(v * 100) + '%' }),
        el('div', { class: 'switch' }, el('div', { class: 'text' }, '808 key', el('small', { text: 'Follows your transpose' })), root)),
    ];
  }

  function padsPage() {
    const hues = [330, 20, 45, 200, 280, 0, 160, 250];
    const pads = el('div', { class: 'pads' },
      MT.pads.PADS.map((p, i) => {
        const b = el('button', { class: 'pad', style: { '--h': String(hues[i]) }, on: { pointerdown: () => MT.pads.trigger(p.id) } },
          el('span', { class: 'n', text: p.name }), el('span', { class: 'k', text: p.key.toUpperCase() }));
        b.dataset.id = p.id;
        return b;
      }));
    MT.on('pad', (id) => {
      const b = pads.querySelector(`[data-id="${id}"]`);
      if (!b) return;
      b.classList.add('hit');
      setTimeout(() => b.classList.remove('hit'), 180);
    });
    return [
      section('Sound pads', pads,
        slider({ label: 'Pad volume', path: 'pads.volume', min: 0, max: 1.5, step: 0.01, fmt: (v) => Math.round(v * 100) + '%' }),
        toggle('pads.keys', 'Keyboard pads', 'Z X C V B N M , play the pads (YouTube shortcuts for those keys are paused)')),
      section(null, el('div', { class: 'hint' }, el('b', { text: 'Rewind' }), ' jumps back 8 beats. ', el('b', { text: 'Vinyl stop' }), ' brakes the record and pauses it; press play to continue.')),
    ];
  }

  function loopsPage() {
    const L = MT.loops;
    const status = el('div', { class: 'hint' });
    const beatBtns = [1, 2, 4, 8, 16].map((n) => {
      const b = btn(n === 1 ? '1 beat' : `${n}`, () => { ensureEngine(); L.beatLoop(n); });
      b.dataset.n = String(n);
      return b;
    });
    const aBtn = btn('A', () => L.setA(), 'wide');
    const bBtn = btn('B', () => L.setB(), 'wide');
    const cueBtns = [0, 1, 2, 3].map((i) => {
      const x = el('span', { class: 'x', text: '×', on: { click: (e) => { e.stopPropagation(); L.clearCue(i); } } });
      const b = el('button', { class: 'btn cue', on: { click: () => L.cue(i) } }, el('span', { class: 'lab', text: `Cue ${i + 1}` }), x);
      return b;
    });
    const paint = () => {
      const a = L.active;
      beatBtns.forEach((b) => b.classList.toggle('on', !!a && a.kind === 'beat' && String(a.beats) === b.dataset.n));
      aBtn.classList.toggle('on', L.a != null || (a && a.kind === 'ab'));
      bBtn.classList.toggle('on', !!a && a.kind === 'ab');
      cueBtns.forEach((b, i) => {
        const t = L.cues[i];
        b.classList.toggle('set', t != null);
        b.querySelector('.lab').textContent = t != null ? fmtTime(t) : `Cue ${i + 1}`;
      });
      if (a) status.textContent = `Looping ${a.kind === 'beat' ? a.beats + ' beat' + (a.beats === 1 ? '' : 's') : 'A–B'}: ${fmtTime(a.start)} → ${fmtTime(a.end)}`;
      else if (L.a != null) status.textContent = `A set at ${fmtTime(L.a)}. Press B to close the loop.`;
      else status.textContent = MT.runtime.anchor != null ? 'Beat loops snap to the beat grid.' : 'Tip: detect or tap the BPM first so loops snap to the beat.';
    };
    MT.on('loops-changed', paint);
    MT.on('change:runtime.anchor', paint);
    paint();
    return [
      section(['Beat loop', el('span', { text: 'beats' })],
        el('div', { class: 'chips' }, beatBtns),
        el('div', { class: 'flex' }, btn('½ length', () => L.resize(0.5), 'wide'), btn('2× length', () => L.resize(2), 'wide'), btn('Exit loop', () => L.clear(), 'wide')),
        status),
      section('A–B loop', el('div', { class: 'flex' }, aBtn, bBtn, btn('Clear', () => L.clear(), 'wide'))),
      section(['Cue points', el('span', { text: 'click to set, then jump' })], el('div', { class: 'grid4' }, cueBtns)),
    ];
  }

  function settingsPage() {
    const cards = MT.THEMES.map((th) => {
      // leave out a swatch that matches the card itself (it would be invisible)
      const hex = (c) => { c = String(c).toLowerCase(); return /^#[0-9a-f]{3}$/.test(c) ? '#' + [...c.slice(1)].map((d) => d + d).join('') : c; };
      const colours = th.swatch.filter((c) => hex(c) !== hex(th.t.bg));
      const sw = el('span', { class: 'sw' }, colours.map((c) => el('span', { style: { background: c } })));
      const card = el('button', {
        class: 'theme', 'aria-label': 'Use the ' + th.name + ' theme',
        style: { background: th.t.bg, color: th.t.ink, 'font-family': `'${MT.fontFamily(th.fonts[0])}', system-ui, sans-serif` },
        on: { click: () => MT.set('ui.theme', th.id) },
      }, sw, el('span', { class: 'nm' }, th.name, th.id === MT.DEFAULT_THEME ? el('small', { text: 'default' }) : null));
      card.dataset.id = th.id;
      return card;
    });
    const paint = (id) => cards.forEach((c) => { c.classList.toggle('on', c.dataset.id === id); c.setAttribute('aria-pressed', String(c.dataset.id === id)); });
    MT.on('change:ui.theme', paint);
    paint(MT.state.ui.theme);
    const shuffle = btn('Surprise me', () => {
      const others = MT.THEMES.filter((t) => t.id !== MT.state.ui.theme);
      MT.set('ui.theme', others[Math.floor(Math.random() * others.length)].id);
    }, 'wide');
    return [
      section(['Look', el('span', { text: MT.THEMES.length + ' styles' })],
        el('div', { class: 'themes' }, cards),
        el('div', { class: 'flex' }, shuffle, btn('Back to default', () => MT.set('ui.theme', MT.DEFAULT_THEME), 'wide'))),
      section('Panel',
        toggle('ui.collapsed', 'Compact mode', 'Show only the header bar'),
        el('div', { class: 'hint' }, 'Alt+Shift+M shows or hides the panel. Drag the header to move it.')),
    ];
  }

  // ---- panel shell ---------------------------------------------------------------------
  let host = null, root = null, panelEl = null, statusEl = null, meterCanvas = null;
  let statusTimer = null;

  function setStatus(text, isErr = false, sticky = false) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = 'status' + (isErr ? ' err' : '');
    clearTimeout(statusTimer);
    if (!sticky) statusTimer = setTimeout(paintEngineStatus, isErr ? 6000 : 3500);
  }

  function paintEngineStatus() {
    if (!statusEl) return;
    const E = MT.engine;
    if (E.status === 'error') { statusEl.textContent = E.error; statusEl.className = 'status err'; return; }
    if (E.status === 'running') {
      if (!E.workletOK) { statusEl.textContent = 'Pitch and karaoke are unavailable here: ' + (E.workletError || 'worklet failed'); statusEl.className = 'status err'; return; }
      if (!MT.video) { statusEl.textContent = 'Waiting for a video…'; statusEl.className = 'status'; return; }
      statusEl.textContent = MT.state.enabled ? 'Live' : 'Bypassed: original sound';
      statusEl.className = 'status ok';
      return;
    }
    statusEl.textContent = E.status === 'starting' ? 'Starting audio…' : 'Audio starts on your first click.';
    statusEl.className = 'status';
  }

  function build() {
    host = el('div');
    host.style.cssText = 'position:fixed;z-index:2147483000;top:72px;right:16px;';
    // Closed: page scripts can't reach into the panel's DOM or state.
    root = host.attachShadow({ mode: 'closed' });
    // Ignore synthetic events: page scripts must not be able to press our buttons.
    for (const ev of ['click', 'pointerdown', 'pointerup', 'input', 'change', 'dblclick', 'keydown']) {
      root.addEventListener(ev, (e) => { if (!e.isTrusted) e.stopImmediatePropagation(); }, true);
    }
    root.append(el('style', { text: MT.panelCSS }));

    const tabsDef = [
      ['tune', 'Tune', tunePage], ['karaoke', 'Karaoke', karaokePage], ['fx', 'FX', fxPage],
      ['beats', 'Beats', beatsPage], ['pads', 'Pads', padsPage], ['loops', 'Loops', loopsPage],
      ['settings', 'Settings', settingsPage],
    ];
    const tabs = el('div', { class: 'tabs', role: 'tablist' });
    const body = el('div', { class: 'body' });
    const pages = {};
    for (const [id, name, make] of tabsDef) {
      const t = el('button', { class: 'tab', role: 'tab', on: { click: () => MT.set('ui.tab', id) } }, svg(ICONS[id]), el('span', { text: name }));
      t.dataset.id = id;
      tabs.append(t);
      const page = el('div', { class: 'page' }, make());
      pages[id] = page;
      body.append(page);
    }
    const paintTab = (id) => {
      if (!pages[id]) id = 'tune';
      if (id === 'settings') MT.loadFonts(MT.THEMES.map((t) => t.fonts[0]));
      tabs.querySelectorAll('.tab').forEach((t) => { t.classList.toggle('active', t.dataset.id === id); t.setAttribute('aria-selected', String(t.dataset.id === id)); });
      for (const [k, p] of Object.entries(pages)) p.classList.toggle('active', k === id);
      body.scrollTop = 0;
    };
    MT.on('change:ui.tab', paintTab);
    paintTab(MT.state.ui.tab);

    meterCanvas = el('canvas', { class: 'meter', width: 108, height: 12 });
    const power = el('button', { class: 'iconbtn power', title: 'Power (bypass everything)', on: { click: () => MT.set('enabled', !MT.state.enabled) } },
      svg(['M12 3v8', 'M6.3 6.3a8 8 0 1 0 11.4 0']));
    const paintPower = (on) => { power.classList.toggle('on', on); power.setAttribute('aria-pressed', String(on)); paintEngineStatus(); };
    MT.on('change:enabled', paintPower);
    const collapse = el('button', { class: 'iconbtn', title: 'Collapse', on: { click: () => MT.set('ui.collapsed', !MT.state.ui.collapsed) } }, svg(['M5 12h14']));
    const close = el('button', { class: 'iconbtn', title: 'Hide panel (Alt+Shift+M)', on: { click: () => MT.panel.hide() } }, svg(['M6 6l12 12', 'M18 6L6 18']));
    const head = el('div', { class: 'head' }, logo(), el('div', { class: 'title', text: 'Music Tuner' }), el('span', { class: 'spacer' }), meterCanvas, power, collapse, close);

    statusEl = el('div', { class: 'status' });
    const foot = el('div', { class: 'foot' }, statusEl,
      btn('Reset sound', () => MT.presets.apply('reset')));

    panelEl = el('div', { class: 'panel' }, head, tabs, body, foot);
    root.append(panelEl);
    const applyTheme = (id) => {
      const th = MT.themeById(id);
      panelEl.dataset.theme = th.id;
      MT.loadFonts(th.fonts);
      meterColors = null;
    };
    MT.on('change:ui.theme', applyTheme);
    applyTheme(MT.state.ui.theme);
    MT.on('change:ui.collapsed', (c) => panelEl.classList.toggle('collapsed', c));
    panelEl.classList.toggle('collapsed', MT.state.ui.collapsed);
    paintPower(MT.state.enabled);

    // The first click anywhere in the panel is the user gesture that lets audio start.
    root.addEventListener('pointerdown', ensureEngine, true);
    // Keep YouTube keyboard shortcuts from firing while typing/using the panel.
    for (const ev of ['keydown', 'keyup', 'keypress']) {
      host.addEventListener(ev, (e) => { if (!(MT.state.pads.keys && ev === 'keydown')) e.stopPropagation(); });
    }

    MT.on('engine-status', paintEngineStatus);
    MT.on('video', paintEngineStatus);
    paintEngineStatus();
    makeDraggable(head);
    placeFromState();
    document.addEventListener('fullscreenchange', reparent);
    window.addEventListener('resize', () => placeFromState());
  }

  // Keep the whole panel on screen: cap its height from where it sits.
  function fitHeight() {
    if (!host || !panelEl) return;
    const top = host.getBoundingClientRect().top;
    panelEl.style.maxHeight = Math.max(160, window.innerHeight - top - 12) + 'px';
  }

  function placeFromState() {
    const { x, y } = MT.state.ui;
    if (x == null || y == null) return fitHeight();
    const w = host.offsetWidth || 356, h = 48;
    host.style.left = MT.clamp(x, 0, Math.max(0, window.innerWidth - w)) + 'px';
    host.style.top = MT.clamp(y, 0, Math.max(0, window.innerHeight - h)) + 'px';
    host.style.right = 'auto';
    fitHeight();
  }

  function makeDraggable(handle) {
    let start = null;
    handle.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button')) return;
      const r = host.getBoundingClientRect();
      start = { px: e.clientX, py: e.clientY, x: r.left, y: r.top };
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', (e) => {
      if (!start) return;
      const x = start.x + e.clientX - start.px, y = start.y + e.clientY - start.py;
      host.style.left = MT.clamp(x, 0, window.innerWidth - host.offsetWidth) + 'px';
      host.style.top = MT.clamp(y, 0, window.innerHeight - 40) + 'px';
      host.style.right = 'auto';
      fitHeight();
    });
    const end = () => {
      if (!start) return;
      start = null;
      const r = host.getBoundingClientRect();
      MT.set('ui.x', Math.round(r.left));
      MT.set('ui.y', Math.round(r.top));
    };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  // In fullscreen only the fullscreen element is visible, so move the panel into it.
  function reparent() {
    if (!host) return;
    const target = document.fullscreenElement || document.documentElement;
    if (host.parentNode !== target) target.append(host);
  }

  let meterRaf = 0;
  let meterColors = null;
  function meterLoop() {
    meterRaf = 0;
    if (!host || host.style.display === 'none') return;
    const ctx2 = meterCanvas.getContext('2d');
    const w = meterCanvas.width, h = meterCanvas.height;
    const lvl = MT.engine.ready ? Math.min(1, MT.engine.level()) : 0;
    ctx2.clearRect(0, 0, w, h);
    if (!meterColors) {
      const cs = getComputedStyle(panelEl);
      meterColors = cs.getPropertyValue('--accent').trim() || '#888';
    }
    ctx2.fillStyle = meterColors;
    ctx2.fillRect(0, 0, Math.round(w * Math.sqrt(lvl)), h);
    meterRaf = requestAnimationFrame(meterLoop);
  }

  MT.on('retire', () => {
    if (meterRaf) cancelAnimationFrame(meterRaf);
    meterRaf = 0;
    document.removeEventListener('fullscreenchange', reparent);
    if (host) host.remove();
    host = null;
  });

  MT.panel = {
    isOpen: () => !!host && host.style.display !== 'none',
    show() {
      if (!host) build();
      host.style.display = '';
      reparent();
      placeFromState();
      if (!meterRaf) meterRaf = requestAnimationFrame(meterLoop);
      if (!MT.state.ui.open) MT.set('ui.open', true);
    },
    hide() {
      if (host) host.style.display = 'none';
      if (MT.state.ui.open) MT.set('ui.open', false);
    },
    toggle() { (this.isOpen() ? this.hide() : this.show()); },
    focusIsEditable() {
      const a = root && root.activeElement;
      return !!a && (a.tagName === 'INPUT' || a.tagName === 'SELECT' || a.tagName === 'TEXTAREA');
    },
    status: setStatus,
  };
})();
