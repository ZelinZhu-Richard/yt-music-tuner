// "sound on" pill (Steps only): a small accent sticker with a speaker glyph, next to the recipe
// sticker on the desk margin above the player, for the first ~1.5 s of the demo. It slaps on with
// the playful curve, its sound waves pulse with the real capture level, then it pops away.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE, FONT, clamp01, mix, ramp } from '../tokens';
import { type ShotKey, demoFrame, featureAt } from './layout';

export const SOUND_ON_DEFAULTS = {
  x: 510,
  y: 74,
  text: 'sound on',
  fontSize: 34,
  fill: C.accent,
  ink: C.white,
  tilt: 2,
  in: 3,
  inDur: 10,
  popAt: 43, // ≈1.5 s
  popDur: 9,
};
export type SoundOnProps = { shot: ShotKey } & Partial<typeof SOUND_ON_DEFAULTS>;

export const SoundOn: React.FC<SoundOnProps> = ({ shot, ...props }) => {
  const o = { ...SOUND_ON_DEFAULTS, ...props };
  const f = useCurrentFrame();
  if (shot !== 'steps') return null;
  if (f < o.in || f >= o.popAt + o.popDur) return null;
  const d = demoFrame(shot, f);

  const land = ramp(f, o.in, o.inDur, EASE.slap);
  // pop: a quick swell, then shrink away
  const swell = ramp(f, o.popAt, 3, EASE.out);
  const shrink = ramp(f, o.popAt + 3, o.popDur - 3, EASE.exit);
  const scale = mix(0.3, 1, land) * (1 + 0.1 * swell) * (1 - shrink);
  const rot = mix(-6, o.tilt, land);
  const lv = clamp01(featureAt(d, 'level') / 1.1);
  const w1 = 0.45 + 0.55 * clamp01(lv * 1.6);
  const w2 = 0.25 + 0.75 * clamp01((lv - 0.15) * 1.8);

  const p = { fill: 'none', stroke: o.ink, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <div
      style={{
        position: 'absolute', left: o.x, top: o.y, transformOrigin: '20% 50%',
        transform: `rotate(${rot.toFixed(3)}deg) scale(${scale.toFixed(4)})`,
        opacity: clamp01((f - o.in) / 3) * (1 - clamp01((shrink - 0.7) / 0.3)),
        display: 'inline-flex', alignItems: 'center', gap: 12,
        padding: `10px 26px 12px 18px`, borderRadius: 999, background: o.fill,
        boxShadow: '0 0 0 5px #fff, 0 6px 14px 5px rgba(0,0,0,.14)',
        fontFamily: FONT, fontWeight: 800, fontSize: o.fontSize, lineHeight: 1, color: o.ink,
        textTransform: 'lowercase', whiteSpace: 'nowrap', letterSpacing: '-0.01em',
      }}
    >
      <svg width={38} height={38} viewBox="0 0 24 24" style={{ display: 'block' }}>
        <path d="M3.5 9.5h3.5L11.5 6v12L7 14.5H3.5z" {...p} fill={o.ink} />
        <path d="M15 9a4 4 0 0 1 0 6" {...p} opacity={w1} />
        <path d="M18 6.5a7.5 7.5 0 0 1 0 11" {...p} opacity={w2} />
      </svg>
      {o.text}
    </div>
  );
};
