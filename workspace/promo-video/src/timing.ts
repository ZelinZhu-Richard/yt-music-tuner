// Single source of truth for the film timeline.
// BGM-section boundaries are written in beats (music-beat-sync.md §4); the demo section follows the
// recording's own clock (clicks.json), cut on click frames.
import { DEMO_EDL, DEMO_FRAMES } from './demo-edl';

export const FPS = 30;

// Source analysis (analysis/beat_data.json). Never mix render offsets into these.
export const SOURCE_BEAT0 = 0.03722840173523895;
export const BEAT_INT = 0.4615494054741269; // 129.997 BPM
// Visual beat grid offset. 0: the render's audio delay is compensated on the AUDIO side instead (below).
export const OUTPUT_AUDIO_OFFSET_SEC = 0;
// Output audio-track delay of this pipeline (sound-design §4.6), measured 2026-11-26 on the rendered mp4:
// Remotion 4.0.484 + AAC 48 kHz + mp4. Keystroke probes and the BGM kick grid both read +1.28 f
// (2048-sample encoder priming). All audio layers are placed this much earlier.
export const OUTPUT_AUDIO_OFFSET_F = 1.28;
// BGM segments are cut with a short pre-roll so the early placement is a whole number of frames
// (3 f earlier = 1.28 f compensation + 1.72 f pre-roll) and the drop's kick attack is never trimmed.
export const BGM_LEAD_F = 3;
export const BGM_PREROLL_S = (BGM_LEAD_F - OUTPUT_AUDIO_OFFSET_F) / 30;

/** Beat n of a BGM segment that starts (on a beat) at film frame `segFrom` → film frame. */
export const segBeatF = (segFrom: number, n: number) => Math.round(segFrom + (n * BEAT_INT + OUTPUT_AUDIO_OFFSET_SEC) * FPS);

// BGM segments: files cut at exact source-beat times (public/audio/bgm/bgm-seg*.wav).
//   seg1 = source beats 48 → 66 (shots 0–2, ducks out before the b64 drop)
//   seg2 = source beats 192 → 208 (shots 6–7; b192 drop = slam 1)
//   seg3 = source beats 232 → end (shot 8; b240 final hit = slam 2)
const S1 = 0;
const s1 = (n: number) => segBeatF(S1, n);

// Hook 8 beats (user asked 3.0–3.5 s; 8 beats = 3.69 s is the nearest beat length that still reads)
const HOOK = { from: s1(0), to: s1(8) };
const BRAND = { from: s1(8), to: s1(12) };
const ESTABLISH = { from: s1(12), to: s1(16) };

const DEMO_FROM = ESTABLISH.to;
const DEMO_TO = DEMO_FROM + DEMO_FRAMES;
const S2 = DEMO_TO;
const s2 = (n: number) => segBeatF(S2, n);
const MONTAGE = { from: s2(0), to: s2(8) };
const STYLES = { from: s2(8), to: s2(16) };
const S3 = STYLES.to;
const s3 = (n: number) => segBeatF(S3, n);
const OUTRO = { from: s3(0), to: s3(16) };

const span = (r: { from: number; to: number }) => ({ from: r.from, duration: r.to - r.from });

export const SHOTS = {
  s0_hook: span(HOOK),
  s1_brand: span(BRAND),
  s2_establish: span(ESTABLISH),
  s3_steps: span({ from: DEMO_FROM + DEMO_EDL.steps.from, to: DEMO_FROM + DEMO_EDL.steps.to }),
  s4_presets: span({ from: DEMO_FROM + DEMO_EDL.presets.from, to: DEMO_FROM + DEMO_EDL.presets.to }),
  s5_karaoke: span({ from: DEMO_FROM + DEMO_EDL.karaoke.from, to: DEMO_FROM + DEMO_EDL.karaoke.to }),
  s6_montage: span(MONTAGE),
  s7_styles: span(STYLES),
  s8_outro: span(OUTRO),
};
export type ShotId = keyof typeof SHOTS;

export const BGM_SEGMENTS = [
  { id: 'seg1', src: 'audio/bgm/bgm-seg1.wav', from: S1, segFrom: S1, duration: DEMO_FROM + 30 - S1 },
  { id: 'seg2', src: 'audio/bgm/bgm-seg2.wav', from: S2, segFrom: S2, duration: S3 + 8 - S2 },
  { id: 'seg3', src: 'audio/bgm/bgm-seg3.wav', from: S3, segFrom: S3, duration: OUTRO.to - S3 },
];

// Local beat helpers for the BGM shots (frames relative to the shot start).
export const local = {
  hook: (n: number) => s1(n) - HOOK.from,
  brand: (n: number) => s1(8 + n) - BRAND.from,
  establish: (n: number) => s1(12 + n) - ESTABLISH.from,
  montage: (n: number) => s2(n) - MONTAGE.from,
  styles: (n: number) => s2(8 + n) - STYLES.from,
  outro: (n: number) => s3(n) - OUTRO.from,
};

export const SLAMS = { slam1: S2, slam2: s3(8) };
export const TOTAL = OUTRO.to;
export const DEMO = { from: DEMO_FROM, to: DEMO_TO };
