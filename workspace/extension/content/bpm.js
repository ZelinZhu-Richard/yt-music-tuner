/* Music Tuner – tempo: BPM detection, tap tempo, and the song's beat grid.
 *
 * The beat grid lives in *media time* (seconds of the video timeline):
 *   beat n is at  anchor + n * 60 / bpm
 * where `bpm` (state.drums.bpm) is the song's tempo at 1x speed. That way the
 * grid survives speed changes, pauses and seeks. */
(() => {
  'use strict';
  const MT = window.MusicTuner;
  if (!MT || MT.modules.bpm) return;
  MT.modules.bpm = true;

  // ---- pure detection core (also used by the Node tests) ------------------------
  function fftInPlace(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
    }
    for (let size = 2; size <= n; size <<= 1) {
      const ang = (-2 * Math.PI) / size;
      const wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += size) {
        let cr = 1, ci = 0;
        for (let j = 0; j < size / 2; j++) {
          const a = i + j, b = a + size / 2;
          const tr = re[b] * cr - im[b] * ci;
          const ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti;
          re[a] += tr; im[a] += ti;
          const ncr = cr * wr - ci * wi;
          ci = cr * wi + ci * wr;
          cr = ncr;
        }
      }
    }
  }

  // Spectral-flux onset envelope.
  // weightSr: the real sample rate, so the low-frequency weighting follows the
  // sound's actual pitch even when timing is analysed in media time.
  function onsetEnvelope(x, sr, N = 1024, H = 512, weightSr = sr) {
    const frames = Math.max(0, Math.floor((x.length - N) / H));
    const maxBin = Math.min(N / 2, Math.round(8000 / (weightSr / N)));
    const win = new Float64Array(N);
    for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
    const re = new Float64Array(N), im = new Float64Array(N);
    const prev = new Float64Array(maxBin);
    const env = new Float64Array(frames);
    // favour low frequencies (kick, snare body) over hi-hat noise
    const binHz = weightSr / N;
    const wt = new Float64Array(maxBin);
    for (let k = 0; k < maxBin; k++) wt[k] = 1 / (1 + (k * binHz) / 400);
    for (let f = 0; f < frames; f++) {
      const off = f * H;
      for (let i = 0; i < N; i++) { re[i] = x[off + i] * win[i]; im[i] = 0; }
      fftInPlace(re, im);
      let flux = 0;
      for (let k = 1; k < maxBin; k++) {
        const lm = Math.log(1 + Math.hypot(re[k], im[k]));
        const d = lm - prev[k];
        if (d > 0 && f > 0) flux += d * wt[k];
        prev[k] = lm;
      }
      env[f] = flux;
    }
    // remove the slow trend, keep positive peaks
    const w = Math.max(1, Math.round((sr / H) * 0.25));
    const out = new Float64Array(frames);
    let acc = 0;
    const pre = new Float64Array(frames + 1);
    for (let i = 0; i < frames; i++) pre[i + 1] = pre[i] + env[i];
    for (let i = 0; i < frames; i++) {
      const a = Math.max(0, i - w), b = Math.min(frames, i + w + 1);
      const mean = (pre[b] - pre[a]) / (b - a);
      out[i] = Math.max(0, env[i] - mean);
      acc += out[i];
    }
    const mean = acc / Math.max(1, frames);
    if (mean > 0) for (let i = 0; i < frames; i++) out[i] /= mean;
    return { env: out, fps: sr / H, frameOffset: N / 2 / sr };
  }

  function sampleAt(env, pos) {
    const i = Math.floor(pos);
    if (i < 0 || i + 1 >= env.length) return 0;
    const t = pos - i;
    return env[i] * (1 - t) + env[i + 1] * t;
  }

  // Best comb phase and mean height for period P (frames).
  function comb(env, P) {
    let best = -1, bestPhase = 0;
    for (let ph = 0; ph < P; ph += 0.5) {
      let s = 0, n = 0;
      for (let pos = ph; pos < env.length - 1; pos += P) {
        // tolerate small timing jitter: max of neighbours
        s += Math.max(sampleAt(env, pos), sampleAt(env, pos - 0.5) * 0.9, sampleAt(env, pos + 0.5) * 0.9);
        n++;
      }
      const v = n ? s / n : 0;
      if (v > best) { best = v; bestPhase = ph; }
    }
    return { score: best, phase: bestPhase };
  }

  // x: mono audio captured while the video played at `opts.rate`.
  // Analysis runs in media time: treating the capture as if its sample rate
  // were sr / rate, with an analysis window scaled to match, makes a song
  // played at 2x look exactly like the same song at 1x. The returned bpm and
  // offset are in the song's own (1x, media-time) units.
  function detect(x, sr, opts = {}) {
    const rate = Math.min(4, Math.max(0.25, opts.rate || 1));
    const minBPM = opts.min || 70, maxBPM = opts.max || 180, center = opts.center || 120;
    const mediaSr = sr / rate;
    const N = Math.min(4096, Math.max(256, Math.pow(2, Math.round(Math.log2(1024 / rate)))));
    // hop chosen so frames per media-second match the 1x analysis exactly
    const { env, fps, frameOffset } = onsetEnvelope(x, mediaSr, N, Math.max(32, Math.round(512 / rate)), sr);
    if (env.length < fps * 3) return null;
    const prior = (bpm) => 0.9 + 0.1 * Math.exp(-0.5 * Math.pow(Math.log2(bpm / center), 2));
    // coarse: comb score over the whole range (handles fractional periods)
    let coarse = minBPM, coarseV = -1;
    for (let b = minBPM; b <= maxBPM; b += 0.25) {
      const v = comb(env, (60 * fps) / b).score * prior(b);
      if (v > coarseV) { coarseV = v; coarse = b; }
    }
    // fine: refine around the coarse estimate and its half/double
    const refine = (center) => {
      let best = { score: -1, bpm: center, phase: 0 };
      for (let b = center - 0.6; b <= center + 0.6; b += 0.02) {
        const c = comb(env, (60 * fps) / b);
        if (c.score > best.score) best = { score: c.score, bpm: b, phase: c.phase };
      }
      return best;
    };
    let best = refine(coarse);
    const base = best.bpm;
    for (const f of [2, 0.5]) {
      const b = base * f;
      if (b < minBPM || b > maxBPM) continue;
      const alt = refine(b);
      // A faster tempo with a reasonably strong comb is the true pulse (a
      // backbeat snare scores 0.72-0.81 here at 0.5x-2x; off-beat hats of a
      // slower song 0.63-0.65);
      // a slower one must be clearly stronger to win.
      const need = f > 1 ? 0.69 : 1.15;
      if (alt.score >= best.score * need) best = alt;
    }
    // Precise: find the onset peak near each predicted beat (sub-frame, by
    // parabolic interpolation) and fit a straight line through them.
    let P = (60 * fps) / best.bpm;
    let phase = best.phase;
    const fit = linearFitBeats(env, P, phase);
    if (fit && Math.abs(fit.P / P - 1) < 0.01) { P = fit.P; phase = fit.phase; }
    const bpm = (60 * fps) / P;
    const beat = 60 / bpm;
    let offset = phase / fps + frameOffset;
    offset = ((offset % beat) + beat) % beat;
    return { bpm: Math.round(bpm * 100) / 100, offset, confidence: best.score, period: P, beatsFit: fit ? fit.n : 0 };
  }

  function linearFitBeats(env, P, phase) {
    const win = Math.max(1, Math.round(P * 0.12));
    const pts = [];
    for (let n = 0; phase + n * P < env.length - 1; n++) {
      const c = Math.round(phase + n * P);
      let bi = -1, bv = 1.0; // must stand above the mean (env is mean-normalized)
      for (let i = Math.max(1, c - win); i <= Math.min(env.length - 2, c + win); i++) {
        if (env[i] > bv && env[i] >= env[i - 1] && env[i] >= env[i + 1]) { bv = env[i]; bi = i; }
      }
      if (bi < 0) continue;
      const a = env[bi - 1], b = env[bi], d = env[bi + 1];
      const den = a - 2 * b + d;
      const t = bi + (den !== 0 ? (0.5 * (a - d)) / den : 0);
      pts.push([n, t, bv]);
    }
    if (pts.length < 6) return null;
    // weighted least squares t = phase + n * P
    let sw = 0, sn = 0, st = 0, snn = 0, snt = 0;
    for (const [n, t, w] of pts) { sw += w; sn += w * n; st += w * t; snn += w * n * n; snt += w * n * t; }
    const den = sw * snn - sn * sn;
    if (den <= 0) return null;
    const slope = (sw * snt - sn * st) / den;
    const icpt = (st - slope * sn) / sw;
    return { P: slope, phase: icpt, n: pts.length };
  }

  MT.bpmCore = { detect, onsetEnvelope };

  // ---- tempo / beat grid ---------------------------------------------------------
  const T = (MT.tempo = {});
  T.base = () => MT.state.drums.bpm;
  T.rate = () => (MT.video ? MT.video.playbackRate || 1 : 1);
  T.effectiveBPM = () => T.base() * T.rate();
  T.beatLen = () => 60 / T.base(); // media seconds per beat
  T.anchor = () => MT.runtime.anchor;

  T.setBPM = (bpm, source = 'manual') => {
    // source first: whether drums.bpm is saved depends on where it came from
    MT.set('runtime.bpmSource', source);
    MT.set('drums.bpm', Math.round(MT.clamp(bpm, 40, 250) * 100) / 100);
  };

  // Media time the listener is hearing right now (song audio is delayed by the
  // worklets and the output device).
  T.heardMediaTime = () => {
    const v = MT.video;
    if (!v) return 0;
    const E = MT.engine;
    const lat = (E && E.ready ? E.songLatency() + (E.ctx.outputLatency || E.ctx.baseLatency || 0) : 0);
    return v.currentTime - lat * T.rate();
  };

  T.floorBeat = (t) => {
    const a = T.anchor();
    if (a == null) return t;
    const L = T.beatLen();
    return a + Math.floor((t - a) / L + 1e-6) * L;
  };
  T.nearestBeat = (t) => {
    const a = T.anchor();
    if (a == null) return t;
    const L = T.beatLen();
    return a + Math.round((t - a) / L) * L;
  };

  T.detect = async () => {
    if (MT.runtime.detecting) return null;
    MT.set('runtime.detecting', true);
    try {
      await MT.engine.ensure();
      // At slower speeds the same beats take longer: record enough of them.
      const rate = MT.clamp(T.rate(), 0.25, 2.5);
      const rec = await MT.engine.record(MT.clamp(8 / rate, 6, 20));
      // The captured audio runs at rec.rate; detect() works in the song's own time.
      let r;
      try {
        r = detect(rec.samples, rec.sampleRate, { rate: rec.rate });
      } finally {
        rec.samples.fill(0); // drop the recording as soon as it is analysed
      }
      if (!r || r.confidence < 1.3) throw new Error('No steady beat found');
      T.setBPM(r.bpm, 'detected');
      MT.set('runtime.anchor', rec.mediaStart + r.offset);
      return r;
    } finally {
      MT.set('runtime.detecting', false);
    }
  };

  let taps = [];
  T.tap = () => {
    const now = performance.now();
    if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
    taps.push(now);
    if (taps.length > 8) taps.shift();
    if (MT.video) MT.set('runtime.anchor', T.heardMediaTime());
    if (taps.length >= 2) {
      const avg = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
      T.setBPM(60000 / avg / T.rate(), 'tap');
    }
    return taps.length;
  };

  T.tapDownbeat = () => {
    if (MT.video) MT.set('runtime.anchor', T.heardMediaTime());
  };

  T.nudge = (ms) => {
    const a = T.anchor();
    if (a == null) return;
    MT.set('runtime.anchor', a + (ms / 1000) * T.rate());
  };

  T.scale = (f) => T.setBPM(T.base() * f, MT.runtime.bpmSource);

  T.resetGrid = () => {
    MT.set('runtime.anchor', null);
    if (MT.runtime.bpmSource === 'detected') MT.set('runtime.bpmSource', 'previous');
  };
})();
