// Take seams (DESIGN.md "Take seams"; cards shot-transitions B whip-pan + bottom-push-stack-wipe).
// Each take seeks to a new song time, so wherever consecutive DEMO_CLIPS change take, the player card
// gets a short sticker-colour transition that makes the jump read as a cut, not a glitch:
//   - seam at a shot's frame 0 (A→B1 at presets f0, B2→C at karaoke f0): bottom push, incoming half
//     only. The card opens on a plate in the NEXT vibe colour, and the new footage pushes up from the
//     bottom edge (heavy ease-out, seam contact shadow + lit edge on its top edge), pushing the plate out.
//   - seam inside a shot (B1→B2 in presets): whip-pan straddling the cut. Old footage → colour plate →
//     new footage on one rail, displaced by ONE continuous velocity curve (smoothstep start +
//     exponential decay, peak > 300 px/f) with directional SpeedBlur.
// The panel sticker gets a matching colour wash so its state reset does not pop.
// The footage inside the transition is the same clips (and preset treatments) the Desk renders, so the
// first and last frames of each transition are identical to the Desk underneath.
import React from 'react';
import { Sequence, useCurrentFrame } from 'remotion';
import { C, EASE, VIBE, clamp01, ramp } from '../tokens';
import { CLICKS } from '../capture-data';
import { DEMO_CLIPS, DEMO_EDL, type DemoClip } from '../demo-edl';
import { DEST, SRC, type ShotKey } from './layout';
import { VideoCrop } from './Desk';
import { PresetFX } from './PresetFX';

export const SEAM_DEFAULTS = {
  whipDur: 12, // f, straddling the cut: T0 = S - whipLead
  whipLead: 6,
  whipBand: 0.5, // colour plate width on the rail, as a fraction of the card width
  whipDecay: 0.42, // exponential decay per frame of the velocity curve
  whipRamp: 2, // f of smoothstep start
  whipBlur: { amount: 0.085, max: 64 },
  pushDur: 9, // f, incoming half of a bottom push (seam at a shot's frame 0)
  pushBlur: { amount: 0.1, max: 22 },
  seamShadow: 56, // px, on the incoming layer's leading edge
  seamShadowAlpha: 0.42,
  litEdge: 'rgba(255,255,255,0.45)',
  panelWash: 0.85, // peak opacity of the colour wash over the panel sticker
  radius: 24,
  // deep hue-matched shade per plate colour (seam contact shadow)
  shade: { [C.sky]: '#0b3f86', [C.pink]: '#8a2a55', [C.lilac]: '#3d3a8c', [C.butter]: '#7a5b00', [C.mint]: '#2e6b1f', [C.peach]: '#8a3d12' } as Record<string, string>,
};
export type SeamParams = typeof SEAM_DEFAULTS;

// ---------------------------------------------------------------- helpers (shared with KaraokeMeter)
/** Central-difference velocity (px per frame) of a position function. */
export const velocity = (f: (frame: number) => number, frame: number) => f(frame + 0.5) - f(frame - 0.5);

/** Directional motion blur (feGaussianBlur on one axis, rotated to the motion direction). Off at rest. */
export const SpeedBlur: React.FC<{ vx: number; vy?: number; amount?: number; max?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  vx, vy = 0, amount = 0.45, max = 36, children, style,
}) => {
  const rid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const sd = Math.min(max, Math.hypot(vx, vy) * amount);
  const fill: React.CSSProperties = { position: 'absolute', inset: 0 };
  if (sd < 0.35) return <div style={{ ...fill, ...style }}>{children}</div>;
  const deg = (Math.atan2(vy, vx) * 180) / Math.PI;
  const id = `speedblur-${rid}`;
  return (
    <div style={{ ...fill, ...style }}>
      <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden>
        <filter id={id} x="-50%" y="-50%" width="200%" height="200%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation={`${sd.toFixed(2)} 0`} edgeMode="none" />
        </filter>
      </svg>
      <div style={{ ...fill, transform: `rotate(${deg}deg)`, filter: `url(#${id})` }}>
        <div style={{ ...fill, transform: `rotate(${-deg}deg)` }}>{children}</div>
      </div>
    </div>
  );
};

const hexA = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const heavyEaseOut = EASE.out;

// ---------------------------------------------------------------- seam list
export type Seam = { demoF: number; from: DemoClip; to: DemoClip; shot: ShotKey; local: number; color: string; kind: 'push' | 'whip' };

