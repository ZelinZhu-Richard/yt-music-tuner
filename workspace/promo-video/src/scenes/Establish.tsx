// Shot 2: Establish (DESIGN.md storyboard shot 2; card element-body-moves / contact-shadow-lift, flat 2D).
// The sticker desk appears: the paper takes the sky vibe tint, the player card (frozen on the first
// frame of take A's clip) is carried in airborne and slaps down on beat 2 (-1° → 0, 8 f in-cubic drop,
// 0.99 micro-squash); then the panel sticker lifts in with its own contact shadow and lands on beat 3.
// Only one body is airborne at a time. Shadows are separate layers lying on the desk; once each card
// has landed they cross-fade into the Desk's resting shadow, so the last frame equals Shot 3's first.
import React from 'react';
import { AbsoluteFill, Freeze, useCurrentFrame } from 'remotion';
import { Paper } from '../Paper';
import { C, EASE, FONT, VIBE, clamp01, mix, ramp } from '../tokens';
import { local } from '../timing';
import { DEST, SRC, clipsOf, type Rect } from '../demo/layout';
import { VideoCrop } from '../demo/Desk';

export const ESTABLISH_DEFAULTS = {
  tint: VIBE.tune,
  tintOpacity: 0.55, // = Desk
  tintIn: 12,
  // player card (beat 2 contact)
  playerFlyFrom: 760, // px below its slot
  playerFly: 16,
  playerDropDur: 8,
  playerTilt: -1,
  // panel sticker (beat 3 contact)
  panelFlyFrom: 640, // px right of its slot
  panelFly: 7,
  panelDropDur: 8,
  panelSquash: 0.985,
  // 2D lift: translateY(-lift*l) scale(1 + liftScale*l). The card's 1.08 is for 420 px cards; on these
  // full-height bodies 8% pushed the player past the left frame edge and the panel past the top edge.
  // 3% gives about the same on-screen growth (~30-40 px) and keeps both rims inside the frame.
  lift: 22,
  liftScale: 0.03,
  shadowColor: '#0a2a5c',
  restFade: 10, // f: lift shadows → Desk resting shadow after contact
  veil: 0.16, // paper veil on the player card while the panel is airborne
  caption: { text: 'the original video.', accent: 'no re-upload needed.', in: 10, out: 46, x: 64, y: 884, size: 56 }, // Q11: caption >= 56 px
};
export type EstablishParams = typeof ESTABLISH_DEFAULTS;

const outCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const inCubic = (t: number) => Math.pow(clamp01(t), 3);
const hexA = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** Lift curve of a body that arrives airborne and drops onto the desk at `contact`. */
const bodyMotion = (f: number, contact: number, drop: number, squash: number, liftScale: number) => {
  const l = f < contact - drop ? 1 : 1 - inCubic((f - (contact - drop)) / drop);
  const hover = f >= contact - drop - 6 && f < contact - drop ? 0.05 * Math.sin(((f - (contact - drop - 6)) / 6) * Math.PI) : 0;
  let s = 1 + liftScale * l;
  if (f >= contact) s = squash + (1 - squash) * outCubic((f - contact) / 2);
  else if (f >= contact - 1) s = squash;
  return { l: Math.max(0, l + hover), s };
};

/** Two shadow layers lying on the desk (contact core + ambient) + the Desk's resting shadow. */
const DeskShadow: React.FC<{ r: Rect; radius: number; l: number; rest: number; dx: number; dy: number; color: string }> = ({ r, radius, l, rest, dx, dy, color }) => {
  const base: React.CSSProperties = { position: 'absolute', left: r.x + dx, top: r.y + dy, width: r.w, height: r.h, borderRadius: radius };
  return (
    <>
      {rest < 1 ? (
        <>
          <div style={{ ...base, opacity: 1 - rest, background: hexA(color, 0.09 + 0.13 * l), filter: `blur(${(14 + 40 * l).toFixed(1)}px)`, transform: `translate(${(10 + 40 * l).toFixed(1)}px, ${(16 + 60 * l).toFixed(1)}px) scale(${(1 + 0.06 * l).toFixed(4)})` }} />
          <div style={{ ...base, opacity: 1 - rest, background: hexA(color, 0.32 - 0.18 * l), filter: `blur(${(3 + 22 * l).toFixed(1)}px)`, transform: `translate(${(2 + 18 * l).toFixed(1)}px, ${(4 + 36 * l).toFixed(1)}px) scale(${(0.99 + 0.05 * l).toFixed(4)})` }} />
        </>
      ) : null}
      {rest > 0 ? <div style={{ ...base, opacity: rest, boxShadow: '0 10px 28px 6px rgba(0,0,0,.16)' }} /> : null}
    </>
  );
};

