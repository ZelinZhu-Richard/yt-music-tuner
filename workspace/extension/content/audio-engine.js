/* Music Tuner – audio engine: owns the AudioContext and the signal graph.
 *
 *  <video> → source → input ─┬→ vocalRemover → pitchShifter → fx → chainGain → songGain ─┐
 *                            ├→ bypassGain ───────────────────────────────────────────────┤
 *                            └→ capture (BPM detection)                                    ├→ master → limiter → out
 *                                   drums → drumBus ─────────────────────────────────────┤
 *                                   pads  → padBus  ─────────────────────────────────────┘
 */
(() => {
  'use strict';
  const MT = window.MusicTuner;
  if (!MT || MT.modules.engine) return;
  MT.modules.engine = true;

  const E = (MT.engine = {
    ctx: null,
    ready: false,
    status: 'idle', // idle | starting | running | error
    error: null,
    workletOK: false,
    workletError: null,
    video: null,
    rateOverride: false, // set by effects that drive playbackRate themselves (vinyl brake)
  });
  const sources = new WeakMap();
  let current = null;
  let initPromise = null;

  function setStatus(s, err) {
    E.status = s;
    if (err !== undefined) E.error = err;
    MT.emit('engine-status', s, E.error);
  }

  async function loadWorklet(ctx) {
    const url = MT.assetURL('worklets/mt-processors.js');
    try {
      await ctx.audioWorklet.addModule(url);
    } catch (e1) {
      // Fallback: load the module source through a Blob URL.
      const code = await (await fetch(url)).text();
      const blobURL = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      try {
        await ctx.audioWorklet.addModule(blobURL);
      } finally {
        URL.revokeObjectURL(blobURL);
      }
    }
  }

  async function init() {
    setStatus('starting', null);
    const ctx = (E.ctx = new AudioContext({ latencyHint: 'interactive' }));
    try {
      await loadWorklet(ctx);
      E.workletOK = true;
    } catch (e) {
      E.workletError = String((e && e.message) || e);
      MT.warn('AudioWorklet failed to load; pitch shift and karaoke are disabled.', e);
    }
    const gain = (v = 1) => { const n = ctx.createGain(); n.gain.value = v; return n; };
    const wopts = {
      numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
      channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers',
    };
    E.input = gain();
    if (E.workletOK) {
      E.vocal = new AudioWorkletNode(ctx, 'mt-vocal-remover', wopts);
      E.pitch = new AudioWorkletNode(ctx, 'mt-pitch-shifter', wopts);
      E.capture = new AudioWorkletNode(ctx, 'mt-capture', wopts);
    } else {
      E.vocal = gain();
      E.pitch = gain();
      E.capture = null;
    }
    E.fx = MT.createEffects(ctx);
    E.chainGain = gain(1);
    E.bypassGain = gain(0);
    E.songGain = gain(1); // sidechain "pump" target
    E.drumBus = gain(0.8);
    E.padBus = gain(0.85);
    E.master = gain(1);
    E.limiter = ctx.createDynamicsCompressor();
    E.limiter.threshold.value = -1;
    E.limiter.knee.value = 0;
    E.limiter.ratio.value = 20;
    E.limiter.attack.value = 0.002;
    E.limiter.release.value = 0.12;
    E.meter = ctx.createAnalyser();
    E.meter.fftSize = 2048;
    E.sink = gain(0);

    E.input.connect(E.vocal);
    E.vocal.connect(E.pitch);
    E.pitch.connect(E.fx.input);
    E.fx.output.connect(E.chainGain);
    E.chainGain.connect(E.songGain);
    E.songGain.connect(E.master);
    E.input.connect(E.bypassGain);
    E.bypassGain.connect(E.master);
    E.drumBus.connect(E.master);
    E.padBus.connect(E.master);
    E.master.connect(E.limiter);
    E.limiter.connect(ctx.destination);
    E.limiter.connect(E.meter);
    E.sink.connect(ctx.destination);
    if (E.capture) { E.input.connect(E.capture); E.capture.connect(E.sink); }

    E.ready = true;
    if (MT.video) E.attach(MT.video);
    MT.on('video', (v) => E.attach(v));
    MT.on('change', onStateChange);
    applyAll();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (E.status !== 'error') setStatus('running');
    MT.emit('engine-ready');
  }

  E.ensure = () => {
    if (!initPromise) {
      initPromise = init().catch((e) => {
        MT.warn('engine init failed', e);
        setStatus('error', String((e && e.message) || e));
        try { E.ctx && E.ctx.close(); } catch { /* ignore */ }
        E.ctx = null;
        E.ready = false;
        initPromise = null;
        throw e;
      });
    }
    if (E.ctx && E.ctx.state === 'suspended') E.ctx.resume().catch(() => {});
    return initPromise;
  };

  // ---- media element -----------------------------------------------------------
  E.attach = (video) => {
    if (!E.ready || !video) return;
    let src = sources.get(video);
    if (!src) {
      try {
        src = E.ctx.createMediaElementSource(video);
      } catch (e) {
        setStatus('error', 'This video is already connected to another audio processor. Reload the page and try again.');
        MT.warn(e);
        return;
      }
      sources.set(video, src);
      video.addEventListener('ratechange', () => enforceRate(false));
      video.addEventListener('loadedmetadata', () => applyTune(true));
      video.addEventListener('playing', () => { enforceRate(false); E.ctx.resume().catch(() => {}); });
    }
    if (current && current !== src) { try { current.disconnect(); } catch { /* ignore */ } }
    src.connect(E.input);
    current = src;
    E.video = video;
    applyTune(true);
    if (E.status === 'error') setStatus('running', null);
  };

  // ---- tune: pitch + speed -------------------------------------------------------
  const ownsRate = () => MT.state.enabled && (MT.state.tune.speed !== 1 || MT.state.tune.turntable);
  E.pitchRatio = () => {
    const t = MT.state.tune;
    return MT.state.enabled ? Math.pow(2, (t.semitones + t.cents / 100) / 12) : 1;
  };

  function enforceRate(force) {
    const v = E.video;
    if (!v || E.rateOverride) return;
    const t = MT.state.tune;
    const pp = !(MT.state.enabled && t.turntable);
    if (v.preservesPitch !== pp) v.preservesPitch = pp;
    if (force || ownsRate()) {
      const want = MT.state.enabled ? t.speed : 1;
      if (Math.abs(v.playbackRate - want) > 0.001) v.playbackRate = want;
    }
  }

  function applyTune(force) {
    if (!E.ready) return;
    if (E.workletOK) E.pitch.port.postMessage({ ratio: E.pitchRatio() });
    enforceRate(force);
  }
  E.applyTune = applyTune;

  function applyKaraoke() {
    if (!E.ready || !E.workletOK) return;
    const k = MT.state.karaoke;
    E.vocal.port.postMessage({
      on: MT.state.enabled && k.on, vocal: k.vocal, strength: k.strength,
      low: k.low, high: k.high, isolate: k.isolate,
    });
  }

  function applyFx() {
    if (!E.ready) return;
    const bpm = MT.tempo ? MT.tempo.effectiveBPM() : 120;
    E.fx.apply(MT.state.fx, bpm);
  }
  E.applyFx = applyFx;

  function applyPower() {
    const on = MT.state.enabled;
    const now = E.ctx.currentTime;
    E.chainGain.gain.setTargetAtTime(on ? 1 : 0, now, 0.02);
    E.bypassGain.gain.setTargetAtTime(on ? 0 : 1, now, 0.02);
    applyTune(true);
    applyKaraoke();
    if (!on && MT.drums) MT.drums.stop();
  }

  function applyAll() {
    applyPower();
    applyFx();
    E.drumBus.gain.value = MT.state.drums.volume;
    E.padBus.gain.value = MT.state.pads.volume;
  }

  function onStateChange(path) {
    if (!E.ready) return;
    const top = path.split('.')[0];
    if (path === 'enabled') applyPower();
    else if (top === 'tune') applyTune(path === 'tune.speed' || path === 'tune.turntable');
    else if (top === 'karaoke') applyKaraoke();
    else if (top === 'fx') applyFx();
    else if (path === 'drums.volume') E.drumBus.gain.setTargetAtTime(MT.state.drums.volume, E.ctx.currentTime, 0.02);
    else if (path === 'pads.volume') E.padBus.gain.setTargetAtTime(MT.state.pads.volume, E.ctx.currentTime, 0.02);
    else if (path === 'drums.bpm' || path === 'runtime.bpm') applyFx();
  }

  // Extra delay (seconds) the song gets from the worklets, so drums can line up.
  E.songLatency = () => {
    if (!E.ready || !E.workletOK || !MT.state.enabled) return 0;
    let n = 0;
    if (Math.abs(E.pitchRatio() - 1) > 1e-4) n++;
    if (MT.state.karaoke.on) n++;
    return (n * 2048) / E.ctx.sampleRate;
  };

  // Peak level of the output, 0..1.
  const meterBuf = new Float32Array(2048);
  E.level = () => {
    if (!E.ready) return 0;
    E.meter.getFloatTimeDomainData(meterBuf);
    let peak = 0;
    for (let i = 0; i < meterBuf.length; i++) { const a = Math.abs(meterBuf[i]); if (a > peak) peak = a; }
    return peak;
  };

  // Record `seconds` of the playing song (mono, pre-effects) for BPM detection.
  E.record = (seconds) => new Promise((resolve, reject) => {
    const v = E.video;
    if (!E.ready || !v) return reject(new Error('No video'));
    if (v.paused) return reject(new Error('Play the video first'));
    const ctx = E.ctx;
    const sr = ctx.sampleRate;
    const need = Math.round(seconds * sr);
    const buf = new Float32Array(need);
    let n = 0;
    const mediaStart = v.currentTime;
    const rate = v.playbackRate;
    let sp = null;
    let done = false;
    const cleanup = () => {
      done = true;
      clearTimeout(timer);
      v.removeEventListener('seeking', onAbort);
      v.removeEventListener('pause', onAbort);
      v.removeEventListener('ratechange', onAbort);
      if (E.capture) { E.capture.port.postMessage({ armed: false }); E.capture.port.onmessage = null; }
      if (sp) { try { E.input.disconnect(sp); sp.disconnect(); } catch { /* ignore */ } }
    };
    const onAbort = (ev) => { if (done) return; cleanup(); reject(new Error(`Detection stopped (${ev.type})`)); };
    const onData = (chunk) => {
      if (done) return;
      const take = Math.min(chunk.length, need - n);
      buf.set(take === chunk.length ? chunk : chunk.subarray(0, take), n);
      n += take;
      if (n >= need) { cleanup(); resolve({ samples: buf, sampleRate: sr, mediaStart, rate }); }
    };
    const timer = setTimeout(() => { if (!done) { cleanup(); reject(new Error('Timed out')); } }, seconds * 3000 + 2000);
    v.addEventListener('seeking', onAbort);
    v.addEventListener('pause', onAbort);
    v.addEventListener('ratechange', onAbort);
    if (E.capture) {
      E.capture.port.onmessage = (e) => onData(e.data);
      E.capture.port.postMessage({ armed: true });
    } else {
      sp = ctx.createScriptProcessor(4096, 2, 1);
      sp.onaudioprocess = (ev) => {
        const L = ev.inputBuffer.getChannelData(0);
        const R = ev.inputBuffer.numberOfChannels > 1 ? ev.inputBuffer.getChannelData(1) : L;
        const m = new Float32Array(L.length);
        for (let i = 0; i < L.length; i++) m[i] = 0.5 * (L[i] + R[i]);
        onData(m);
      };
      E.input.connect(sp);
      sp.connect(E.sink);
    }
  });
})();
