// Music Tuner AudioWorklet processors.
//
// This is one self-contained ES module so it can be loaded with
// audioWorklet.addModule() (by URL or from a Blob URL), and imported by the
// Node tests. The DSP classes are exported; the processors register only when
// running inside an AudioWorkletGlobalScope.
//
//   mt-pitch-shifter  phase-vocoder pitch shift (speed unchanged)
//   mt-vocal-remover  stereo center-channel (lead vocal) removal for karaoke
//   mt-capture        posts mono sample chunks to the main thread (BPM detect)

const TWO_PI = Math.PI * 2;

// ---------------------------------------------------------------------------
// Radix-2 complex FFT, in place.
export class FFT {
  constructor(n) {
    if (n & (n - 1)) throw new Error('FFT size must be a power of two');
    this.n = n;
    this.cos = new Float64Array(n / 2);
    this.sin = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) {
      this.cos[i] = Math.cos((TWO_PI * i) / n);
      this.sin[i] = Math.sin((TWO_PI * i) / n);
    }
    this.rev = new Uint32Array(n);
    const bits = Math.log2(n);
    for (let i = 0; i < n; i++) {
      let r = 0;
      for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
      this.rev[i] = r;
    }
  }

  transform(re, im, inverse = false) {
    const n = this.n;
    const rev = this.rev;
    for (let i = 0; i < n; i++) {
      const j = rev[i];
      if (j > i) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
    }
    const sign = inverse ? 1 : -1;
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1;
      const step = n / size;
      for (let i = 0; i < n; i += size) {
        for (let j = i, k = 0; j < i + half; j++, k += step) {
          const l = j + half;
          const c = this.cos[k];
          const s = sign * this.sin[k];
          const tre = re[l] * c - im[l] * s;
          const tim = re[l] * s + im[l] * c;
          re[l] = re[j] - tre;
          im[l] = im[j] - tim;
          re[j] += tre;
          im[j] += tim;
        }
      }
    }
    if (inverse) {
      const inv = 1 / n;
      for (let i = 0; i < n; i++) { re[i] *= inv; im[i] *= inv; }
    }
  }
}

// ---------------------------------------------------------------------------
// Streaming STFT framework (Hann window, overlap-add) with a zero-latency idle
// state. While idle, input passes straight through. When activated it warms up
// the pipeline, then crossfades to the processed signal (which is delayed by
// `latency` samples). Subclasses implement processSpectra(re[], im[]) and only
// need to write bins 0..N/2; the upper half is mirrored automatically.
export class StftEngine {
  constructor({ fftSize = 2048, overlap = 4, channels = 2 } = {}) {
    const N = fftSize;
    this.N = N;
    this.overlap = overlap;
    this.hop = N / overlap;
    this.roverStart = N - this.hop;
    this.latency = N; // processed output is delayed by exactly N samples
    this.channels = channels;
    this.fft = new FFT(N);
    this.win = new Float64Array(N);
    for (let i = 0; i < N; i++) this.win[i] = 0.5 - 0.5 * Math.cos((TWO_PI * i) / N);
    // Overlap-add gain: with Hann used for both analysis and synthesis and
    // overlap >= 4, the sum of w^2 over the overlapping frames is constant.
    let s = 0;
    for (let m = 0; m < overlap; m++) s += this.win[m * this.hop] ** 2;
    this.olaGain = 1 / s;
    this.inFifo = [];
    this.outFifo = [];
    this.accum = [];
    this.re = [];
    this.im = [];
    for (let c = 0; c < channels; c++) {
      this.inFifo.push(new Float32Array(N));
      this.outFifo.push(new Float32Array(this.hop));
      this.accum.push(new Float64Array(N + this.hop));
      this.re.push(new Float64Array(N));
      this.im.push(new Float64Array(N));
    }
    this.rover = this.roverStart;
    // state machine
    this.target = false;
    this.state = 'idle'; // idle | warming | fadein | on | fadeout
    this.wet = 0;
    this.warm = 0;
    this.fadeStep = 1 / this.hop;
  }

