import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FFT, PitchShifter, VocalRemover } from '../../extension/worklets/mt-processors.js';

const SR = 48000;

function sine(freq, n, amp = 0.5, sr = SR) {
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = amp * Math.sin((2 * Math.PI * freq * i) / sr);
  return x;
}

// Run a stereo signal through an StftEngine in 128-sample render quanta.
function run(dsp, L, R) {
  const n = L.length;
  const oL = new Float32Array(n), oR = new Float32Array(n);
  for (let i = 0; i < n; i += 128) {
    const m = Math.min(128, n - i);
    dsp.processBlock([L.subarray(i, i + m), R.subarray(i, i + m)], [oL.subarray(i, i + m), oR.subarray(i, i + m)], m);
  }
  return [oL, oR];
}

function rms(x, from = 0, to = x.length) {
  let s = 0;
  for (let i = from; i < to; i++) s += x[i] * x[i];
  return Math.sqrt(s / (to - from));
}

// Dominant frequency via a large FFT and parabolic interpolation.
function peakFreq(x, sr = SR) {
  const N = 16384;
  const fft = new FFT(N);
  const re = new Float64Array(N), im = new Float64Array(N);
  const off = x.length - N;
  for (let i = 0; i < N; i++) re[i] = x[off + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  fft.transform(re, im);
  let best = 1, bv = 0;
  const mag = (k) => Math.hypot(re[k], im[k]);
  for (let k = 1; k < N / 2 - 1; k++) { const v = mag(k); if (v > bv) { bv = v; best = k; } }
  const a = Math.log(mag(best - 1) + 1e-12), b = Math.log(mag(best) + 1e-12), c = Math.log(mag(best + 1) + 1e-12);
  const d = (0.5 * (a - c)) / (a - 2 * b + c);
  return ((best + d) * sr) / N;
}

// Magnitude of one frequency (Goertzel-style correlation) over the tail.
function toneLevel(x, freq, sr = SR, len = 16384) {
  const off = x.length - len;
  let s = 0, c = 0;
  for (let i = 0; i < len; i++) {
    const ph = (2 * Math.PI * freq * (off + i)) / sr;
    s += x[off + i] * Math.sin(ph);
    c += x[off + i] * Math.cos(ph);
  }
  return (2 * Math.hypot(s, c)) / len;
}

test('FFT forward + inverse round-trips', () => {
  const N = 1024;
  const fft = new FFT(N);
  const re = new Float64Array(N), im = new Float64Array(N);
  const orig = new Float64Array(N);
  for (let i = 0; i < N; i++) orig[i] = re[i] = Math.sin(i * 0.37) + 0.3 * Math.cos(i * 1.9);
  fft.transform(re, im);
  fft.transform(re, im, true);
  for (let i = 0; i < N; i++) assert.ok(Math.abs(re[i] - orig[i]) < 1e-9);
});

test('pitch shifter at ratio 1 passes audio through unchanged (zero latency idle)', () => {
  const ps = new PitchShifter();
  ps.setRatio(1);
  const x = sine(440, 8192);
  const [o] = run(ps, x, x);
  for (let i = 0; i < x.length; i++) assert.equal(o[i], x[i]);
});

for (const st of [12, 7, 3, -5, -12]) {
  test(`pitch shifter moves 440 Hz by ${st} semitones`, () => {
    const ps = new PitchShifter();
    ps.setRatio(Math.pow(2, st / 12));
    const x = sine(440, SR * 2);
    const [o] = run(ps, x, x);
    const f = peakFreq(o);
    const want = 440 * Math.pow(2, st / 12);
    assert.ok(Math.abs(f - want) / want < 0.01, `got ${f.toFixed(1)} Hz, want ${want.toFixed(1)} Hz`);
    // level roughly preserved
    const ratio = rms(o, o.length - 16384) / rms(x, x.length - 16384);
    assert.ok(ratio > 0.6 && ratio < 1.4, `level ratio ${ratio.toFixed(2)}`);
  });
}

test('STFT reconstruction is transparent when processing with identity', () => {
  // VocalRemover with a band that excludes everything = identity processing
  const vr = new VocalRemover({ sampleRate: SR });
  vr.setParams({ on: true, low: 20000, high: 20000 });
  const L = sine(440, SR), R = sine(660, SR);
  const [oL, oR] = run(vr, L, R);
  const lat = vr.latency;
  let err = 0;
  for (let i = SR / 2; i < SR; i++) err = Math.max(err, Math.abs(oL[i] - L[i - lat]), Math.abs(oR[i] - R[i - lat]));
  assert.ok(err < 1e-4, `max error ${err}`);
});

test('vocal remover removes a center tone and keeps hard-panned tones', () => {
  const n = SR * 2;
  const vocal = sine(440, n, 0.4);   // center
  const left = sine(660, n, 0.3);    // hard left
  const right = sine(990, n, 0.3);   // hard right
  const bass = sine(60, n, 0.3);     // center, below the vocal band
  const L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) { L[i] = vocal[i] + left[i] + bass[i]; R[i] = vocal[i] + right[i] + bass[i]; }
  const vr = new VocalRemover({ sampleRate: SR });
  vr.setParams({ on: true, vocal: 0, strength: 0.6, low: 150, high: 7000 });
  const [oL, oR] = run(vr, L, R);
  const vIn = toneLevel(L, 440), vOut = toneLevel(oL, 440);
  const db = 20 * Math.log10(vOut / vIn);
  assert.ok(db < -20, `center tone only reduced ${db.toFixed(1)} dB`);
  assert.ok(toneLevel(oL, 660) / toneLevel(L, 660) > 0.9, 'left tone kept');
  assert.ok(toneLevel(oR, 990) / toneLevel(R, 990) > 0.9, 'right tone kept');
  assert.ok(toneLevel(oL, 60) / toneLevel(L, 60) > 0.9, 'centered bass kept');
});

