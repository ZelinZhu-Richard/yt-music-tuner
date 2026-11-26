// Shot 8: outro. Card: logo-shrink-wordmark-lockup (video-shotcraft), re-skinned to Sticker Sheet.
//
// Sequence (nothing overlaps): the big cut ring arrives on the cut (f0) and collapses alone on the
// paper; the mark lands on outro beat 5 (card t0.28, with the card's single shockwave); the
// "music tuner" pill slides out and the full lockup is complete on outro beat 8 = slam 2 = the BGM's
// final hit (camera punch). Only THEN does the copy enter below, one step per beat: headline (b9),
// store pill (b10), privacy line (b10.5), credit (b11). Everything is still from ~f168 to the end.
//
// The card runs on its own 132 f time base (t = (frame - CARD_OFF) / 131), offset so the wordmark
// reveal (t0.40-0.60) ends on slam 2; its landing (t = 0.28, end of the 5.4x -> 1 shrink) then falls
// on outro beat 5.
// Card geometry lives in 480x270 design px inside a CSS-zoom stage (x4, raster = 'zoom'); the paper
// dot grid and the copy hierarchy below the lockup are drawn at native 1920 px.
//
// Re-skin: paper + dot grid instead of the dark field, a flat pastel disc instead of the purple glow,
// pink halo arcs + accent core arcs + accent healed O, accent shockwave without glow, the extension's
// vinyl icon (white 5 px sticker rim) as the mark, and the "music tuner" accent pill (white text,
// white 4 px rim, like the panel header) as the wordmark.
// P4: the wordmark is revealed by the lockup's slide/mask motion (the pill slides out from behind the
// icon, clipped at the icon centre), not by a per-letter entrance.
import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { Paper } from '../Paper';
import { C, EASE, FONT, PILL_SHADOW, ramp } from '../tokens';
import { local } from '../timing';

// ---- context-level params (workbench) ----
export const OUTRO_DEFAULTS = {
  wordmark: 'music tuner',
  headline: 'any song. your version.',
  storePill: 'free chrome extension', // store listing not live yet; switch to 'free on the chrome web store' once it is
  privacy: 'runs 100% locally in your browser',
  credit:
    'song: “I Really Want to Stay At Your House” — Rosa Walton · Cyberpunk: Edgerunners (Netflix) · not affiliated with YouTube or Netflix',
  accent: C.accent as string,
  ink: C.ink as string,
  mute: C.mute as string,
  haloColor: C.sky as string,
  ringHaloColor: C.pink as string,
  headlineSize: 96, // px
  storePillSize: 40, // px
  privacySize: 34, // px
  creditSize: 23, // px (final review: ≥ 22 px)
  lockY: 90, // design px (x4 = 360 px): lockup centre line
  headlineY: 562, // px, centre
  storePillY: 702, // px, centre
  privacyY: 800, // px, centre
};
export type OutroProps = Partial<typeof OUTRO_DEFAULTS>;

// ---- card easings and helpers (Motion.tsx E / seg / lerp, verbatim) ----
const E = {
  outQuad: (t: number) => t * (2 - t),
  inOutQuad: (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  linear: (t: number) => t,
};
const lerp = (t: number, a: number, b: number) => a + (b - a) * t;
const seg = (t: number, t0: number, t1: number, ease: (x: number) => number = E.linear) =>
  ease(Math.min(1, Math.max(0, (t - t0) / (t1 - t0))));

// ---- card constants (fixed) ----
const STAGE_W = 480;
const ZOOM = 4; // 1920 / 480
const DT = 1 / 131; // one frame of the card's 132 f time base
const ICON = 30; // ring box (design px)
const MARK = 32; // mark box = 128 px = icon128.png 1:1
const DISC = (MARK * 124) / 128; // the vinyl disc inside the PNG (2 px transparent margin)
const RIM = 1.25; // 5 px white sticker rim
const ICON_VIS = DISC + 2 * RIM; // visible icon width incl. rim
const GAP = 9;
// Wordmark pill (design px): 22 px Funnel Display 800 (= 88 px), measured on a rendered still.
const WORD_SIZE = 22;
const PILL_PAD_X = 10;
const PILL_H = 30;
const PILL_RIM = 1; // 4 px white rim
const TEXT_W = 131.5; // measured text advance of "music tuner" at 22 px / 800 / letterSpacing 0.3
const PILL_W = TEXT_W + 2 * PILL_PAD_X; // pill box width (rim drawn outside)
const WORD_W = PILL_W + 2 * PILL_RIM; // measured outer width of the wordmark pill
// Lockup centred as a whole: (icon + gap + pill) straddles the centre line.
const SHIFT = -(ICON_VIS + GAP + WORD_W) / 2 + ICON_VIS / 2;
const ROW_LEFT = SHIFT + ICON_VIS / 2 + GAP + PILL_RIM; // pill box left edge relative to centre

// Card t=0 sits so the wordmark reveal (slide t0.40-0.60) ends on outro beat 8 (slam 2):
// CARD_OFF = 111 - 79 = 32 -> landing t0.28 = f69 = outro beat 5.
const CARD_OFF = local.outro(8) - Math.round(0.6 * 131);

// shrink 5.4 -> 1 (inOutCubic, t0.02-0.28) with the +6% sin brake (t0.26-0.37)
const scaleAt = (t: number) => {
  const k = seg(t, 0.02, 0.28, E.inOutCubic);
  const brake = Math.sin(seg(t, 0.26, 0.37) * Math.PI) * 0.06;
  return lerp(k, 5.4, 1) * (1 + brake);
};
const spinAt = (t: number) => -150 * seg(t, 0.0, 0.3, E.outCubic);

const arcPath = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
};