  setActive(on) { this.target = !!on; }

  get running() { return this.state !== 'idle'; }

  get processing() { return this.state === 'fadein' || this.state === 'on'; }

  reset() {
    for (let c = 0; c < this.channels; c++) {
      this.outFifo[c].fill(0);
      this.accum[c].fill(0);
    }
    this.onReset();
  }

  onReset() {}

  processSpectra() {}

  doFrame() {
    const { N, hop, win, fft, olaGain } = this;
    const half = N >> 1;
    for (let c = 0; c < this.channels; c++) {
      const re = this.re[c], im = this.im[c], inp = this.inFifo[c];
      for (let k = 0; k < N; k++) { re[k] = inp[k] * win[k]; im[k] = 0; }
      fft.transform(re, im, false);
    }
    this.processSpectra(this.re, this.im);
    for (let c = 0; c < this.channels; c++) {
      const re = this.re[c], im = this.im[c], acc = this.accum[c], out = this.outFifo[c];
      im[0] = 0; im[half] = 0;
      for (let k = 1; k < half; k++) { re[N - k] = re[k]; im[N - k] = -im[k]; }
      fft.transform(re, im, true);
      for (let k = 0; k < N; k++) acc[k] += win[k] * re[k] * olaGain;
      for (let k = 0; k < hop; k++) out[k] = acc[k];
      acc.copyWithin(0, hop);
      acc.fill(0, N);
    }
  }