test('vocal level 100% keeps the vocal; isolate keeps only the center', () => {
  const n = SR * 2;
  const L = new Float32Array(n), R = new Float32Array(n);
  const v = sine(440, n, 0.4), g = sine(660, n, 0.3);
  for (let i = 0; i < n; i++) { L[i] = v[i] + g[i]; R[i] = v[i]; }
  const keep = new VocalRemover({ sampleRate: SR });
  keep.setParams({ on: true, vocal: 1 });
  const [kL] = run(keep, L, R);
  assert.ok(toneLevel(kL, 440) / toneLevel(L, 440) > 0.9);

  const iso = new VocalRemover({ sampleRate: SR });
  iso.setParams({ on: true, isolate: true });
  const [iL] = run(iso, L, R);
  assert.ok(toneLevel(iL, 660) / toneLevel(L, 660) < 0.1, 'side tone removed in isolate mode');
  assert.ok(toneLevel(iL, 440) / toneLevel(L, 440) > 0.6, 'center tone kept in isolate mode');
});

test('turning a processor off fades back to direct passthrough', () => {
  const ps = new PitchShifter();
  ps.setRatio(2);
  const x = sine(440, SR);
  run(ps, x, x);
  assert.equal(ps.state, 'on');
  ps.setRatio(1);
  const [o] = run(ps, x, x);
  assert.equal(ps.state, 'idle');
  for (let i = 2048; i < x.length; i++) assert.equal(o[i], x[i]);
});

test('pitch shifter moves every note of a chord (+5 semitones)', () => {
  const ps = new PitchShifter();
  const r = Math.pow(2, 5 / 12);
  ps.setRatio(r);
  const n = SR * 2;
  const x = new Float32Array(n);
  const a = sine(330, n, 0.3), b = sine(523.25, n, 0.3);
  for (let i = 0; i < n; i++) x[i] = a[i] + b[i];
  const [o] = run(ps, x, x);
  for (const f of [330, 523.25]) {
    const moved = toneLevel(o, f * r) / toneLevel(x, f);
    const left = toneLevel(o, f) / toneLevel(x, f);
    assert.ok(moved > 0.7, `${f} Hz moved level ${moved.toFixed(2)}`);
    assert.ok(left < 0.1, `${f} Hz residue ${left.toFixed(2)}`);
  }
});
