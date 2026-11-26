// Bundled by esbuild into out/dump.mjs; writes out/probes.json for analysis/post_render_check.py.
import { writeFileSync } from 'node:fs';
import { SFX, PEAK_S } from '../src/audio/sfx';
import { SHOTS, SLAMS, BEAT_INT, FPS, TOTAL, segBeatF } from '../src/timing';

const sfx = SFX.filter((c) => /hook-key|click-|hook-select|establish|outro-mark/.test(c.id) && !c.playbackRate)
  .map((c) => ({ id: c.id, from: c.from, src: c.src, peakS: PEAK_S[c.src.split('/').pop()!] }));
// BGM-section cut / beat frames: montage + styles beats (seg2), outro beats (seg3), brand/hook boundaries (seg1)
const cuts: number[] = [];
const s2 = SHOTS.s6_montage.from;
for (let n = 0; n < 16; n++) cuts.push(segBeatF(s2, n));
for (let n = 0; n <= 8; n++) cuts.push(segBeatF(SHOTS.s8_outro.from, n));
cuts.push(SHOTS.s1_brand.from, SHOTS.s2_establish.from);
const sec = (k: keyof typeof SHOTS) => [SHOTS[k].from, SHOTS[k].from + SHOTS[k].duration];
writeFileSync('out/probes.json', JSON.stringify({
  sfx, cuts, slams: SLAMS, beatInt: BEAT_INT, fps: FPS, total: TOTAL,
  sections: {
    'hook+brand+establish': [0, SHOTS.s3_steps.from], steps: sec('s3_steps'), presets: sec('s4_presets'), karaoke: sec('s5_karaoke'),
    'montage+styles': [SHOTS.s6_montage.from, SHOTS.s8_outro.from], outro: sec('s8_outro'),
  },
}, null, 1));
console.log('probes written', sfx.length, 'sfx probes', cuts.length, 'cuts');
