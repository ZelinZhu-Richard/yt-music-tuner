// "now playing: [preset]" (Presets only), pill-slot-cycle grammar in the caption zone.
// The stem sticker is anchored by its left edge and never moves; the slot pill rolls to the new
// preset on each preset click frame (same frame as the ripple and the recipe roll): incoming from
// below (EASE.snappy 8 f, rotateX -38° → 0, origin top), outgoing up and away (EASE.exit 7 f,
// 0 → 34°, origin bottom), perspective 1400, Y-only velocity blur (≤14 in / ≤12 out), hidden
// placeholder of the incoming pill sets the slot width, each pill's label has a min-width of the
// longest name ("slowed + reverb") so all pills match and "lo-fi" does not collapse. The pill fill is the preset's vibe pastel.
// Swaps never overshoot; the playful slap is only on the stem sticker's own entrance.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE, FONT, VIBE, clamp01, mix, ramp } from '../tokens';
import { DEMO_CLIPS, DEMO_EDL } from '../demo-edl';
import { PRESET_NAMES, type ShotKey, clicksOf } from './layout';

type PresetKey = 'nightcore' | 'slowed' | 'lofi' | 'bass' | 'original';
const IS_PRESET = (p: string | null): p is PresetKey => p === 'nightcore' || p === 'slowed' || p === 'lofi' || p === 'bass';

export const NOW_PLAYING_DEFAULTS = {
  x: 84,
  cy: 910, // vertical centre; straddles the player card's bottom edge (y 893)
  stem: 'now playing:',
  stemSize: 56, // Q11: caption-zone text >= 56 px
  labelSize: 56,
  gap: 16,
  tilt: -1,
  intro: 12, // stem enters this many frames before the first preset click
  swap: 8,
  inTravel: 108, // pill ≈80 px tall: card travel 120/130 scaled by pill height (never under 80)
  outTravel: 117,
  minLabel: 'slowed + reverb', // longest preset name: every pill has the same width, so a wider outgoing pill never peeks out behind the incoming one
  names: { ...PRESET_NAMES, original: 'original' } as Record<string, string>,
  colors: { nightcore: VIBE.nightcore, slowed: VIBE.slowed, lofi: VIBE.lofi, bass: VIBE.bass, original: VIBE.tune } as Record<PresetKey, string>,
  ink: C.ink,
  accent: C.accent,
};
export type NowPlayingProps = { shot: ShotKey } & Partial<typeof NOW_PLAYING_DEFAULTS>;

const SHADOW_INK = '10,20,40';
const softShadow = (e: number) =>
  `0 ${(0.5 + e * 0.06).toFixed(2)}px ${(1 + e * 0.18).toFixed(2)}px rgba(${SHADOW_INK},${(0.12 / (1 + e / 24)).toFixed(3)}), ` +
  `0 ${(e * 0.55).toFixed(2)}px ${(e * 1.3).toFixed(2)}px ${(-e * 0.22).toFixed(2)}px rgba(${SHADOW_INK},${(0.08 + (Math.min(e, 64) / 64) * 0.22).toFixed(3)})`;

const Glyph: React.FC<{ k: PresetKey; color: string }> = ({ k, color }) => {
  const p = { fill: 'none', stroke: color, strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg width={32} height={32} viewBox="0 0 24 24" style={{ display: 'block' }}>
      {k === 'nightcore' && (
        <>
          <circle cx="12" cy="12" r="8.5" {...p} />
          <circle cx="12" cy="12" r="2.6" {...p} />
          <path d="M12 3.5a8.5 8.5 0 0 1 7.4 4.3" {...p} />
        </>
      )}
      {k === 'slowed' && <path d="M19.5 14.6A8 8 0 1 1 9.4 4.5a6.3 6.3 0 0 0 10.1 10.1z" {...p} />}
      {k === 'lofi' && (
        <>
          <rect x="3" y="6" width="18" height="12.5" rx="2.2" {...p} />
          <circle cx="8.6" cy="11.4" r="1.8" {...p} />
          <circle cx="15.4" cy="11.4" r="1.8" {...p} />
          <path d="M7.2 18.5l1.6-3h6.4l1.6 3" {...p} />
        </>
      )}
      {k === 'bass' && (
        <>
          <rect x="5.5" y="3" width="13" height="18" rx="2.4" {...p} />
          <circle cx="12" cy="14.4" r="3.6" {...p} />
          <circle cx="12" cy="7.4" r="1.3" {...p} />
        </>
      )}
    </svg>
  );
};