/** Vibe colour of the mode the incoming take is about to show (its first preset, or karaoke). */
const nextVibe = (clip: DemoClip): string => {
  if (clip.take === 'C') return VIBE.karaoke;
  const first = CLICKS.filter((c) => c.take === clip.take && c.state.preset).sort((a, b) => a.demoF - b.demoF)[0];
  const p = first?.state.preset as keyof typeof VIBE | undefined;
  return p && p in VIBE ? VIBE[p] : VIBE.tune;
};

export const SEAMS: Seam[] = DEMO_CLIPS.slice(1).flatMap((to, i) => {
  const from = DEMO_CLIPS[i];
  if (from.take === to.take) return [];
  const shot = (Object.keys(DEMO_EDL) as ShotKey[]).find((k) => to.from >= DEMO_EDL[k].from && to.from < DEMO_EDL[k].to)!;
  const local = to.from - DEMO_EDL[shot].from;
  return [{ demoF: to.from, from, to, shot, local, color: nextVibe(to), kind: local === 0 ? 'push' : 'whip' }];
});

// ---------------------------------------------------------------- footage layer
/** The player-card content of one clip, in desk coordinates, exactly as the Desk renders it. */
const ClipFace: React.FC<{ clip: DemoClip; seqFrom: number; shot: ShotKey }> = ({ clip, seqFrom, shot }) => {
  const base = DEMO_EDL[shot].from;
  const clipFrom = clip.from - base; // shot-local frame the clip starts on
  // An incoming clip is shown a few frames before its own start (the whip's lead-in): pre-roll its
  // source by K frames so the nested Sequence starts at 0 and the footage stays continuous.
  const K = Math.max(0, clipFrom - seqFrom);
  return (
    <Sequence from={clipFrom - seqFrom - K} layout="none" name={`seam-${clip.take}`}>
      <div style={{ position: 'absolute', left: DEST.player.x, top: DEST.player.y, width: DEST.player.w, height: DEST.player.h, background: '#000' }} />
      <VideoCrop take={clip.take} startFrom={clip.srcFrom - K} src={SRC.player} dest={DEST.player} />
      {shot === 'presets' && K === 0 ? <PresetFX take={clip.take} startFrom={clip.srcFrom} clipFrom={clipFrom} /> : null}
    </Sequence>
  );
};

// Flat sticker-colour plate. (A dot grid on it smears into stripes under the directional blur.)
const Plate: React.FC<{ color: string; style: React.CSSProperties }> = ({ color, style }) => (
  <div style={{ position: 'absolute', top: DEST.player.y, height: DEST.player.h, background: color, ...style }} />
);

/** Clip to the player card (desk coordinates, rounded). */
const cardClip = (r: number) => {
  const { x, y, w, h } = DEST.player;
  return `inset(${y}px ${1920 - x - w}px ${1080 - y - h}px ${x}px round ${r}px)`;
};

// ---------------------------------------------------------------- whip (inside a shot)
const whipTable = (o: SeamParams) => {
  const STEP = 0.05;
  const n = Math.round(o.whipDur / STEP);
  const vel = (u: number) => {
    const r = Math.min(1, u / o.whipRamp);
    return Math.exp(-o.whipDecay * u) * r * r * (3 - 2 * r);
  };
  const out = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) out[i] = out[i - 1] + ((vel((i - 1) * STEP) + vel(i * STEP)) / 2) * STEP;
  for (let i = 0; i <= n; i++) out[i] /= out[n];
  return (u: number) => {
    if (u <= 0) return 0;
    if (u >= o.whipDur) return 1;
    const x = u / STEP;
    const i = Math.floor(x);
    return out[i] + (out[i + 1] - out[i]) * (x - i);
  };
};

const Whip: React.FC<{ seam: Seam; o: SeamParams; seqFrom: number }> = ({ seam, o, seqFrom }) => {
  const t = useCurrentFrame(); // 0 = T0
  const progress = React.useMemo(() => whipTable(o), [o]);
  const W = DEST.player.w;
  const band = Math.round(W * o.whipBand);
  const END = W + band;
  const dxAt = (f: number) => END * progress(f);
  const dx = dxAt(t);
  const v = velocity(dxAt, t);
  const lane = (offset: number): React.CSSProperties => ({ position: 'absolute', inset: 0, transform: `translateX(${(offset - dx).toFixed(2)}px)` });
  return (
    <div style={{ position: 'absolute', inset: 0, clipPath: cardClip(o.radius), background: seam.color }}>
      <SpeedBlur vx={-v} amount={o.whipBlur.amount} max={o.whipBlur.max}>
        {dx < W + 2 ? (
          <div style={lane(0)}>
            <ClipFace clip={seam.from} seqFrom={seqFrom} shot={seam.shot} />
          </div>
        ) : null}
        <div style={lane(W)}>
          <Plate color={seam.color} style={{ left: DEST.player.x, width: band }} />
        </div>
        {dx > band - 2 ? (
          <div style={lane(END)}>
            <ClipFace clip={seam.to} seqFrom={seqFrom} shot={seam.shot} />
          </div>
        ) : null}
      </SpeedBlur>
    </div>
  );
};

