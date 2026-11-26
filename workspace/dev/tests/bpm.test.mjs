import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Load the classic content script into a sandbox with a minimal namespace.
const sandbox = { window: { MusicTuner: { modules: {}, state: { drums: { bpm: 120 } }, runtime: {} } }, console, performance };
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL('../../extension/content/bpm.js', import.meta.url), 'utf8'), sandbox);
const { detect } = sandbox.window.MusicTuner.bpmCore;

// Deterministic noise
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

function drumLoop(bpm, seconds, sr, firstBeat) {
  const x = new Float32Array(Math.round(seconds * sr));
  const beat = 60 / bpm;
  const hit = (t, amp, decay, tone) => {
    const s0 = Math.round(t * sr);
    for (let i = 0; i < sr * 0.25 && s0 + i < x.length; i++) {
      if (s0 + i < 0) continue;
      const e = Math.exp(-i / (decay * sr));
      x[s0 + i] += amp * e * (tone ? Math.sin((2 * Math.PI * tone * i) / sr) : rnd());
    }
  };
  for (let n = 0; firstBeat + n * beat < seconds; n++) {
    const t = firstBeat + n * beat;
    hit(t, 0.8, 0.05, 55);                   // kick body
    hit(t, 0.25, 0.004, 0);                  // kick click
    if (n % 2 === 1) hit(t, 0.4, 0.04, 0);   // snare (noise)
    hit(t + beat / 2, 0.15, 0.01, 0);        // offbeat hat
  }
  for (let i = 0; i < x.length; i++) x[i] += 0.02 * rnd() + 0.1 * Math.sin((2 * Math.PI * 220 * i) / sr); // pad + noise
  return x;
}

for (const [bpm, sr] of [[120, 44100], [128, 48000], [90, 44100], [174, 48000], [100.5, 48000]]) {
  test(`detects ${bpm} BPM (sr ${sr})`, () => {
    const first = 0.137;
    const r = detect(drumLoop(bpm, 8, sr, first), sr);
    assert.ok(r, 'no result');
    assert.ok(Math.abs(r.bpm - bpm) < 0.1, `got ${r.bpm}`);
    const beat = 60 / bpm;
    let d = Math.abs(((r.offset - first) % beat + beat) % beat);
    d = Math.min(d, beat - d);
    assert.ok(d < 0.025, `beat phase off by ${(d * 1000).toFixed(0)} ms`);
  });
}

test('returns null for very short input', () => {
  assert.equal(detect(new Float32Array(1000), 44100), null);
});

// Detection runs on audio captured while the video plays at `rate`; the search
// range is scaled the same way, so the song's own tempo comes back.
for (const rate of [0.5, 0.75, 1.5, 2]) {
  test(`detects a 120 BPM song played at ${rate}x`, () => {
    const sr = 48000;
    const heard = 120 * rate; // beats per real second
    const x = drumLoop(heard, Math.max(8, 8 / rate), sr, 0.05);
    const r = detect(x, sr, { min: 70 * rate, max: 180 * rate, center: 120 * rate });
    assert.ok(r, 'no result');
    assert.ok(Math.abs(r.bpm / rate - 120) < 0.3, `got ${(r.bpm / rate).toFixed(2)} at 1x`);
  });
}
