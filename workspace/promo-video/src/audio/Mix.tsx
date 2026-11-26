// Central audio mix: demo tab-capture audio (per-piece loudness gains, crossfaded take seams) and the
// BGM segments. Gains come from src/mix.json (capture/measure_loudness.py).
import { Audio, Sequence, interpolate, staticFile } from 'remotion';
import MIX from '../mix.json';
import { DEMO_CLIPS } from '../demo-edl';
import { BGM_LEAD_F, BGM_SEGMENTS, DEMO, OUTPUT_AUDIO_OFFSET_F } from '../timing';

const db = (g: number) => Math.pow(10, g / 20);
const XF = 4; // half of the 8-frame crossfade at a take seam
const RAMP = 6; // gain ramp at a click boundary inside a take

type Piece = { take: string; from: number; to: number; gainDb: number };
const PIECES = MIX.pieces as Piece[];

/** Gain (linear) for a take-local frame, ramped across click boundaries. */
const pieceGain = (take: string, f: number) => {
  const ps = PIECES.filter((p) => p.take === take);
  const i = ps.findIndex((p) => f < p.to);
  const cur = ps[i < 0 ? ps.length - 1 : i];
  // The ramp finishes ON the click frame (leading), so a louder setting never starts at the old gain.
  const next = ps[(i < 0 ? ps.length - 1 : i) + 1];
  if (next && f > next.from - RAMP) {
    return db(interpolate(f, [next.from - RAMP, next.from], [cur.gainDb, next.gainDb], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  }
  return db(cur.gainDb);
};

// Equal-power crossfade weights
const fadeIn = (t: number) => Math.sin((Math.PI / 2) * Math.min(1, Math.max(0, t)));
const fadeOut = (t: number) => Math.cos((Math.PI / 2) * Math.min(1, Math.max(0, t)));

export const DEMO_AUDIO = DEMO_CLIPS.map((c, i) => {
  const first = i === 0, last = i === DEMO_CLIPS.length - 1;
  const len = c.to - c.from;
  // placed round(OUTPUT_AUDIO_OFFSET_F) = 1 f early: the capture's own A/V sync survives the render's AAC delay (0.28 f residual)
  return { ...c, start: DEMO.from + c.from - XF - Math.round(OUTPUT_AUDIO_OFFSET_F), duration: len + 2 * XF, srcStart: c.srcFrom - XF, first, last };
});

export const DemoAudio: React.FC = () => (
  <>
    {DEMO_AUDIO.map((c) => (
      <Sequence key={c.take} name={`audio-${c.take}`} from={c.start} durationInFrames={c.duration}>
        <Audio
          src={staticFile(`capture/${c.take}.wav`)}
          startFrom={c.srcStart}
          volume={(f) => {
            const len = c.duration;
            const g = pieceGain(c.take, c.srcStart + f);
            // head: crossfade in over the 8 f straddling the seam (the demo's first clip fades in quickly)
            const head = c.first ? fadeIn((f - XF) / 6) : fadeIn(f / (2 * XF));
            // tail: crossfade out; the demo's last clip fades over 6 f into the montage drop
            const tail = c.last ? fadeOut((f - (len - XF - 6)) / 6) : fadeOut((f - (len - 2 * XF)) / (2 * XF));
            return g * head * tail;
          }}
        />
      </Sequence>
    ))}
  </>
);

const BGM_GAIN = db((MIX.bgm as Record<string, { gainDb: number }>)['bgm-seg2'].gainDb);
// Per-segment trims after the first mix measurement (section loudness within ±1.5 LU of -16 LUFS):
// seg1 is the track's quieter build (-20.7 LUFS in the first mix) → +3.5 dB; seg3 decays → +0.3 dB (keeps -1 dBTP headroom).
const TRIM: Record<string, number> = { seg1: db(3.5), seg2: 1, seg3: db(0.3) };

export const BgmAudio: React.FC = () => (
  <>
    {BGM_SEGMENTS.map((s) => (
      // BGM_LEAD_F early + the file's pre-roll: the beat is HEARD on its film frame after the render's AAC delay
      <Sequence key={s.id} name={`bgm-${s.id}`} from={s.from - BGM_LEAD_F} durationInFrames={s.duration + BGM_LEAD_F}>
        <Audio
          src={staticFile(s.src)}
          volume={(f0) => {
            const f = f0 - BGM_LEAD_F; // frames since the segment's film start
            const abs = s.from + f;
            if (s.id === 'seg1') {
              // duck out over the beat before the demo (the source's b64 drop lands on DEMO.from, unused)
              return BGM_GAIN * TRIM.seg1 * interpolate(abs, [0, 1.5], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) * interpolate(abs, [DEMO.from - 14, DEMO.from - 2], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            }
            if (s.id === 'seg2') {
              // 8 f crossfade into seg3 at the shot 7 → 8 seam
              const end = s.from + s.duration;
              return BGM_GAIN * TRIM.seg2 * fadeOut((abs - (end - 8)) / 8);
            }
            // seg3: fade in across the splice, natural decay, 10 f fade at the very end
            const end = s.from + s.duration;
            return BGM_GAIN * TRIM.seg3 * fadeIn((f + BGM_LEAD_F) / (8 + BGM_LEAD_F)) * interpolate(abs, [end - 10, end], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          }}
        />
      </Sequence>
    ))}
  </>
);
