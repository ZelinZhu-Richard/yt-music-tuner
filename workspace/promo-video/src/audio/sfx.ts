// Central SFX table (sound-design §4): { from, src, volume, durationInFrames }.
// Every `from` = target peak frame − source peak lag − output audio offset (§4.6), derived from SHOTS,
// beat helpers and click frames — never bare absolute frames.
import { CLICKS } from '../capture-data';
import { DEMO_CLIPS } from '../demo-edl';
import { DEMO, OUTPUT_AUDIO_OFFSET_F, SHOTS, SLAMS, local } from '../timing';
import { hookKeyEvents } from '../scenes/Hook';


// Energy-peak lag of each file in seconds (public/audio/sfx/audio-manifest.json, 10 ms RMS peak).
const PEAK_S: Record<string, number> = {
  'fs-378085.mp3': 0.105, // mechanical key hard
  'fs-570754.mp3': 0.105, // keyboard press down
  'fs-687107.mp3': 0.145, // mouse fast click
  'fs-761665.mp3': 0.095, // pencil scribble (strike-through)
  'fs-67040.mp3': 0.025, // newspaper slap (sticker lands)
  'fs-405553.mp3': 0.295, // whoosh (seam)
  'fs-368360.mp3': 0.055, // short whoosh (swatch flip)
  'fs-685256.mp3': 2.745, // riser (peak = top of the rise)
  'fs-755056.mp3': 0.245, // impact (slams)
  'fs-339437.mp3': 0.035, // sub bass hit (slam layer)
  'fs-511485.mp3': 0.005, // sparkle (outro tail)
  'fs-733264.mp3': 0.015, // bubble pop (badges, ghost pills)
  'fs-651514.mp3': 0.185, // paper flick (swatch card flip)
};

export type SfxCue = { id: string; from: number; src: string; volume: number; durationInFrames?: number; playbackRate?: number; startFrom?: number };

const cue = (id: string, peakF: number, file: string, volume: number, extra: Partial<SfxCue> = {}): SfxCue => ({
  id,
  from: Math.round(peakF - PEAK_S[file] * 30 - OUTPUT_AUDIO_OFFSET_F),
  src: `audio/sfx/${file}`,
  volume,
  ...extra,
});

const cues: SfxCue[] = [];

// ---- hook: keystrokes (two samples alternating, backspace pitched lower), ghost pops, strikes, snap
{
  const H = SHOTS.s0_hook.from;
  let k = 0;
  for (const e of hookKeyEvents()) {
    const at = H + e.frame;
    if (e.kind === 'type') cues.push(cue(`hook-key-${k++}`, at, k % 2 ? 'fs-378085.mp3' : 'fs-570754.mp3', k % 2 ? 0.22 : 0.62, { durationInFrames: 8 }));
    if (e.kind === 'backspace') cues.push(cue(`hook-bksp-${k++}`, at, 'fs-570754.mp3', 0.26, { durationInFrames: 8, playbackRate: 0.85 }));
    if (e.kind === 'select') cues.push(cue('hook-select', at, 'fs-687107.mp3', 0.3, { durationInFrames: 8 }));
    if (e.kind === 'snap') {
      cues.push(cue('hook-snap', at + 3, 'fs-67040.mp3', 0.3));
      cues.push(cue('hook-snap-pop', at + 1, 'fs-733264.mp3', 0.22));
    }
  }
  // ghost "bad result" pills (Hook.tsx makePlan: g1 pops f12/13, strike f22; g2 pops f45/46, strike f55)
  for (const [pop, strike] of [[12, 22], [45, 55]]) {
    cues.push(cue(`hook-ghost-${pop}`, H + pop, 'fs-733264.mp3', 0.14, { durationInFrames: 8 }));
    cues.push(cue(`hook-ghost-${pop}b`, H + pop + 1, 'fs-733264.mp3', 0.1, { durationInFrames: 8 }));
    cues.push(cue(`hook-strike-${strike}`, H + strike + 1, 'fs-761665.mp3', 3.5, { durationInFrames: 14 })); // file peak -20.5 dB
  }
}

