/* Music Tuner – drum machine: synthesized kit, 16-step patterns, and a
 * look-ahead scheduler that locks to the song's beat grid (media time), so the
 * drums follow pause, seek, loops and speed changes. With sync off it runs on
 * its own clock. */
(() => {
  'use strict';
  const MT = window.MusicTuner;
  if (!MT || MT.modules.drums) return;
  MT.modules.drums = true;

  const TRACKS = [
    { id: 'kick', name: 'Kick' },
    { id: 'snare', name: 'Snare' },
    { id: 'clap', name: 'Clap' },
    { id: 'hatC', name: 'Hat' },
    { id: 'hatO', name: 'Open hat' },
    { id: 'bass', name: '808' },
  ];

  // 'x' = hit, 'o' = soft hit, '.' = rest. 16 steps = one bar of 16th notes.
  const PATTERNS = {
    house: { name: 'House', swing: 0, tracks: {
      kick: 'x...x...x...x...', clap: '....x.......x...', hatO: '..x...x...x...x.', hatC: '.o.o.o.o.o.o.o.o' } },
    techno: { name: 'Techno', swing: 0, tracks: {
      kick: 'x...x...x...x...', clap: '....x.......x...', hatC: 'oooxoooxoooxooox', hatO: '..x...x...x...x.' } },
    hiphop: { name: 'Boom bap', swing: 0.2, tracks: {
      kick: 'x......x..x.....', snare: '....x.......x...', hatC: 'x.x.x.x.x.x.x.x.' } },
    trap: { name: 'Trap', swing: 0, tracks: {
      kick: 'x......x..x.....', clap: '........x.......', hatC: 'x.x.x.x.xxx.x.xx', bass: 'x......x..x.....' } },
    breakbeat: { name: 'Breakbeat', swing: 0.1, tracks: {
      kick: 'x.x.......xx....', snare: '....x..o.o..x..o', hatC: 'x.x.x.x.x.x.x.x.' } },
    reggaeton: { name: 'Reggaeton', swing: 0, tracks: {
      kick: 'x...x...x...x...', snare: '...x..x....x..x.', hatC: 'o.o.o.o.o.o.o.o.' } },
    lofi: { name: 'Lo-fi', swing: 0.35, tracks: {
      kick: 'x.......x.x.....', snare: '....x.......x...', hatC: 'x.o.x.o.x.o.x.o.' } },
    disco: { name: 'Disco', swing: 0, tracks: {
      kick: 'x...x...x...x...', snare: '....x.......x...', hatO: '..x...x...x...x.', hatC: 'x.x.x.x.x.x.x.x.' } },
  };

  const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  const D = (MT.drums = { TRACKS, PATTERNS, NOTES, running: false });

  D.gridFor = (patternId) => {
    const p = PATTERNS[patternId] || PATTERNS.house;
    const g = {};
    for (const t of TRACKS) g[t.id] = p.tracks[t.id] || '................';
    return g;
  };
  D.grid = () => MT.state.drums.grid || D.gridFor(MT.state.drums.pattern);

  D.setPattern = (id) => {
    MT.set('drums.pattern', id);
    MT.set('drums.grid', null);
    if (PATTERNS[id]) MT.set('drums.swing', PATTERNS[id].swing);
  };

  // cycle a cell: . -> x -> o -> .
  D.toggleCell = (track, step) => {
    const g = MT.clone(D.grid());
    const row = g[track].split('');
    row[step] = row[step] === '.' ? 'x' : row[step] === 'x' ? 'o' : '.';
    g[track] = row.join('');
    MT.set('drums.grid', g);
    MT.set('drums.pattern', 'custom');
  };

  D.clear = () => {
    const g = {};
    for (const t of TRACKS) g[t.id] = '................';
    MT.set('drums.grid', g);
    MT.set('drums.pattern', 'custom');
  };

  // ---- synthesized voices --------------------------------------------------------
  let noiseBuf = null;
  function noise(ctx) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    return s;
  }
  function env(ctx, t, peak, decay, attack = 0.002) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    return g;
  }
  function filt(ctx, type, f, q = 0.707) {
    const b = ctx.createBiquadFilter();
    b.type = type; b.frequency.value = f; b.Q.value = q;
    return b;
  }
  const chain = (...nodes) => { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[0]; };

  const VOICES = {
    kick(ctx, out, t, v) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(165, t);
      o.frequency.exponentialRampToValueAtTime(52, t + 0.08);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.35);
      chain(o, env(ctx, t, v, 0.42), out);
      o.start(t); o.stop(t + 0.5);
      const n = noise(ctx);
      chain(n, filt(ctx, 'highpass', 2500), env(ctx, t, v * 0.25, 0.012, 0.001), out);
      n.start(t); n.stop(t + 0.03);
    },
    snare(ctx, out, t, v) {
      const n = noise(ctx);
      chain(n, filt(ctx, 'highpass', 1400), env(ctx, t, v * 0.7, 0.18), out);
      n.start(t); n.stop(t + 0.25);
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(220, t);
      o.frequency.exponentialRampToValueAtTime(170, t + 0.08);
      chain(o, env(ctx, t, v * 0.5, 0.09), out);
      o.start(t); o.stop(t + 0.15);
    },
    clap(ctx, out, t, v) {
      const n = noise(ctx);
      const bp = filt(ctx, 'bandpass', 1300, 0.9);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      for (const dt of [0, 0.011, 0.022]) {
        g.gain.setValueAtTime(v * 0.9, t + dt);
        g.gain.exponentialRampToValueAtTime(v * 0.15, t + dt + 0.009);
      }
      g.gain.setValueAtTime(v * 0.7, t + 0.032);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      chain(n, bp, g, out);
      n.start(t); n.stop(t + 0.3);
    },
    hatC(ctx, out, t, v) {
      const n = noise(ctx);
      chain(n, filt(ctx, 'highpass', 7500), env(ctx, t, v * 0.35, 0.045, 0.001), out);
      n.start(t); n.stop(t + 0.08);
    },
    hatO(ctx, out, t, v) {
      const n = noise(ctx);
      chain(n, filt(ctx, 'highpass', 7000), filt(ctx, 'peaking', 10000, 1), env(ctx, t, v * 0.3, 0.32, 0.002), out);
      n.start(t); n.stop(t + 0.4);
    },
    bass(ctx, out, t, v) {
      const idx = Math.max(0, NOTES.indexOf(MT.state.drums.root));
      // follow the song's transpose so the 808 stays in key
      const semis = idx - 9 + Math.round(MT.state.tune.semitones);
      const f = 55 * Math.pow(2, semis / 12) * (MT.state.tune.turntable ? MT.tempo.rate() : 1);
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(f * 1.5, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
      const shaper = ctx.createWaveShaper();
      const curve = new Float32Array(1024);
      for (let i = 0; i < curve.length; i++) { const x = (i / 1023) * 2 - 1; curve[i] = Math.tanh(2.2 * x); }
      shaper.curve = curve;
      chain(o, shaper, env(ctx, t, v * 0.75, 0.9, 0.004), out);
      o.start(t); o.stop(t + 1.0);
    },
  };

  D.hit = (track, t, v = 1) => {
    const E = MT.engine;
    if (!E.ready) return;
    VOICES[track](E.ctx, E.drumBus, t ?? E.ctx.currentTime, v);
  };

  // ---- scheduler ---------------------------------------------------------------
  const LOOKAHEAD = 0.12; // seconds of real time scheduled ahead
  let timer = null;
  let lastStep = null; // last scheduled global step index (sync mode)
  let clock = null;    // media clock model { m0, t0, rate }
  let freeNext = 0, freeStep = 0;

  function stepLen() { return MT.tempo.beatLen() / 4; } // media seconds

  function swingOffset(n, len) {
    return (n & 1) ? MT.state.drums.swing * len * 0.5 : 0;
  }

  // Voices are scheduled ahead of time; route them through a per-run bus so a
  // stop, seek or tempo change can silence everything still queued.
  // Each scheduled step plays through its own small gain node. A stop, seek or
  // tempo change disconnects only the steps that haven't started yet, so hits
  // already ringing (808 tails, open hats) are not cut off.
  const queued = []; // { g, when } in scheduling order
  const uiTimers = new Set();
  function stepOut(when) {
    const ctx = MT.engine.ctx;
    const g = ctx.createGain();
    g.connect(MT.engine.drumBus);
    queued.push({ g, when });
    const now = ctx.currentTime;
    while (queued.length && queued[0].when < now - 2) { // long finished: release the node
      try { queued.shift().g.disconnect(); } catch { /* ignore */ }
    }
    return g;
  }
  function flushQueued() {
    const now = MT.engine.ctx.currentTime;
    for (let i = queued.length - 1; i >= 0; i--) {
      if (queued[i].when > now + 0.003) {
        try { queued[i].g.disconnect(); } catch { /* ignore */ }
        queued.splice(i, 1);
      }
    }
    for (const id of uiTimers) clearTimeout(id);
    uiTimers.clear();
    // queued sidechain ducks belong to the dropped hits too
    const g = MT.engine.songGain && MT.engine.songGain.gain;
    if (g) {
      const t = MT.engine.ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.setTargetAtTime(1, t, 0.02);
    }
  }
  // Forget the scheduler position and everything queued for it.
  function rebase() {
    if (MT.engine.ready) flushQueued();
    lastStep = null;
  }

  function playStep(n, when) {
    const g = D.grid();
    const s = ((n % 16) + 16) % 16;
    let out = null;
    for (const t of TRACKS) {
      const c = g[t.id][s];
      if (c === 'x' || c === 'o') {
        const vel = c === 'x' ? 1 : 0.45;
        if (!out) out = stepOut(when);
        VOICES[t.id](MT.engine.ctx, out, when, vel);
        if (t.id === 'kick' && MT.state.drums.pump) pump(when);
      }
    }
    const delay = Math.max(0, (when - MT.engine.ctx.currentTime) * 1000);
    const id = setTimeout(() => { uiTimers.delete(id); MT.emit('drum-step', s); }, delay);
    uiTimers.add(id);
  }

  function pump(t) {
    const g = MT.engine.songGain.gain;
    const depth = MT.clamp(MT.state.drums.pumpDepth, 0, 0.9);
    g.setTargetAtTime(1 - depth, t, 0.006);
    g.setTargetAtTime(1, t + 0.04, 0.09);
  }

  // Estimate the media time at ctx time `now` with a smoothed linear model.
  function mediaNow(v, now) {
    const actual = v.currentTime;
    const rate = v.playbackRate;
    if (!clock || clock.rate !== rate) {
      clock = { m0: actual, t0: now, rate };
      return { m: actual, jumped: true };
    }
    const predicted = clock.m0 + (now - clock.t0) * rate;
    const err = actual - predicted;
    if (Math.abs(err) > 0.05) {
      clock = { m0: actual, t0: now, rate };
      return { m: actual, jumped: true };
    }
    clock.m0 += err * 0.05; // slow drift correction
    return { m: clock.m0 + (now - clock.t0) * rate, jumped: false };
  }

  function tickSync() {
    const E = MT.engine;
    const v = MT.video;
    const now = E.ctx.currentTime;
    if (!v || v.paused || v.seeking) { clock = null; if (lastStep != null) rebase(); return; }
    const { m, jumped } = mediaNow(v, now);
    const rate = v.playbackRate;
    if (MT.runtime.anchor == null) MT.set('runtime.anchor', m + 0.05 * rate);
    const anchor = MT.runtime.anchor;
    const len = stepLen();
    const lat = E.songLatency();
    // song audio for media time m leaves the element now and is heard `lat` later
    const toCtx = (mt) => now + (mt - m) / rate + lat;
    const first = Math.ceil((m - anchor) / len - 1e-9);
    if (jumped || lastStep == null || lastStep < first - 1 || lastStep > first + 64) {
      if (lastStep != null) flushQueued(); // seek: drop hits queued for the old position
      lastStep = first - 1;
    }
    const horizon = m + LOOKAHEAD * rate;
    for (let n = lastStep + 1; ; n++) {
      const mt = anchor + n * len + swingOffset(n, len);
      if (mt >= horizon) break;
      const when = toCtx(mt);
      if (when >= now - 0.005) playStep(n, Math.max(now, when));
      lastStep = n;
    }
  }

  function tickFree() {
    const E = MT.engine;
    const now = E.ctx.currentTime;
    const len = 60 / MT.state.drums.bpm / 4;
    if (freeNext < now) freeNext = now + 0.05;
    while (freeNext < now + LOOKAHEAD) {
      playStep(freeStep, freeNext + swingOffset(freeStep, len));
      freeStep++;
      freeNext += len;
    }
  }

  function tick() {
    if (!MT.engine.ready) return;
    if (MT.state.drums.sync && MT.video) tickSync();
    else tickFree();
  }

  D.start = async () => {
    await MT.engine.ensure();
    if (!MT.state.enabled) MT.set('enabled', true);
    if (D.running) return;
    D.running = true;
    lastStep = null; clock = null;
    freeNext = 0; freeStep = 0;
    timer = setInterval(tick, 25);
    tick();
    if (!MT.state.drums.on) MT.set('drums.on', true);
    MT.emit('drums-running', true);
  };

  D.stop = () => {
    if (timer) clearInterval(timer);
    timer = null;
    D.running = false;
    if (MT.engine.ready) flushQueued();
    if (MT.state.drums.on) MT.set('drums.on', false);
    if (MT.engine.ready) {
      const g = MT.engine.songGain.gain;
      g.cancelScheduledValues(0);
      g.setTargetAtTime(1, MT.engine.ctx.currentTime, 0.02);
    }
    MT.emit('drum-step', -1);
    MT.emit('drums-running', false);
  };

  D.toggle = () => (D.running ? D.stop() : D.start());

  // Turning the pump off mid-flight should release the duck.
  MT.on('change:drums.pump', (on) => {
    if (!on && MT.engine.ready) {
      const g = MT.engine.songGain.gain;
      g.cancelScheduledValues(0);
      g.setTargetAtTime(1, MT.engine.ctx.currentTime, 0.02);
    }
  });
  // Re-sync after a seek or grid change.
  MT.on('change:runtime.anchor', rebase);
  MT.on('change:drums.bpm', rebase);
})();