const Pill: React.FC<{ k: PresetKey; o: typeof NOW_PLAYING_DEFAULTS; lift?: number; style?: React.CSSProperties }> = ({ k, o, lift = 0, style }) => (
  <div
    style={{
      display: 'inline-flex', alignItems: 'center', gap: 14, padding: '12px 30px 12px 12px', borderRadius: 999,
      background: o.colors[k], whiteSpace: 'nowrap',
      boxShadow: `inset 0 1px 0 rgba(255,255,255,0.95), 0 0 0 5px #fff, ${softShadow(6 + lift * 30)}`,
      fontFamily: FONT, fontWeight: 800, fontSize: o.labelSize, lineHeight: 1, letterSpacing: '-0.015em', color: o.ink, textTransform: 'lowercase',
      ...style,
    }}
  >
    <span
      style={{
        width: 56, height: 56, borderRadius: 16, background: '#fff', boxShadow: 'inset 0 0 0 1.5px rgba(15,107,219,0.14)',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}
    >
      <Glyph k={k} color={o.accent} />
    </span>
    <span style={{ display: 'inline-grid', paddingBottom: 3 }}>
      <span style={{ gridArea: '1 / 1', visibility: 'hidden' }}>{o.minLabel}</span>
      <span style={{ gridArea: '1 / 1' }}>{o.names[k] ?? k}</span>
    </span>
  </div>
);

const VBlur: React.FC<{ id: string; std: number }> = ({ id, std }) => (
  <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden>
    <filter id={id} x="-10%" y="-60%" width="120%" height="220%">
      <feGaussianBlur stdDeviation={`0 ${std.toFixed(2)}`} />
    </filter>
  </svg>
);

export const NowPlaying: React.FC<NowPlayingProps> = ({ shot, ...props }) => {
  const o = { ...NOW_PLAYING_DEFAULTS, ...props };
  const f = useCurrentFrame();
  if (shot !== 'presets') return null;
  const base = DEMO_EDL[shot].from;
  const events = clicksOf(shot)
    .filter((c) => IS_PRESET(c.state.preset))
    .map((c) => ({ f: c.demoF - base, k: c.state.preset as PresetKey }));
  // A take seam inside the shot resets the sound (each take starts from the original): roll the slot to
  // "original" on the seam frame so it never names an effect the viewer is not hearing (final review B2).
  for (const c of DEMO_CLIPS) if (c.shot === shot && c.from > base) events.push({ f: c.from - base, k: 'original' });
  events.sort((a, b) => a.f - b.f);
  if (!events.length) return null;

  const introFrom = events[0].f - o.intro;
  if (f < introFrom) return null;
  const stemT = ramp(f, introFrom, o.intro, EASE.out);
  const slapT = ramp(f, introFrom, o.intro, EASE.slap);

  // slot
  let idx = -1;
  for (let i = 0; i < events.length; i++) if (f >= events[i].f) idx = i;
  let slot: React.ReactNode = null;
  if (idx >= 0) {
    const bf = f - events[idx].f;
    const inYAt = (x: number) => mix(o.inTravel, 0, ramp(x, 0, o.swap, EASE.snappy));
    const outYAt = (x: number) => mix(0, -o.outTravel, ramp(x, 0, o.swap - 1, EASE.exit));
    const inT = ramp(bf, 0, o.swap, EASE.snappy);
    const inY = inYAt(bf);
    const inBlur = Math.min(14, Math.abs(inYAt(bf + 0.5) - inYAt(bf - 0.5)) * 0.55);
    const outT = ramp(bf, 0, o.swap - 1, EASE.exit);
    const outY = outYAt(bf);
    const outBlur = Math.min(12, Math.abs(outYAt(bf + 0.5) - outYAt(bf - 0.5)) * 0.45);
    const incoming = events[idx].k;
    const outgoing = idx > 0 ? events[idx - 1].k : null;
    slot = (
      <div style={{ position: 'relative', display: 'inline-block', perspective: 1400 }}>
        <VBlur id="np-in" std={inBlur} />
        <VBlur id="np-out" std={outBlur} />
        <Pill k={incoming} o={o} style={{ visibility: 'hidden' }} />
        {outgoing && outT < 1 ? (
          <div
            style={{
              position: 'absolute', left: 0, top: 0, transformOrigin: '50% 100%',
              transform: `translateY(${outY.toFixed(2)}px) rotateX(${(34 * outT).toFixed(2)}deg) scale(${mix(1, 0.94, outT).toFixed(4)})`,
              opacity: 1 - outT, filter: outBlur > 0.3 ? 'url(#np-out)' : undefined,
            }}
          >
            <Pill k={outgoing} o={o} lift={outT} />
          </div>
        ) : null}
        <div
          style={{
            position: 'absolute', left: 0, top: 0, transformOrigin: '50% 0%',
            // at rest: no transform at all (a resting 3D transform re-rasterises with a 0.5 px wobble)
            transform: inT >= 1 ? 'none' : `translateY(${inY.toFixed(2)}px) rotateX(${(-38 * (1 - inT)).toFixed(2)}deg) scale(${mix(0.94, 1, inT).toFixed(4)})`,
            opacity: idx === 0 ? inT : Math.min(1, inT * 1.6), filter: inBlur > 0.3 ? 'url(#np-in)' : undefined,
          }}
        >
          <Pill k={incoming} o={o} lift={1 - inT} />
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'absolute', left: o.x, top: o.cy,
        transform: `translateY(calc(-50% + ${((1 - stemT) * 50).toFixed(2)}px)) rotate(${o.tilt}deg)`,
        transformOrigin: '0% 50%',
        display: 'flex', alignItems: 'center', gap: o.gap,
      }}
    >
      <div
        style={{
          opacity: clamp01(stemT * 1.2),
          filter: stemT < 0.98 ? `blur(${((1 - stemT) * 6).toFixed(2)}px)` : undefined,
          transform: `scale(${mix(0.9, 1, slapT).toFixed(4)})`, transformOrigin: '0% 50%',
          padding: `${(0.3 * o.stemSize).toFixed(1)}px ${(0.55 * o.stemSize).toFixed(1)}px ${(0.38 * o.stemSize).toFixed(1)}px`,
          borderRadius: 999, background: C.white, boxShadow: '0 0 0 5px #fff, 0 6px 14px 5px rgba(0,0,0,.14)',
          fontFamily: FONT, fontWeight: 800, fontSize: o.stemSize, lineHeight: 1, letterSpacing: '-0.01em', color: o.ink,
          textTransform: 'lowercase', whiteSpace: 'nowrap',
        }}
      >
        {o.stem}
      </div>
      {slot}
    </div>
  );
};