  // ins: array of Float32Array (0, 1 or more channels); outs: array of Float32Array
  processBlock(ins, outs, n) {
    const C = this.channels;
    const inCh = ins ? ins.length : 0;
    const rs = this.roverStart;
    for (let i = 0; i < n; i++) {
      // state transitions
      if (this.target) {
        if (this.state === 'idle') { this.reset(); this.state = 'warming'; this.warm = this.N + this.hop; }
        else if (this.state === 'fadeout') this.state = 'fadein';
      } else if (this.state === 'warming') { this.state = 'idle'; }
      else if (this.state === 'fadein' || this.state === 'on') this.state = 'fadeout';

      if (this.state === 'warming' && --this.warm <= 0) this.state = 'fadein';
      if (this.state === 'fadein') { this.wet += this.fadeStep; if (this.wet >= 1) { this.wet = 1; this.state = 'on'; } }
      else if (this.state === 'fadeout') { this.wet -= this.fadeStep; if (this.wet <= 0) { this.wet = 0; this.state = 'idle'; } }

      const wet = this.wet;
      const r = this.rover;
      for (let c = 0; c < C; c++) {
        const src = inCh === 0 ? null : ins[c < inCh ? c : inCh - 1];
        const x = src ? src[i] : 0;
        this.inFifo[c][r] = x;
        const out = outs[c];
        if (!out) continue;
        if (wet === 0) out[i] = x;
        else {
          const p = this.outFifo[c][r - rs];
          out[i] = wet === 1 ? p : x * (1 - wet) + p * wet;
        }
      }
      this.rover++;
      if (this.rover >= this.N) {
        this.rover = rs;
        if (this.state !== 'idle') this.doFrame();
        for (let c = 0; c < C; c++) this.inFifo[c].copyWithin(0, this.hop);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Phase-vocoder pitch shifter with identity phase locking: each spectral peak
// (and the bins around it) is moved as one block to its new frequency, keeping
// the relative phases inside the block. This preserves the shape of each
// partial, which keeps the level stable and sounds less "phasey" than shifting
// bins one by one.
export class PitchShifter extends StftEngine {
  constructor(opts = {}) {
    super(opts);
    const H = (this.N >> 1) + 1;
    this.ratio = 1;
    this.lastPhase = [];
    this.sumPhase = [];
    for (let c = 0; c < this.channels; c++) {
      this.lastPhase.push(new Float64Array(H));
      this.sumPhase.push(new Float64Array(H));
    }
    this.mag = new Float64Array(H);
    this.phase = new Float64Array(H);
    this.freq = new Float64Array(H);
    this.newSum = new Float64Array(H);
    this.sRe = new Float64Array(H);
    this.sIm = new Float64Array(H);
    this.peaks = new Int32Array(H);
  }

  setRatio(r) {
    this.ratio = Math.min(4, Math.max(0.25, r || 1));
    this.setActive(Math.abs(this.ratio - 1) > 1e-4);
  }

  onReset() {
    for (let c = 0; c < this.channels; c++) { this.lastPhase[c].fill(0); this.sumPhase[c].fill(0); }
  }

  processSpectra(reArr, imArr) {
    const N = this.N, half = N >> 1, ratio = this.ratio;
    const expct = (TWO_PI * this.hop) / N;
    const { mag, phase, freq, newSum, sRe, sIm, peaks } = this;
    for (let c = 0; c < this.channels; c++) {
      const re = reArr[c], im = imArr[c];
      const lastPhase = this.lastPhase[c], sumPhase = this.sumPhase[c];
      let maxMag = 0;
      // analysis: magnitude, phase, true frequency (in bins)
      for (let k = 0; k <= half; k++) {
        const a = re[k], b = im[k];
        const ph = Math.atan2(b, a);
        let d = ph - lastPhase[k] - k * expct;
        lastPhase[k] = ph;
        d -= TWO_PI * Math.round(d / TWO_PI);
        const m = Math.sqrt(a * a + b * b);
        mag[k] = m;
        phase[k] = ph;
        freq[k] = k + d / expct;
        if (m > maxMag) maxMag = m;
      }
      // peak picking
      let np = 0;
      const floor = maxMag * 1e-6;
      for (let k = 1; k < half; k++) {
        const m = mag[k];
        if (m > floor && m > mag[k - 1] && m >= mag[k + 1]) peaks[np++] = k;
      }
      sRe.fill(0);
      sIm.fill(0);
      newSum.fill(0);
      // move each peak's region of influence
      for (let i = 0; i < np; i++) {
        const p = peaks[i];
        const a = i === 0 ? 0 : ((peaks[i - 1] + p) >> 1) + 1;
        const b = i === np - 1 ? half : (p + peaks[i + 1]) >> 1;
        const jp = Math.round(p * ratio);
        if (jp > half) break;
        const shift = jp - p;
        const phi = sumPhase[jp] + expct * freq[p] * ratio;
        const base = phi - phase[p];
        for (let k = a; k <= b; k++) {
          const j = k + shift;
          if (j < 0) continue;
          if (j > half) break;
          const ang = base + phase[k];
          sRe[j] += mag[k] * Math.cos(ang);
          sIm[j] += mag[k] * Math.sin(ang);
          newSum[j] = phi;
        }
      }
      for (let k = 0; k <= half; k++) {
        re[k] = sRe[k];
        im[k] = sIm[k];
        const v = newSum[k];
        sumPhase[k] = v - TWO_PI * Math.round(v / TWO_PI);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Karaoke vocal remover. In each bin it measures how "centered" the sound is
// (L and R equal in magnitude and phase) and subtracts that share of the mid
// signal, inside a vocal band only, so centered bass and drums survive.
export class VocalRemover extends StftEngine {
  constructor(opts = {}) {
    super({ ...opts, channels: 2 });
    this.sampleRate = opts.sampleRate || 48000;
    this.params = { on: false, vocal: 0, strength: 0.6, low: 150, high: 7000, isolate: false };
    this.mask = new Float64Array((this.N >> 1) + 1);
  }

  setParams(p) {
    Object.assign(this.params, p);
    this.setActive(!!this.params.on);
  }

  onReset() { this.mask.fill(0); }

  processSpectra(reArr, imArr) {
    const { N } = this;
    const half = N >> 1;
    const p = this.params;
    const binHz = this.sampleRate / N;
    const kLo = p.low / binHz, kHi = p.high / binHz;
    const loEdge = Math.max(1, kLo * 0.25), hiEdge = Math.max(2, kHi * 0.25);
    const exp = 1 + (1 - Math.min(1, Math.max(0, p.strength))) * 6;
    const keep = Math.min(1, Math.max(0, p.vocal));
    const [Lr, Rr] = reArr;
    const [Li, Ri] = imArr;
    const mask = this.mask;
    for (let k = 0; k <= half; k++) {
      // band weight with soft edges
      let w;
      if (k < kLo - loEdge || k > kHi + hiEdge) w = 0;
      else if (k < kLo) w = (k - (kLo - loEdge)) / loEdge;
      else if (k > kHi) w = 1 - (k - kHi) / hiEdge;
      else w = 1;
      const lr = Lr[k], li = Li[k], rr = Rr[k], ri = Ri[k];
      if (w <= 0) {
        mask[k] = 0;
        if (p.isolate) { Lr[k] = Li[k] = Rr[k] = Ri[k] = 0; }
        continue;
      }
      const pl = lr * lr + li * li;
      const pr = rr * rr + ri * ri;
      const cross = lr * rr + li * ri;
      const psi = (2 * cross) / (pl + pr + 1e-20);
      const g = psi > 0 ? Math.pow(psi, exp) : 0;
      const m = (mask[k] = 0.65 * g + 0.35 * mask[k]);
      const c = m * w;
      const mr = 0.5 * (lr + rr), mi = 0.5 * (li + ri);
      if (p.isolate) {
        Lr[k] = Rr[k] = c * mr;
        Li[k] = Ri[k] = c * mi;
      } else {
        const rm = c * (1 - keep);
        Lr[k] = lr - rm * mr; Li[k] = li - rm * mi;
        Rr[k] = rr - rm * mr; Ri[k] = ri - rm * mi;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// AudioWorklet wrappers
const Base = globalThis.AudioWorkletProcessor || class {};

class PitchProcessor extends Base {
  constructor() {
    super();
    this.dsp = new PitchShifter({ channels: 2 });
    this.port.onmessage = (e) => {
      if (e.data && typeof e.data.ratio === 'number') this.dsp.setRatio(e.data.ratio);
    };
  }

  process(inputs, outputs) {
    const out = outputs[0];
    this.dsp.processBlock(inputs[0], out, out[0].length);
    return true;
  }
}

class VocalProcessor extends Base {
  constructor() {
    super();
    // `sampleRate` is a global in AudioWorkletGlobalScope
    this.dsp = new VocalRemover({ sampleRate: globalThis.sampleRate || 48000 });
    this.port.onmessage = (e) => { if (e.data) this.dsp.setParams(e.data); };
  }

  process(inputs, outputs) {
    const out = outputs[0];
    this.dsp.processBlock(inputs[0], out, out[0].length);
    return true;
  }
}

class CaptureProcessor extends Base {
  constructor() {
    super();
    this.armed = false;
    this.size = 4096;
    this.buf = new Float32Array(this.size);
    this.n = 0;
    this.port.onmessage = (e) => {
      this.armed = !!(e.data && e.data.armed);
      this.buf.fill(0); // drop any partial chunk on arm and disarm
      this.n = 0;
    };
  }

  process(inputs, outputs) {
    const inp = inputs[0];
    const out = outputs[0];
    for (let c = 0; c < out.length; c++) out[c].fill(0);
    if (!this.armed || !inp || inp.length === 0) return true;
    const L = inp[0], R = inp[1] || inp[0];
    for (let i = 0; i < L.length; i++) {
      this.buf[this.n++] = 0.5 * (L[i] + R[i]);
      if (this.n === this.size) {
        this.port.postMessage(this.buf);
        this.buf = new Float32Array(this.size);
        this.n = 0;
      }
    }
    return true;
  }
}

if (typeof registerProcessor === 'function') {
  registerProcessor('mt-pitch-shifter', PitchProcessor);
  registerProcessor('mt-vocal-remover', VocalProcessor);
  registerProcessor('mt-capture', CaptureProcessor);
}
