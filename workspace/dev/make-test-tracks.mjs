// Generates test media for the harness page:
//   dev/media/test-track.wav  20 s, 120 BPM: center "vocal" melody (440–587 Hz),
//                             hard-left pad (330 Hz), hard-right pluck (784 Hz),
//                             center bass (55 Hz) and drums.
//   dev/media/tone-440.wav    10 s, 440 Hz sine in the center.
import { writeFileSync, mkdirSync } from 'node:fs';

const SR = 44100;
function wav(L, R) {
  const n = L.length, buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4);
  }
  return buf;
}
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

const dir = new URL('./media/', import.meta.url);
mkdirSync(dir, { recursive: true });

{
  const sec = 20, n = SR * sec, L = new Float32Array(n), R = new Float32Array(n);
  const bpm = 120, beat = 60 / bpm;
  const melody = [440, 494, 523, 587, 523, 494, 440, 392];
  let vph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const b = Math.floor(t / beat);
    const f = melody[b % melody.length] * (1 + 0.004 * Math.sin(2 * Math.PI * 5.5 * t));
    vph += (2 * Math.PI * f) / SR;
    const inBeat = (t % beat) / beat;
    const venv = Math.min(1, inBeat * 20) * (inBeat < 0.9 ? 1 : (1 - inBeat) * 10);
    const vocal = 0.16 * venv * (Math.sin(vph) + 0.4 * Math.sin(2 * vph) + 0.2 * Math.sin(3 * vph));
    const pad = 0.12 * (Math.sin(2 * Math.PI * 330 * t) + 0.3 * Math.sin(2 * Math.PI * 660 * t));
    const pl = (t % (beat / 2)) / (beat / 2);
    const pluck = 0.14 * Math.exp(-pl * 6) * Math.sin(2 * Math.PI * 784 * t);
    const bass = 0.18 * Math.sin(2 * Math.PI * 55 * t);
    L[i] = vocal + pad + bass;
    R[i] = vocal + pluck + bass;
  }
  const hit = (t0, amp, decay, tone) => {
    const s0 = Math.round(t0 * SR);
    for (let i = 0; i < SR * 0.3 && s0 + i < n; i++) {
      const e = Math.exp(-i / (decay * SR));
      const ph = tone ? 2 * Math.PI * tone * (1 + 2 * Math.exp(-i / (0.02 * SR))) * i / SR : 0;
      const s = amp * e * (tone ? Math.sin(ph) : rnd());
      L[s0 + i] += s; R[s0 + i] += s;
    }
  };
  for (let k = 0; k * beat < sec; k++) {
    hit(k * beat, 0.45, 0.07, 50);
    hit(k * beat, 0.12, 0.004, 0);
    if (k % 2) hit(k * beat, 0.18, 0.05, 0);
    hit(k * beat + beat / 2, 0.05, 0.012, 0);
  }
  writeFileSync(new URL('test-track.wav', dir), wav(L, R));
}
{
  const n = SR * 10, x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = 0.4 * Math.sin((2 * Math.PI * 440 * i) / SR);
  writeFileSync(new URL('tone-440.wav', dir), wav(x, x));
}
console.log('wrote test media to', dir.pathname);