// ---- brand open: soft sticker taps on a few letter first-contacts (f10..17, Brand.tsx T_FALL 10 +
// stagger 0..7), alternating samples with falling volume so 10 letters don't machine-gun.
{
  const B = SHOTS.s1_brand.from;
  [10, 12, 14, 16].forEach((f, i) => cues.push(cue(`brand-tap-${i}`, B + f, i % 2 ? 'fs-570754.mp3' : 'fs-67040.mp3', 0.22 - i * 0.03, { durationInFrames: 10 })));
}

// ---- establish: player card slaps down on beat 2, panel sticker lands on beat 3 (Establish.tsx)
cues.push(cue('establish-player-slap', SHOTS.s2_establish.from + local.establish(2), 'fs-67040.mp3', 0.3));
cues.push(cue('establish-panel-land', SHOTS.s2_establish.from + local.establish(3), 'fs-733264.mp3', 0.2));

// ---- hand-off into the demo: riser peaks on the first demo frame
cues.push(cue('riser-into-demo', DEMO.from, 'fs-685256.mp3', 0.35));

// ---- demo clicks: real mouse foley on the frame the button lights up -------------------------
CLICKS.forEach((c, i) => {
  const at = DEMO.from + c.demoF;
  cues.push(cue(`click-${i}-${c.label}`, at, 'fs-687107.mp3', c.focus === 'quick' ? 0.8 : 1.15));
  if (c.demoF2 != null) cues.push(cue(`click-${i}-b`, DEMO.from + c.demoF2, 'fs-687107.mp3', 0.95));
});

// ---- take seams (A→B1, B1→B2, B2→C): one short whoosh straddling the cut ----------------------
DEMO_CLIPS.slice(1).forEach((c) => cues.push(cue(`seam-${c.take}`, DEMO.from + c.from, 'fs-405553.mp3', 0.3)));

// ---- BGM returns: riser into slam 1, impact + sub on slam 1 -----------------------------------
// only the last ~1.2 s of the riser: the karaoke "vocals removed" listening window must stay clean
{
  const c = cue('riser-into-slam1', SLAMS.slam1, 'fs-685256.mp3', 0.28);
  const skip = 46;
  cues.push({ ...c, from: c.from + skip, startFrom: skip });
}
cues.push(cue('impact-slam1', SLAMS.slam1, 'fs-755056.mp3', 0.22)); // trimmed: kick + impact + sub coincide exactly after offset compensation (peak was -0.2 dBTP)
cues.push(cue('sub-slam1', SLAMS.slam1, 'fs-339437.mp3', 0.16));

// ---- montage: a sticker slap per card on beats 0-3, a pop per badge on beats 4-7 ---------------
for (let n = 0; n < 4; n++) cues.push(cue(`montage-card-${n}`, SHOTS.s6_montage.from + local.montage(n) + 2, 'fs-67040.mp3', 0.32 - n * 0.03));
for (let n = 4; n < 8; n++) cues.push(cue(`montage-badge-${n}`, SHOTS.s6_montage.from + local.montage(n) + 2, 'fs-733264.mp3', 0.3 - (n - 4) * 0.03));

// ---- 15 styles: swatch card flips, alternating samples, decreasing volume (no machine-gun) ------
// final review A6: the paper flick (file peak -19.8 dB) was inaudible under the BGM at 0.5 → ~+12 dB
for (let n = 1; n <= 5; n++) {
  const file = n % 2 ? 'fs-651514.mp3' : 'fs-368360.mp3';
  cues.push(cue(`styles-flip-${n}`, SHOTS.s7_styles.from + local.styles(n), file, n % 2 ? 2.0 - n * 0.12 : 0.22 - n * 0.01));
}

// ---- outro: light slap when the mark lands (outro beat 5, Outro.tsx card t0.28), impact + sub on slam 2, sparkle tail
cues.push(cue('outro-mark-land', SHOTS.s8_outro.from + local.outro(5), 'fs-67040.mp3', 0.28));
cues.push(cue('impact-slam2', SLAMS.slam2, 'fs-755056.mp3', 0.32));
cues.push(cue('sub-slam2', SLAMS.slam2, 'fs-339437.mp3', 0.32));
cues.push(cue('sparkle-outro', SLAMS.slam2 + 6, 'fs-511485.mp3', 3.0)); // file peak -24.9 dB

export const SFX: SfxCue[] = cues;
export { cue as sfxCue, PEAK_S };
