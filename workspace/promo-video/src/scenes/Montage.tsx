// Shot 6 — montage (8 beats, ~111 f). BGM drops back in on beat 0 (slam 1; the whole-frame part of the slam is the
// incoming transition, so everything in here is element-level).
// Card: quad-split-parallel-scenes, re-skinned as a die-cut sticker collage on the dot-grid desk (DESIGN.md shot 6):
// four real panel screenshots (beats / pads / loops / fx) on pastel sticker backings, 4 across, alternating tilts.
// The card's soul is the stagger table: one heavy event per card per beat, with in-card secondary events filling the
// 13.85 f beat gaps so something moves every 3–8 f, and never two heavy events on the same frame.
//
// Frame map (local; Bn = local.montage(n) = 0 14 28 42 55 69 83 97, END = 111). "lands" = the visible hit frame;
// slaps start 3 f earlier because the slap curve (.34,1.56,.64,1) crosses 1 at s ≈ 0.37 of its 8 f window.
//   B0  0    beats card lands (slam 1)                         · 16-step LED playhead ticks on 16ths all shot
//   6–10     caption pill slaps on (12 f slap), lands ≈10; words "drums, pads, loops, fx." at 10/14/18/22 (22 f, EASE.out)
//   B1  14   pads card lands
//   17–29    cursor fades in (17) and flies to the "air horn" pad (18–29, 11 f swift, quadratic bezier)
//   B2  28   loops card lands                                  · loops card slow push 1→1.1 inQuad (whole shot)
//   31 / 33  air-horn pad press (sin 5 f) / pad lights (2 f later)
//   B3  42   fx card lands
//   46       fx knob nudges (4 f after landing)
//   51       accent ring snaps round the real "lock to song" row (beats)
//   B4  55   beats badge "drums lock / to the song" slaps off the card
//   63 / 65  second air-horn press / pad lights
//   B5  69   "air horn!" speech bubble pops (toast grammar, lead 4 f)
//   74       loops header arrows spin
//   78–86    cursor exits
//   B6  83   "4-beat loop" pill drops onto the beat-loop block (BL slam formula)
//   90       fx knob nudges back
//   B7  97   EQ wave sticker slides off the fx card (BR slide, 10 f snappy, −60 px), wave keeps rolling
//   101–111  calm: no new events (only the LED playhead, record dot and wave keep their ambient loop)
import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { Paper } from '../Paper';
import { C, CARD_SHADOW, EASE, FONT, PILL_SHADOW, clamp01, mix, ramp } from '../tokens';
import { local } from '../timing';
import { EqWave, Header, Knob, LedStrip, LockIcon, LoopIcon, PadsIcon, Words, blink, press, qBez, slam, toast } from './montage/parts';

// ───────────────────────── context-level params (workbench) ─────────────────────────
export const MONTAGE_DEFAULTS = {
  caption: ['drums,', 'pads,', 'loops,', 'fx.'] as string[],
  labels: ['beats', 'pads', 'loops', 'fx'] as string[],
  images: ['capture/panel/beats.png', 'capture/panel/pads.png', 'capture/panel/loops.png', 'capture/panel/fx.png'] as string[],
  backings: [C.mint, C.peach, C.lilac, C.butter] as string[],
  tilts: [-1.5, 1.2, 1, -1.2] as number[],
  /** Accent header plate (white text) per card: alternating, restores the ≥15 % luminance checkerboard. */
  plates: [false, true, false, true] as boolean[],
  beatsBadge: ['drums lock', 'to the song'] as [string, string],
  padsBubble: 'air horn!',
  loopsPill: '4-beat loop',
  fxLabel: 'eq',
  accent: C.accent as string,
  panelWidth: 400, // displayed panel width (source screenshots are 540 px wide, 1.5× DPR)
  captionSize: 60,
  captionTop: 916,
};
export type MontageProps = Partial<typeof MONTAGE_DEFAULTS>;