const Arcs: React.FC<{ a0: number; a1: number; col: string; w: number; opacity: number }> = ({ a0, a1, col, w, opacity }) => (
  <g opacity={opacity}>
    {[
      [a0, a1],
      [a0 + 180, a1 + 180],
    ].map(([b0, b1], i) => (
      <path key={i} d={arcPath(15, 15, 10.5, b0, b1)} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" />
    ))}
  </g>
);

export const Outro: React.FC<OutroProps> = (props) => {
  const p = { ...OUTRO_DEFAULTS, ...props };
  const frame = useCurrentFrame();
  const t = Math.min(1, Math.max(0, (frame - CARD_OFF) / 131));
  const CX = STAGE_W / 2;
  const CY = p.lockY;

  // ---- pre-roll (before the card's t = 0): hard cut on outro beat 0 straight to the big ring + disc
  // (no blank paper frame), which ease from 0.88 to the card's t=0 size so t=0 does not pop ----
  const preIn = 1;
  const preScale = lerp(ramp(frame, 0, CARD_OFF, EASE.out), 0.88, 1);
  // Pre-roll spin: the cut ring is already turning from f0 (ease-in from rest) and reaches the card's
  // t=0 spin velocity (1500/131 deg/f) exactly at CARD_OFF, so there is no frozen ring after the cut
  // and no velocity jump when the card's own outCubic spin takes over. 0 from CARD_OFF on.
  const PRE_SPIN = ((1500 / 131) * CARD_OFF) / 2; // deg; d/df of PRE_SPIN*(1-u^2) at u=1 = -1500/131
  const preU = Math.min(1, frame / CARD_OFF);
  const preSpin = PRE_SPIN * (1 - preU * preU);

  // ---- card state ----
  const s = scaleAt(t) * preScale;
  const spin = spinAt(t) + preSpin;
  const shift = seg(t, 0.34, 0.47, E.inOutCubic) * SHIFT;
  const heal = seg(t, 0.1, 0.28, E.inOutQuad);
  const markIn = seg(t, 0.24, 0.32, E.inOutQuad);
  const ds = Math.abs(scaleAt(t) - scaleAt(t - DT));
  const trail = frame > CARD_OFF ? Math.min(1, ds / 0.35) : 0;
  const wave = seg(t, 0.28, 0.46, E.outCubic);
  const haloR = lerp(seg(t, 0.02, 0.3, E.inOutCubic), 150, 34) * preScale;
  const haloA = (0.5 - 0.32 * seg(t, 0.3, 0.5, E.outCubic)) * preIn;

  // ---- wordmark reveal: the pill slides out from behind the icon (playful landing), masked at the
  // icon centre; the word inside keeps the card's 8 -> 0 drift + 2.5 px focus pull as one unit ----
  const slide = ramp(t, 0.4, 0.2, EASE.slap); // t0.40-0.60
  const word = seg(t, 0.44, 0.6, E.outCubic); // text crisp on the hit
  const pillLeftFinal = CX + ROW_LEFT; // design px
  const clipLeft = CX + shift; // current icon centre
  const pillTravel = PILL_W + GAP + ICON_VIS / 2 + 2 * PILL_RIM;
  const pillLeft = pillLeftFinal - (1 - slide) * pillTravel;

  // ---- slam 2: the single whole-frame impact, on outro beat 8 ----
  const hit = local.outro(8);
  const punch =
    frame < hit ? 0 : frame < hit + 2 ? (frame - hit) / 2 : 1 - ramp(frame, hit + 2, 12, EASE.out);
  const camScale = 1 + 0.02 * punch;

  // ---- copy hierarchy (native px), entering only after the lockup is complete, one per beat ----
  // headline: whole-line sticker slap on outro beat 9 (27 f, settled f152)
  const HEAD = local.outro(9); // f125
  const headIn = ramp(frame, HEAD, 27, EASE.slap);
  const headOp = ramp(frame, HEAD, 8, EASE.out);
  // Store pill + privacy line: the card's whole-line tagline grammar (opacity outQuad 0.12 t-span =
  // 16 f, rise 3 design px outCubic over 0.14 t-span = 18 f), on beat 10 and half a beat later.
  const TAG = local.outro(10); // f138 -> settled f156
  const PRIV = Math.round((local.outro(10) + local.outro(11)) / 2); // f145 -> settled f163
  const tagOp = ramp(frame, TAG, 16, E.outQuad);
  const tagY = lerp(ramp(frame, TAG, 18, E.outCubic), 12, 0);
  const privOp = ramp(frame, PRIV, 16, E.outQuad);
  const privY = lerp(ramp(frame, PRIV, 18, E.outCubic), 12, 0);
  // credit: lowest hierarchy, last, a plain fade on beat 11 (settled f168; hold f168-f221 = 1.8 s)
  const CREDIT = local.outro(11); // f152
  const creditOp = ramp(frame, CREDIT, 16, EASE.out);

  const icon = (sc: number, rot: number, opacity: number, ghost = false) => (
    <div
      style={{
        position: 'absolute',
        left: CX,
        top: CY,
        width: ICON,
        height: ICON,
        margin: `${-ICON / 2}px 0 0 ${-ICON / 2}px`,
        transform: `translateX(${shift}px) scale(${sc})`,
        opacity,
      }}
    >
      {/* inner layer: only the cut ring spins; the mark never rotates */}
      <svg
        viewBox="0 0 30 30"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', transform: `rotate(${rot}deg)` }}
      >
        <Arcs a0={-32} a1={122} col={p.ringHaloColor} w={6.5} opacity={1 - heal} />
        {!ghost && (
          <Arcs a0={-32} a1={122} col={heal > 0.5 ? p.accent : '#5b9cf0'} w={3.4} opacity={(1 - heal * 0.75) * (1 - markIn)} />
        )}
        {!ghost && <circle cx={15} cy={15} r={10.5} fill="none" stroke={p.accent} strokeWidth={5.5} opacity={heal * (1 - markIn)} />}
      </svg>
      {!ghost && markIn > 0 && (
        <div
          style={{
            position: 'absolute',
            left: (ICON - MARK) / 2,
            top: (ICON - MARK) / 2,
            width: MARK,
            height: MARK,
            opacity: markIn,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: (MARK - DISC) / 2,
              top: (MARK - DISC) / 2,
              width: DISC,
              height: DISC,
              borderRadius: '50%',
              background: '#fff',
              boxShadow: `0 0 0 ${RIM}px #fff, 0 1.5px 3.5px ${RIM}px rgba(0,0,0,.14)`,
            }}
          />
          <Img src={staticFile('textures/icon128.png')} style={{ position: 'absolute', inset: 0, width: MARK, height: MARK }} />
        </div>
      )}
    </div>
  );

  return (
    <AbsoluteFill style={{ transform: `scale(${camScale})` }}>
      <Paper />

      {/* card layer: 480x270 design px, CSS zoom x4 */}
      <AbsoluteFill>
        <div style={{ position: 'absolute', left: 0, top: 0, width: STAGE_W, height: 270, zoom: ZOOM, overflow: 'visible' }}>
          {/* flat pastel disc (the card's energy halo, no gradient glow) */}
          <div
            style={{
              position: 'absolute',
              left: CX + shift - haloR,
              top: CY - haloR,
              width: haloR * 2,
              height: haloR * 2,
              borderRadius: '50%',
              background: p.haloColor,
              opacity: haloA,
            }}
          />
          {/* single shockwave on the landing */}
          {wave > 0 && wave < 1 && (
            <div
              style={{
                position: 'absolute',
                left: CX - lerp(wave, 16, 70),
                top: CY - lerp(wave, 16, 70),
                width: lerp(wave, 32, 140),
                height: lerp(wave, 32, 140),
                borderRadius: '50%',
                boxSizing: 'border-box',
                border: `${lerp(wave, 0.9, 0.25)}px solid rgba(15,107,219,${(0.55 * (1 - wave)).toFixed(3)})`,
              }}
            />
          )}
          {/* wordmark pill: slides out from behind the icon, clipped at the icon centre */}
          <div
            style={{
              position: 'absolute',
              left: clipLeft,
              top: CY - 30,
              width: STAGE_W - clipLeft,
              height: 60,
              overflow: 'hidden',
            }}
          >
            {slide > 0 && (
              <div
                style={{
                  position: 'absolute',
                  left: pillLeft - clipLeft,
                  top: 30 - PILL_H / 2,
                  width: PILL_W,
                  height: PILL_H,
                  borderRadius: 999,
                  background: p.accent,
                  boxShadow: `0 0 0 ${PILL_RIM}px #fff, 0 1px 2.5px ${PILL_RIM}px rgba(0,0,0,.15)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <span
                  style={{
                    color: '#fff',
                    fontFamily: FONT,
                    fontWeight: 800,
                    fontSize: WORD_SIZE,
                    lineHeight: 1,
                    letterSpacing: 0.3,
                    whiteSpace: 'pre',
                    marginTop: -1,
                    transform: `translateX(${lerp(word, 8, 0)}px)`,
                    filter: word < 0.999 ? `blur(${lerp(word, 2.5, 0).toFixed(2)}px)` : undefined,
                  }}
                >
                  {p.wordmark}
                </span>
              </div>
            )}
          </div>
          {/* motion-trail ghosts (pastel arcs only), then the icon on top */}
          {trail > 0.02 && icon(scaleAt(t - 2 * DT) * preScale, spinAt(t - 2 * DT), 0.16 * trail, true)}
          {trail > 0.02 && icon(scaleAt(t - DT) * preScale, spinAt(t - DT), 0.3 * trail, true)}
          {icon(s, spin, preIn)}
        </div>
      </AbsoluteFill>

      {/* copy hierarchy below the lockup (native px) */}
      <AbsoluteFill style={{ fontFamily: FONT, fontWeight: 800, textTransform: 'lowercase' }}>
        {/* headline: whole-line sticker slap on outro beat 9, after the lockup */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: p.headlineY,
            display: 'flex',
            justifyContent: 'center',
            opacity: headOp,
            transform: `translateY(-50%) translateY(${lerp(headIn, 46, 0)}px) scale(${lerp(headIn, 0.9, 1)})`,
          }}
        >
          <div style={{ fontSize: p.headlineSize, lineHeight: 1.1, letterSpacing: '-0.02em', whiteSpace: 'pre', color: p.ink }}>
            {p.headline}
          </div>
        </div>
        {/* store pill (the card's tagline slot) */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: p.storePillY,
            display: 'flex',
            justifyContent: 'center',
            opacity: tagOp,
            transform: `translateY(-50%) translateY(${tagY}px)`,
          }}
        >
          <div
            style={{
              background: p.accent,
              color: '#fff',
              fontSize: p.storePillSize,
              lineHeight: 1,
              letterSpacing: '0.01em',
              padding: `${Math.round(p.storePillSize * 0.42)}px ${Math.round(p.storePillSize * 0.95)}px ${Math.round(p.storePillSize * 0.48)}px`,
              borderRadius: 999,
              boxShadow: PILL_SHADOW,
              transform: 'rotate(-1deg)',
              whiteSpace: 'pre',
            }}
          >
            {p.storePill}
          </div>
        </div>
        {/* privacy line */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: p.privacyY,
            textAlign: 'center',
            color: p.mute,
            fontSize: p.privacySize,
            fontWeight: 700,
            lineHeight: 1,
            opacity: privOp,
            transform: `translateY(-50%) translateY(${privY}px)`,
          }}
        >
          {p.privacy}
        </div>
        {/* credit: bottom edge, lowest hierarchy, keeps its own casing */}
        <div
          style={{
            position: 'absolute',
            left: 40,
            right: 40,
            bottom: 26,
            textAlign: 'center',
            color: p.mute,
            fontSize: p.creditSize,
            fontWeight: 600,
            lineHeight: 1.2,
            textTransform: 'none',
            opacity: creditOp * 0.95,
          }}
        >
          {p.credit}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
