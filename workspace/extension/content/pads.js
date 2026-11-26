/* Music Tuner – DJ sound pads: synthesized one-shots plus two effects that act
 * on the song itself (vinyl brake and rewind). Keyboard mode maps Z X C V B N M ,
 * to the pads. */
(() => {
  'use strict';
  const MT = window.MusicTuner;
  if (!MT || MT.modules.pads) return;
  MT.modules.pads = true;

  const E = () => MT.engine;

  function g(ctx, v) { const n = ctx.createGain(); n.gain.value = v; return n; }
  function noiseSrc(ctx, seconds) {
    const b = ctx.createBuffer(1, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource();
    s.buffer = b;
    return s;
  }

  function airHorn(ctx, out, t) {
    const blasts = [[0, 0.14], [0.18, 0.14], [0.36, 0.55]];
    for (const [dt, len] of blasts) {
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t + dt);
      env.gain.linearRampToValueAtTime(0.5, t + dt + 0.015);
      env.gain.setValueAtTime(0.5, t + dt + len - 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dt + len);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.6;
      const shaper = ctx.createWaveShaper();
      const c = new Float32Array(512);
      for (let i = 0; i < 512; i++) { const x = (i / 511) * 2 - 1; c[i] = Math.tanh(3 * x); }
      shaper.curve = c;
      env.connect(bp); bp.connect(shaper); shaper.connect(out);
      for (const [f, a] of [[466, 0.5], [470, 0.5], [932, 0.25], [699, 0.2]]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f, t + dt);
        o.frequency.linearRampToValueAtTime(f * 0.97, t + dt + len);
        const og = g(ctx, a);
        o.connect(og); og.connect(env);
        o.start(t + dt); o.stop(t + dt + len + 0.02);
      }
    }
  }

  function siren(ctx, out, t) {
    const o = ctx.createOscillator();
    o.type = 'square';
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 3.2;
    const depth = g(ctx, 380);
    lfo.connect(depth); depth.connect(o.frequency);
    o.frequency.value = 900;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2500;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.22, t + 0.05);
    env.gain.setValueAtTime(0.22, t + 1.8);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    // dub-style echo tail
    const d = ctx.createDelay(1); d.delayTime.value = 0.33;
    const fb = g(ctx, 0.45);
    o.connect(lp); lp.connect(env); env.connect(out); env.connect(d); d.connect(fb); fb.connect(d); d.connect(out);
    o.start(t); lfo.start(t); o.stop(t + 2.3); lfo.stop(t + 2.3);
  }

  function scratch(ctx, out, t) {
    const n = noiseSrc(ctx, 0.6);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 4;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    // "wicka-wicka": forward/back strokes
    const strokes = [[0, 700, 2600], [0.09, 2600, 600], [0.2, 900, 3200], [0.3, 3200, 500]];
    for (const [dt, f0, f1] of strokes) {
      bp.frequency.setValueAtTime(f0, t + dt);
      bp.frequency.exponentialRampToValueAtTime(f1, t + dt + 0.08);
      env.gain.setValueAtTime(0.0001, t + dt);
      env.gain.linearRampToValueAtTime(0.9, t + dt + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.085);
    }
    n.connect(bp); bp.connect(env); env.connect(out);
    n.start(t); n.stop(t + 0.45);
  }

  function riser(ctx, out, t) {
    const len = 3.5;
    const n = noiseSrc(ctx, len);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 2;
    bp.frequency.setValueAtTime(300, t);
    bp.frequency.exponentialRampToValueAtTime(9000, t + len);
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(880, t + len);
    const og = g(ctx, 0.08);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.6, t + len - 0.05);
    env.gain.linearRampToValueAtTime(0, t + len);
    n.connect(bp); bp.connect(env); o.connect(og); og.connect(env); env.connect(out);
    n.start(t); o.start(t); n.stop(t + len); o.stop(t + len);
  }

  function bassDrop(ctx, out, t) {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(28, t + 1.6);
    const shaper = ctx.createWaveShaper();
    const c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; c[i] = Math.tanh(2.5 * x); }
    shaper.curve = c;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.9, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 2.0);
    o.connect(shaper); shaper.connect(env); env.connect(out);
    o.start(t); o.stop(t + 2.1);
  }

  function laser(ctx, out, t) {
    for (const dt of [0, 0.12, 0.24]) {
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.setValueAtTime(2400, t + dt);
      o.frequency.exponentialRampToValueAtTime(120, t + dt + 0.2);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.2, t + dt);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.22);
      o.connect(env); env.connect(out);
      o.start(t + dt); o.stop(t + dt + 0.25);
    }
  }

  // Vinyl brake: slow the actual record to a stop, then pause.
  function vinylStop(ctx, out, t) {
    const v = MT.video;
    const eng = E();
    if (!v || v.paused || eng.rateOverride) return; // one brake at a time
    eng.rateOverride = true;
    const startRate = v.playbackRate;
    const pp = v.preservesPitch;
    v.preservesPitch = false;
    const dur = 900;
    const t0 = performance.now();
    const step = () => {
      const p = Math.min(1, (performance.now() - t0) / dur);
      v.playbackRate = Math.max(0.0625, startRate * Math.pow(1 - p, 1.6));
      if (p < 1) requestAnimationFrame(step);
      else {
        v.pause();
        v.playbackRate = startRate;
        v.preservesPitch = pp;
        eng.rateOverride = false;
        eng.applyTune();
      }
    };
    requestAnimationFrame(step);
  }

  // Rewind: spin-back sound, then jump back 8 beats (or 4 s).
  function rewind(ctx, out, t) {
    const len = 0.7;
    const n = noiseSrc(ctx, len);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 3;
    bp.frequency.setValueAtTime(4000, t);
    bp.frequency.exponentialRampToValueAtTime(300, t + len);
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(1400, t);
    o.frequency.exponentialRampToValueAtTime(60, t + len);
    const og = g(ctx, 0.12);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.7, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + len);
    n.connect(bp); bp.connect(env); o.connect(og); og.connect(env); env.connect(out);
    n.start(t); o.start(t); n.stop(t + len); o.stop(t + len);
    const eng = E();
    const duck = eng.duck.gain;
    duck.cancelScheduledValues(t);
    duck.setTargetAtTime(0.15, t, 0.05);
    duck.setTargetAtTime(1, t + len, 0.03);
    const v = MT.video;
    if (v) {
      setTimeout(() => {
        const back = MT.runtime.anchor != null ? 8 * MT.tempo.beatLen() : 4;
        v.currentTime = Math.max(0, v.currentTime - back);
      }, len * 1000 * 0.8);
    }
  }

  const PADS = [
    { id: 'horn', name: 'Air horn', key: 'z', play: airHorn },
    { id: 'siren', name: 'Siren', key: 'x', play: siren },
    { id: 'scratch', name: 'Scratch', key: 'c', play: scratch },
    { id: 'rewind', name: 'Rewind', key: 'v', play: rewind },
    { id: 'riser', name: 'Riser', key: 'b', play: riser },
    { id: 'drop', name: 'Bass drop', key: 'n', play: bassDrop },
    { id: 'laser', name: 'Laser', key: 'm', play: laser },
    { id: 'brake', name: 'Vinyl stop', key: ',', play: vinylStop },
  ];

  const P = (MT.pads = { PADS });

  P.trigger = async (id) => {
    const pad = PADS.find((p) => p.id === id);
    if (!pad) return;
    await MT.engine.ensure();
    const eng = E();
    pad.play(eng.ctx, eng.padBus, eng.ctx.currentTime + 0.005);
    MT.emit('pad', id);
  };

  // keyboard mode
  const isEditable = (el) => {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  };
  window.addEventListener('keydown', (e) => {
    // Only real key presses, only while the panel is open, never while composing text.
    if (MT.retired || !e.isTrusted || !MT.state.pads.keys || !(MT.panel && MT.panel.isOpen())) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.isComposing) return;
    const path = e.composedPath ? e.composedPath() : [e.target];
    if (path.some(isEditable)) return;
    // The panel's shadow root is closed, so its focused control isn't in the path.
    if (MT.panel.focusIsEditable && MT.panel.focusIsEditable()) return;
    const pad = PADS.find((p) => p.key === e.key.toLowerCase());
    if (!pad) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    P.trigger(pad.id);
  }, true);
})();