// ───────────────────────── fixed timing (beat-anchored) ─────────────────────────
const B = (n: number) => local.montage(n);
const END = B(8);
const SLAP_LEAD = 3; // slap 8 f crosses 1 at s≈0.37 → visible hit 3 f after start
const TOAST_LEAD = 4; // overshoot 10 f crosses 1 at s≈0.42
const SLIDE_LEAD = 3; // snappy 10 f is ≈0.9 by 3 f
const CARD_AT = [0, 1, 2, 3].map((n) => B(n) - SLAP_LEAD);
const CAP_AT = B(0) + 6;
const CAP_WORD = (i: number) => CAP_AT + 4 + i * 4; // blur-slide stagger 4 f, 22 f window
// pads chain (quad-split BR grammar: appear, 11 f flight, press, light 2 f later)
const CUR_IN = B(1) + 3;
const CUR_FLY = B(1) + 4;
const PRESS1 = B(2) + 3;
const PRESS2 = B(5) - 6;
const LIGHT1 = PRESS1 + 2;
const LIGHT2 = PRESS2 + 2;
const BUBBLE_AT = B(5) - TOAST_LEAD;
const CUR_OUT = B(6) - 5;
// beats
const RING_AT = B(4) - 4 - SLAP_LEAD;
const BADGE_AT = B(4) - SLAP_LEAD;
// loops
const SPIN_AT = B(5) + 5;
const PILL_AT = B(6) - SLAP_LEAD;
// fx
const KNOB1 = B(3) + 4;
const KNOB2 = B(7) - 7;
const EQ_AT = B(7) - SLIDE_LEAD;

// ───────────────────────── fixed geometry ─────────────────────────
const SRC_W = 540;
const CROP = [700, 612, 664, 580]; // source px: each panel's top part, cut on a section's bottom rim
const PAD = 14; // backing padding
const HEAD = 58; // header band (46 plate + 12 gap)
const GAP = 36;
const TOPS = [104, 140, 116, 150].map((t) => t + 56); // staggered collage tops (shifted down 56 px so the collage + caption sit centred)
// Per-card x nudge (px, at panelWidth 400). The loops card's 1→1.1 push (origin 50% 90%) plus the tilts ate the even
// 36 px gaps: in the end hold loops kissed fx (−6 px at fx's top-left corner) and sat 13 px from pads. These nudges
// give ≈25 px between neighbouring card edges in the end hold (≈15 px rim to rim) and ≈26 px side margins.
const NUDGE = [-8, -19, -6, 24];
const SRC_PANEL_R = 26 * 1.5; // themes.json sticker r = 26 px, ×1.5 DPR

// 16-step LED playhead anchored on the beat grid (4 steps per beat)
const stepAt = (f: number) => {
  let step = 0;
  for (let n = 0; n < 8; n++) {
    const a = B(n);
    const len = B(n + 1) - a;
    for (let q = 0; q < 4; q++) if (f >= a + Math.round((q * len) / 4)) step = n * 4 + q;
  }
  return step;
};

const Cursor: React.FC<{ x: number; y: number; scale: number; opacity: number }> = ({ x, y, scale, opacity }) => (
  <svg
    width={34}
    height={46}
    viewBox="-1 -1 18 26"
    style={{ position: 'absolute', left: x, top: y, overflow: 'visible', opacity, transform: `scale(${scale.toFixed(4)})`, transformOrigin: '0 0', filter: 'drop-shadow(0 3px 5px rgba(0,0,0,0.28))' }}
  >
    <path d="M0 0 L0 20.5 L4.9 15.9 L8.1 23.4 L11.4 22 L8.3 14.7 L14.8 14.7 Z" fill={C.ink} stroke="#fff" strokeWidth={1.6} strokeLinejoin="round" />
  </svg>
);