// ---------------------------------------------------------------- bottom push (incoming half)
const Push: React.FC<{ seam: Seam; o: SeamParams; seqFrom: number }> = ({ seam, o, seqFrom }) => {
  const t = useCurrentFrame(); // 0 = the cut
  const H = DEST.player.h;
  const dyAt = (f: number) => H * ramp(f, 0, o.pushDur, heavyEaseOut);
  const dy = dyAt(t);
  const v = velocity(dyAt, t);
  const shade = o.shade[seam.color] ?? C.ink;
  const y = H - dy; // incoming footage offset from the card top
  return (
    <div style={{ position: 'absolute', inset: 0, clipPath: cardClip(o.radius), background: seam.color }}>
      <SpeedBlur vx={0} vy={-v} amount={o.pushBlur.amount} max={o.pushBlur.max}>
        <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(-dy).toFixed(2)}px)` }}>
          <Plate color={seam.color} style={{ left: DEST.player.x, width: DEST.player.w }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, transform: `translateY(${y.toFixed(2)}px)` }}>
          {/* seam contact shadow lying on the plate + lit top edge of the incoming footage */}
          <div
            style={{
              position: 'absolute', left: DEST.player.x, width: DEST.player.w, top: DEST.player.y - o.seamShadow, height: o.seamShadow,
              background: `linear-gradient(to top, ${hexA(shade, o.seamShadowAlpha)}, ${hexA(shade, 0.12)} 40%, ${hexA(shade, 0)})`,
            }}
          />
          <ClipFace clip={seam.to} seqFrom={seqFrom} shot={seam.shot} />
          <div style={{ position: 'absolute', left: DEST.player.x, width: DEST.player.w, top: DEST.player.y, height: 2, background: o.litEdge }} />
        </div>
      </SpeedBlur>
    </div>
  );
};

// ---------------------------------------------------------------- panel wash
const PanelWash: React.FC<{ color: string; a: number }> = ({ color, a }) =>
  a <= 0.002 ? null : (
    <div
      style={{
        position: 'absolute', left: DEST.panel.x, top: DEST.panel.y, width: DEST.panel.w, height: DEST.panel.h,
        borderRadius: SRC.panelRadius * DEST.panelScale, background: color, opacity: a,
      }}
    />
  );

const SeamAt: React.FC<{ seam: Seam; o: SeamParams; seqFrom: number; lead: number }> = ({ seam, o, seqFrom, lead }) => {
  const t = useCurrentFrame(); // sequence-local
  const fromCut = t - lead; // frames since the cut
  const wash =
    seam.kind === 'push'
      ? o.panelWash * (1 - ramp(fromCut, 0, o.pushDur - 1, EASE.out))
      : o.panelWash * (fromCut < 0 ? ramp(fromCut, -lead + 2, lead - 2, EASE.swift) : 1 - ramp(fromCut, 0, o.whipDur - lead, EASE.out));
  return (
    <>
      {seam.kind === 'push' ? <Push seam={seam} o={o} seqFrom={seqFrom} /> : <Whip seam={seam} o={o} seqFrom={seqFrom} />}
      <PanelWash color={seam.color} a={clamp01(wash)} />
    </>
  );
};

/** All take seams that fall inside `shot` (shot-local Sequences). */
export const SeamTrack: React.FC<{ shot: ShotKey; params?: Partial<SeamParams> }> = ({ shot, params }) => {
  const o = React.useMemo(() => ({ ...SEAM_DEFAULTS, ...(params ?? {}) }), [params]);
  return (
    <>
      {SEAMS.filter((s) => s.shot === shot).map((s) => {
        const lead = s.kind === 'push' ? 0 : o.whipLead;
        const dur = s.kind === 'push' ? o.pushDur : o.whipDur;
        const seqFrom = s.local - lead;
        return (
          <Sequence key={s.demoF} from={seqFrom} durationInFrames={dur} layout="none" name={`seam-${s.from.take}-${s.to.take}`}>
            <SeamAt seam={s} o={o} seqFrom={seqFrom} lead={lead} />
          </Sequence>
        );
      })}
    </>
  );
};