/** A frozen capture crop as a sticker body (5 px white rim, no outer shadow of its own). */
const Body: React.FC<{ r: Rect; src: Rect; radius: number; bg: string; take: string; startFrom: number; transform: string; veil?: number }> = ({ r, src, radius, bg, take, startFrom, transform, veil = 0 }) => (
  <div style={{ position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, transform, transformOrigin: '50% 50%' }}>
    <div style={{ position: 'absolute', inset: 0, borderRadius: radius, boxShadow: '0 0 0 5px #fff', background: bg }} />
    <Freeze frame={0}>
      <VideoCrop take={take} startFrom={startFrom} src={src} dest={{ x: 0, y: 0, w: r.w, h: r.h }} radius={radius} />
    </Freeze>
    {veil > 0.002 ? <div style={{ position: 'absolute', inset: 0, borderRadius: radius, background: C.paper, opacity: veil }} /> : null}
  </div>
);

const Caption: React.FC<{ f: number; o: EstablishParams['caption'] }> = ({ f, o }) => {
  const a = ramp(f, o.in, 10, EASE.out);
  const b = ramp(f, o.out, 8, EASE.exit);
  const vis = a * (1 - b);
  if (vis <= 0.002) return null;
  const blur = (1 - a) * 10 + b * 6;
  return (
    <div
      style={{
        position: 'absolute', left: o.x, top: o.y, height: 92, padding: '0 34px', borderRadius: 999, background: C.white,
        boxShadow: '0 0 0 5px #fff, 0 6px 14px 5px rgba(0,0,0,.14)', display: 'flex', alignItems: 'center', gap: 16,
        fontFamily: FONT, fontWeight: 800, fontSize: o.size, lineHeight: 1, letterSpacing: '-0.02em', color: C.ink, whiteSpace: 'nowrap',
        opacity: vis, filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : undefined,
        transform: `translate(${((1 - a) * -36).toFixed(1)}px, ${(b * 18).toFixed(1)}px) rotate(-1deg)`,
      }}
    >
      <span>{o.text}</span>
      <span style={{ color: C.accent }}>{o.accent}</span>
    </div>
  );
};

export const Establish: React.FC<{ params?: Partial<EstablishParams> }> = ({ params }) => {
  const o = { ...ESTABLISH_DEFAULTS, ...(params ?? {}) };
  const f = useCurrentFrame();
  const clip = clipsOf('steps')[0]; // take A, first frame of the steps clip
  const b2 = local.establish(2), b3 = local.establish(3);

  // player card: carried in airborne from below, hover, slap down on beat 2
  const pm = bodyMotion(f, b2, o.playerDropDur, 0.99, o.liftScale);
  const pFly = o.playerFlyFrom * (1 - ramp(f, 0, o.playerFly, EASE.out));
  const pRot = mix(o.playerTilt, 0, ramp(f, b2 - o.playerDropDur, 10, EASE.slap));
  const pRest = ramp(f, b2 + 2, o.restFade, EASE.smooth);

  // panel sticker: lifts in from the right once the player has landed, drops on beat 3
  const panelOn = f >= b2;
  const nm = panelOn ? bodyMotion(f, b3, o.panelDropDur, o.panelSquash, o.liftScale) : { l: 1, s: 1 + o.liftScale };
  const nFly = o.panelFlyFrom * (1 - ramp(f, b2, o.panelFly, EASE.out));
  const nRest = ramp(f, b3 + 2, o.restFade, EASE.smooth);
  const panelAir = panelOn ? clamp01(nm.l) : 0;

  const pr = SRC.panelRadius * DEST.panelScale;
  const lifted = (m: { l: number; s: number }, dx: number, dy: number, rot = 0) =>
    `translate(${dx.toFixed(2)}px, ${(dy - o.lift * m.l).toFixed(2)}px) scale(${m.s.toFixed(4)}) rotate(${rot.toFixed(3)}deg)`;

  return (
    <AbsoluteFill>
      <Paper tint={o.tint} tintOpacity={o.tintOpacity * ramp(f, 0, o.tintIn, EASE.smooth)} />

      {/* player card */}
      <DeskShadow r={DEST.player} radius={24} l={clamp01(pm.l)} rest={pRest} dx={0} dy={pFly} color={o.shadowColor} />
      <Body r={DEST.player} src={SRC.player} radius={24} bg="#000" take={clip.take} startFrom={clip.srcFrom} transform={lifted(pm, 0, pFly, pRot)} veil={o.veil * panelAir} />

      {/* panel sticker */}
      {panelOn ? (
        <>
          <DeskShadow r={DEST.panel} radius={pr} l={clamp01(nm.l)} rest={nRest} dx={nFly} dy={0} color={o.shadowColor} />
          <Body r={DEST.panel} src={SRC.panel} radius={pr} bg={C.paper} take={clip.take} startFrom={clip.srcFrom} transform={lifted(nm, nFly, 0)} />
        </>
      ) : null}

      <Caption f={f} o={o.caption} />
    </AbsoluteFill>
  );
};