export const Montage: React.FC<MontageProps> = (props) => {
  const p = { ...MONTAGE_DEFAULTS, ...props };
  const f = useCurrentFrame();
  const PW = p.panelWidth;
  const k = PW / SRC_W;
  const CW = PW + PAD * 2;
  const X0 = (1920 - (4 * CW + 3 * GAP)) / 2;
  const PR = SRC_PANEL_R * k;
  const panelH = CROP.map((c) => c * k);
  const cardH = panelH.map((h) => PAD + HEAD + h + PAD);
  const sx = (v: number) => v * k; // source px → displayed px

  // loops slow push (quad-split TL: inQuad 1→1.1 over the whole shot, origin 50% 90%). Like the demo's browser window,
  // the whole sticker card grows (not its clipped content), so no real UI row is ever cut by the crop mask.
  const push = mix(1, 1.1, Math.pow(Math.min(1, f / END), 2));

  // pads cursor path (card-local coords of the pads card)
  const padC: [number, number] = [PAD + sx(94) + 6, PAD + HEAD + sx(275) + 6];
  const curStart: [number, number] = [CW - 70, cardH[1] - 90];
  const m1 = ramp(f, CUR_FLY, 11, EASE.swift);
  const cur = qBez(curStart, [CW - 120, cardH[1] - 300], padC, m1);
  const curPress = Math.max(press(f, PRESS1), press(f, PRESS2));
  const curOpacity = ramp(f, CUR_IN, 4, EASE.out) * (1 - ramp(f, CUR_OUT, 8, EASE.exit));
  const padLight = (at: number) => (f >= at ? 1 - ramp(f, at, 10, EASE.out) : 0);
  const lit = Math.max(padLight(LIGHT1), padLight(LIGHT2));

  const step = stepAt(f);

  const panel = (i: number, inner?: React.ReactNode, innerStyle?: React.CSSProperties) => (
    <div style={{ position: 'absolute', left: PAD, top: PAD + HEAD, width: PW, height: panelH[i], borderRadius: PR, overflow: 'hidden', background: C.paper }}>
      <div style={{ position: 'absolute', inset: 0, ...innerStyle }}>
        <Img src={staticFile(p.images[i])} style={{ position: 'absolute', left: 0, top: 0, width: PW, display: 'block' }} />
        {inner}
      </div>
    </div>
  );

  const headers = [
    <LedStrip step={step} on />,
    <PadsIcon lit={lit} />,
    <LoopIcon rot={180 * ramp(f, SPIN_AT, 8, EASE.snappy)} dot={blink(f, 14, 5)} />,
    <Knob angle={-40 + 70 * ramp(f, KNOB1, 6, EASE.overshoot) - 45 * ramp(f, KNOB2, 6, EASE.overshoot)} />,
  ];

  // ── per-card extras ──
  const beatsExtras = () => {
    // ring round the real "lock to song" row (source rect x 28–502, y 618–680)
    const r = ramp(f, RING_AT, 8, EASE.slap);
    const ring = {
      left: PAD + sx(28) - 6,
      top: PAD + HEAD + sx(618) - 6,
      width: sx(502 - 28) + 12,
      height: sx(680 - 618) + 12,
    };
    const b = ramp(f, BADGE_AT, 8, EASE.slap);
    const notchX = PAD + sx(458); // toggle centre
    const badgeL = 108;
    return (
      <>
        {f >= RING_AT && (
          <div
            style={{
              position: 'absolute',
              ...ring,
              borderRadius: 22,
              border: `4px solid ${p.accent}`,
              boxSizing: 'border-box',
              opacity: clamp01(r * 3),
              transform: `scale(${mix(1.15, 1, r).toFixed(4)})`,
            }}
          />
        )}
        {f >= BADGE_AT && (
          <div
            style={{
              position: 'absolute',
              left: badgeL,
              top: cardH[0] - 22,
              transform: `rotate(2.5deg) scale(${mix(0.55, 1, b).toFixed(4)})`,
              transformOrigin: `${notchX - badgeL}px 0px`,
              opacity: clamp01(b * 3),
            }}
          >
            <svg width={30} height={16} viewBox="0 0 30 16" style={{ position: 'absolute', left: notchX - badgeL - 15, top: -14 }}>
              <path d="M0 16 L15 1 L30 16 Z" fill={C.white} />
            </svg>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '14px 24px 14px 14px',
                background: C.white,
                borderRadius: 28,
                boxShadow: PILL_SHADOW,
                fontFamily: FONT,
                fontWeight: 800,
                fontSize: 34,
                lineHeight: 1.04,
                color: C.ink,
                whiteSpace: 'nowrap',
              }}
            >
              <LockIcon size={54} />
              <div>
                <div>{p.beatsBadge[0]}</div>
                <div>{p.beatsBadge[1]}</div>
              </div>
            </div>
          </div>
        )}
      </>
    );
  };

  const padsInner = (
    // pad light overlay on the real "air horn" pad (source x 36–152, y 216–334)
    <div
      style={{
        position: 'absolute',
        left: sx(36),
        top: sx(216),
        width: sx(116),
        height: sx(118),
        borderRadius: sx(26),
        background: '#fff',
        opacity: 0.6 * lit,
        transform: `scale(${(1 - 0.06 * curPress).toFixed(4)})`,
      }}
    />
  );

  const padsExtras = () => {
    const t = toast(f, BUBBLE_AT);
    const bx = PAD + sx(120);
    const by = PAD + HEAD + sx(92);
    return (
      <>
        {t.t > 0 && (
          <div
            style={{
              position: 'absolute',
              left: bx,
              top: by,
              transform: `translateY(${t.y.toFixed(2)}px) scale(${t.scale.toFixed(4)}) rotate(-3deg)`,
              transformOrigin: '0% 100%',
              opacity: t.opacity,
              filter: 'drop-shadow(0 5px 9px rgba(0,0,0,.16))',
            }}
          >
            <div style={{ position: 'relative', padding: '14px 26px 16px', background: C.white, borderRadius: 30, fontFamily: FONT, fontWeight: 800, fontSize: 46, lineHeight: 1, color: C.ink, whiteSpace: 'nowrap' }}>
              {p.padsBubble}
            </div>
            <svg width={44} height={36} viewBox="0 0 44 36" style={{ position: 'absolute', left: 6, bottom: -30 }}>
              <path d="M10 0 L40 0 L2 34 Z" fill={C.white} />
            </svg>
          </div>
        )}
        {curOpacity > 0.001 && <Cursor x={cur[0]} y={cur[1]} scale={1 - 0.18 * curPress} opacity={curOpacity} />}
      </>
    );
  };

  const loopsExtras = () => {
    const s = slam(f, PILL_AT);
    if (s.s <= 0) return null;
    // Covers the real "Looping 4 beats: …" status line (source x 38–290, y 333–350) completely and straddles the
    // beat-loop block's bottom rim (y≈372), staying clear of the button row above (bottom y≈318) and the "A-B LOOP"
    // label below (top y≈418). Centred, it left "Loopin…" peeking out on the left and half-covered "A-B L…".
    const cy = PAD + HEAD + sx(366);
    return (
      <div style={{ position: 'absolute', left: PAD + sx(20), top: cy, transform: 'translateY(-50%) rotate(-2deg)', transformOrigin: '0% 50%' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 26px 12px 18px',
            background: p.accent,
            color: C.white,
            borderRadius: 999,
            boxShadow: PILL_SHADOW,
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 38,
            lineHeight: 1,
            whiteSpace: 'nowrap',
            opacity: s.opacity,
            transform: `translateY(${s.y.toFixed(2)}px) scale(${s.scale.toFixed(4)})`,
            transformOrigin: '0% 100%',
          }}
        >
          <svg width={34} height={34} viewBox="0 0 24 24" fill="none" stroke={C.white} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 2l3 3-3 3" />
            <path d="M3 11V9a4 4 0 0 1 4-4h13" />
            <path d="M7 22l-3-3 3-3" />
            <path d="M21 13v2a4 4 0 0 1-4 4H4" />
          </svg>
          {p.loopsPill}
        </div>
      </div>
    );
  };

  const fxExtras = () => {
    const sl = ramp(f, EQ_AT, 10, EASE.snappy);
    if (sl <= 0) return null;
    return (
      <div
        style={{
          position: 'absolute',
          left: 58,
          top: cardH[3] - 30,
          transform: `translateX(${((1 - sl) * -60).toFixed(2)}px) rotate(-2.5deg)`,
          opacity: sl,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: '16px 24px 16px 22px',
            background: C.white,
            borderRadius: 28,
            boxShadow: PILL_SHADOW,
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 38,
            lineHeight: 1,
            color: p.accent,
          }}
        >
          {p.fxLabel}
          <EqWave f={f} amp={30 * sl} w={210} h={78} color={p.accent} fill={C.sky} />
        </div>
      </div>
    );
  };

  const extras = [beatsExtras, padsExtras, loopsExtras, fxExtras];
  const inners: [React.ReactNode, React.CSSProperties | undefined][] = [
    [null, undefined],
    [padsInner, undefined],
    [null, undefined],
    [null, undefined],
  ];

  // ── caption: blur-slide words in a sticker pill ──
  const cp = ramp(f, CAP_AT, 12, EASE.slap);
  const fs = p.captionSize;
  const capPush = 1 + 0.02 * ramp(f, CAP_AT, END - CAP_AT, EASE.smooth);

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Paper />
      {[0, 1, 2, 3].map((i) => {
        if (f < CARD_AT[i]) return null;
        const s = slam(f, CARD_AT[i]);
        const k2 = i === 2 ? push : 1;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: X0 + i * (CW + GAP) + NUDGE[i],
              top: TOPS[i],
              width: CW,
              height: cardH[i],
              zIndex: i + 1,
              transform: k2 !== 1 ? `scale(${k2.toFixed(5)})` : undefined,
              transformOrigin: '50% 90%',
            }}
          >
            {/* slap: pivot bottom-left, tilt baked into the same transform so the drop never swings the rotation */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: PR + PAD,
                background: p.backings[i],
                boxShadow: CARD_SHADOW,
                opacity: s.opacity,
                transform: `translateY(${s.y.toFixed(2)}px) rotate(${p.tilts[i]}deg) scale(${s.scale.toFixed(4)})`,
                transformOrigin: '0% 100%',
              }}
            >
              <div style={{ position: 'absolute', left: PAD, top: PAD }}>
                <Header n={`0${i + 1}`} label={p.labels[i]} plate={p.plates[i]} width={PW}>
                  {headers[i]}
                </Header>
              </div>
              {panel(i, inners[i][0], inners[i][1])}
              {extras[i]()}
            </div>
          </div>
        );
      })}

      {f >= CAP_AT && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: p.captionTop,
            display: 'flex',
            justifyContent: 'center',
            zIndex: 10,
            transform: `scale(${capPush.toFixed(5)})`,
            transformOrigin: `960px ${fs}px`,
          }}
        >
          <div
            style={{
              padding: `${(0.35 * fs).toFixed(1)}px ${(0.6 * fs).toFixed(1)}px`,
              background: C.white,
              borderRadius: 999,
              boxShadow: PILL_SHADOW,
              opacity: clamp01(cp * 3),
              transform: `rotate(-1deg) scale(${mix(0.92, 1, cp).toFixed(4)})`,
            }}
          >
            <Words
              f={f}
              words={p.caption.map((text, i) => ({ text, start: CAP_WORD(i), dur: 22 }))}
              dy={0.38 * fs}
              blur={0.106 * fs}
              gap="0.24em"
              style={{ fontFamily: FONT, fontWeight: 800, fontSize: fs, lineHeight: 1, letterSpacing: '-0.01em', color: C.ink, textTransform: 'lowercase' }}
            />
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
