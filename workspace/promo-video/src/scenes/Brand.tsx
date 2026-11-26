// Shot 1 — brand open (4 beats, ~56 f).
// Cards: icon-field-colorize (opening) + type-entrance-moves / letter-drop-physics (typography),
// re-skinned to the Sticker Sheet look (paper + dot grid, pastel stickers, white 5 px rims, soft shadows, no glow).
//
// Frame map (local; B1 = local.brand(1) ≈ 14, B2 = local.brand(2) ≈ 28):
//   0–8     white wordmark pill slaps on (cubic-bezier(.34,1.56,.64,1), peak ≈1.08, −1° tilt)
//   0–~11   170 grey tab-icon tiles pop in from the centre outwards (6 batches)
//   0–7     letters start falling (accelerating stagger), first contacts 10–17, settle by ~27
//   B1−5…B1 icon layer "inhales" 12 %, recovers as the first wave arrives
//   B1…~B2  4 slanted colour waves (sky → lilac → pink → peach) flip the field, top-down clip fill + pop + flash
//   B2−2    letters inhale +0.06; B2 collective snap (6 f snappy), rotation zeroes (8 f overshoot) by B2+8
//   B2+4    subtitle sticker rises in (18 f)
//   B2+8…   stillness: wordmark and pills locked; only the slow field push-in continues
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { Paper } from '../Paper';
import { C, CARD_SHADOW, EASE, FONT, PILL_SHADOW, clamp01, mix, mulberry32, ramp } from '../tokens';
import { local } from '../timing';

// ───────────────────────── context-level params (workbench) ─────────────────────────
export const BRAND_DEFAULTS = {
  word: 'music tuner',
  subtitle: 'for youtube + youtube music',
  letterColor: C.accent as string,
  fontSize: 160,
  tracking: -0.03, // em; card's -0.04 was tuned for SF Pro
  subtitleSize: 36,
  subtitleColor: C.mute as string,
  pillPadX: 92,
  pillHeight: 200,
  pillCy: 492, // pill centre (px)
  subGap: 34, // gap between wordmark pill and subtitle pill
  waveColors: [C.sky, C.lilac, C.pink, C.peach] as string[],
};
export type BrandProps = Partial<typeof BRAND_DEFAULTS>;

// ───────────────────────── fixed motion constants ─────────────────────────
// Beat anchors (derived from the BGM grid, not hard-coded)
const B1 = local.brand(1);
const B2 = local.brand(2);

// Icon field (card geometry kept: 17×10 = 170, cell 108×106, tile 66, odd rows offset)
const COLS = 17;
const ROWS = 10;
const CELL_X = 108;
const CELL_Y = 106;
const TILE = 66;
const GLYPH = 32;
const RADIUS = 20;
const X0 = (1920 - ((COLS - 1) * CELL_X + CELL_X / 2 + TILE)) / 2;
const Y0 = (1080 - ((ROWS - 1) * CELL_Y + TILE)) / 2;
const SEED = 20260718;
const FLIP = 4; // per-tile flip frames (card value)
const POP = 0.22; // 1.22× sine pop (card value)
const FLASH_F = 5; // white screen flash after full cover (card value)
const FLASH_A = 0.45;
// Compressed wave timing (the card's "original film ~12 f" tier): row diff, column tilt, jitter
const ROW_DIFF = 0.6;
const COL_TILT = 0.12;
const JITTER = 0.8;
const WAVE_FROM_ROW = [0, 3, 5, 8];
const WAVE_OFFSET = [0, 2, 4, 6];
const UNLIT_FILL = '#efefec';
const GRAYS = ['#c4c4bf', '#b5b5b0', '#d0d0cb'];

// The 7 real tab icons (workspace/extension/content/panel.js ICONS) + note + vinyl, all 24-unit stroke paths.
const SHAPES: string[][] = [
  ['M9 3v7a3 3 0 0 0 6 0V3', 'M12 13v8'], // tune
  ['M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z', 'M6 11a6 6 0 0 0 12 0', 'M12 17v4'], // karaoke
  ['M13 2L4 14h7l-1 8 9-12h-7z'], // fx
  ['M4 8c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z', 'M4 8v8c0 1.7 3.6 3 8 3s8-1.3 8-3V8'], // beats
  ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'], // pads
  ['M17 2l3 3-3 3', 'M3 11V9a4 4 0 0 1 4-4h13', 'M7 22l-3-3 3-3', 'M21 13v2a4 4 0 0 1-4 4H4'], // loops
  [
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  ], // settings
  ['M9 18V5l11-2v13', 'M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', 'M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'], // note
  ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0z'], // vinyl
];

type RGB = [number, number, number];
const hexRgb = (hex: string): RGB => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const shade = (c: RGB, k: number): RGB => c.map((v) => Math.round(Math.max(0, Math.min(255, v + k * 255)))) as RGB;
const css = (c: RGB, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// Per-icon deterministic attributes (three draws per icon, as in the card)
const rnd = mulberry32(SEED);
const ICONS = Array.from({ length: ROWS * COLS }, (_, idx) => {
  const r = Math.floor(idx / COLS);
  const c = idx % COLS;
  const r1 = rnd();
  const r2 = rnd();
  const r3 = rnd();
  const x = X0 + c * CELL_X + (r % 2) * (CELL_X / 2);
  const y = Y0 + r * CELL_Y;
  const d = Math.hypot(x + TILE / 2 - 960, y + TILE / 2 - 540) / Math.hypot(960, 540);
  const batch = Math.min(5, Math.floor((d * 0.75 + r1 * 0.35) * 6));
  return {
    r, c, x, y,
    t0: batch * 1.5 + r2 * 1.5,
    gray: GRAYS[Math.floor(r2 * GRAYS.length)],
    jit: (r1 - 0.5) * 0.08,
    shape: SHAPES[Math.floor(r3 * SHAPES.length) % SHAPES.length],
    arrive: WAVE_FROM_ROW.map((fromRow, w) => ({ w, fromRow, at: B1 + WAVE_OFFSET[w] + (r - fromRow) * ROW_DIFF + c * COL_TILT + r3 * JITTER }))
      .filter((a) => r >= a.fromRow),
  };
});

const Glyph: React.FC<{ paths: string[]; color: string }> = ({ paths, color }) => (
  <svg viewBox="0 0 24 24" width={GLYPH} height={GLYPH} style={{ display: 'block' }} fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
    {paths.map((d, i) => <path key={i} d={d} />)}
  </svg>
);

// One tile. tint = null → unlit ("not yet stickered"); lit → pastel sticker with white rim + soft shadow.
// glowK (card's 12 f glow overshoot) drives the shadow and a 2 px lift instead of a glow.
const tileShadow = (glowK: number) => `0 ${(6 * glowK).toFixed(1)}px ${(14 * glowK).toFixed(1)}px rgba(0,0,0,.14)`;
const tileLift = (glowK: number) => `translateY(${(-2 * ((glowK - 1) / 1.2)).toFixed(2)}px)`;
const Tile: React.FC<{ paths: string[]; gray: string; tint: RGB | null; glowK: number; shadow?: boolean }> = ({ paths, gray, tint, glowK, shadow = true }) => {
  const lit = tint !== null;
  return (
    <div style={{
      position: 'absolute', left: 0, top: 0, width: TILE, height: TILE, borderRadius: RADIUS,
      background: lit ? css(tint) : UNLIT_FILL,
      boxShadow: lit
        ? `0 0 0 5px #fff${shadow ? `, ${tileShadow(glowK)}` : ''}`
        : 'inset 0 0 0 1px rgba(0,0,0,.06)',
      transform: lit ? tileLift(glowK) : undefined,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <Glyph paths={paths} color={lit ? 'rgba(0,0,0,.86)' : gray} />
    </div>
  );
};

const CLIP_PAD = 6; // clip box bleed so the white 5 px rim fills top-down with the colour (the drop shadow stays outside the clip)

const IconField: React.FC<{ frame: number; duration: number; waves: RGB[] }> = ({ frame, duration, waves }) => {
  const inhale = ramp(frame, B1 - 5, 5, EASE.smooth) * (1 - ramp(frame, B1, 4, EASE.out));
  const rowLit = new Array(ROWS).fill(0);
  const rowColor: (RGB | null)[] = new Array(ROWS).fill(null);

  const tiles = ICONS.map((ic) => {
    const op = ramp(frame, ic.t0, 5, EASE.out);
    if (op <= 0) return null;
    const appearScale = mix(0.6, 1, ramp(frame, ic.t0, 9, EASE.overshoot));
    const lift = (1 - ramp(frame, ic.t0, 9, EASE.snappy)) * 8;
    let prev: RGB | null = null;
    let cur: RGB | null = null;
    let p = 0;
    let since = -1;
    for (const a of ic.arrive) {
      const q = clamp01((frame - a.at) / FLIP);
      if (q > 0) { prev = cur; cur = shade(waves[a.w], ic.jit); p = q; since = frame - a.at; }
    }
    if (cur) { rowLit[ic.r] += 1 / COLS; rowColor[ic.r] = cur; }
    const flipping = p > 0 && p < 1;
    const pop = flipping ? 1 + Math.sin(p * Math.PI) * POP : 1;
    const flash = since >= FLIP ? Math.max(0, 1 - (since - FLIP) / FLASH_F) : 0;
    const glowK = since >= 0 ? 1 + 1.2 * Math.max(0, 1 - since / 12) : 1;
    return (
      <div key={`${ic.r}-${ic.c}`} style={{
        position: 'absolute', left: ic.x, top: ic.y + lift, width: TILE, height: TILE,
        opacity: op, transform: `scale(${(appearScale * pop).toFixed(4)})`,
      }}>
        <Tile paths={ic.shape} gray={ic.gray} tint={flipping ? prev : cur} glowK={glowK} />
        {flipping && (
          // Drop shadow of the arriving sticker: outside the clip (a clipped blur would show a hard edge), eased in with the fill.
          <div style={{
            position: 'absolute', left: 0, top: 0, width: TILE, height: TILE, borderRadius: RADIUS,
            boxShadow: tileShadow(glowK), transform: tileLift(glowK), opacity: prev ? 0 : EASE.out(p),
          }} />
        )}
        {flipping && (
          // New colour (with its rim) fills top-down in the wave direction: a clip wipe, never an opacity crossfade.
          <div style={{
            position: 'absolute', left: -CLIP_PAD, top: -CLIP_PAD, width: TILE + 2 * CLIP_PAD, height: TILE + 2 * CLIP_PAD,
            clipPath: `inset(0 0 ${((1 - EASE.out(p)) * 100).toFixed(2)}% 0)`,
          }}>
            <div style={{ position: 'absolute', left: CLIP_PAD, top: CLIP_PAD, width: TILE, height: TILE }}>
              <Tile paths={ic.shape} gray={ic.gray} tint={cur} glowK={glowK} shadow={false} />
            </div>
          </div>
        )}
        {flash > 0 && (
          <div style={{
            position: 'absolute', left: 0, top: 0, width: TILE, height: TILE, borderRadius: RADIUS, mixBlendMode: 'screen',
            background: `rgba(255,244,226,${(FLASH_A * flash).toFixed(3)})`,
          }} />
        )}
      </div>
    );
  });

  const push = 1 + 0.013 * ramp(frame, 0, duration, EASE.smooth);
  return (
    <AbsoluteFill style={{ transform: `scale(${push.toFixed(5)})` }}>
      {/* Light spill → flat pastel row bands on the paper (card geometry: 2.2 cells, centred on the row) */}
      {rowColor.map((c, r) => c && (
        <div key={r} style={{
          position: 'absolute', left: -100, right: -100, top: Y0 + r * CELL_Y + TILE / 2 - CELL_Y * 1.1, height: CELL_Y * 2.2,
          background: `linear-gradient(180deg, ${css(c, 0)} 0%, ${css(c, 0.45 * rowLit[r])} 50%, ${css(c, 0)} 100%)`,
        }} />
      ))}
      <AbsoluteFill style={{ opacity: 1 - 0.12 * inhale }}>{tiles}</AbsoluteFill>
    </AbsoluteFill>
  );
};

// ───────────────────────── letter drop (card physics, time-scaled ≈0.42) ─────────────────────────
const PAD = 200; // blur-layer bleed
const DROP = 720;
const T_FALL = 10;
const T_B1 = 7;
const T_B2 = 3;
const STAGGER = 7; // first letter f0, last f7 (accelerating)
const SNAP = B2;
const SNAP_DUR = 6;
const TILT_MAX = 12; // ±6°
// Funnel Display: ascent 1200 / descent 300 on 1200 upm → at lineHeight 1 the baseline sits 0.875 em below the line-box top.
const BASE_EM = 0.875;
const INK_MID_EM = 0.58; // optical centre of the lowercase ink (ascender top ≈0.26 em, baseline 0.875 em)

const h = (n: number) => {
  const s = Math.sin(n * 127.3) * 43758.5453;
  return s - Math.floor(s);
};
const dropY = (t: number): number => {
  if (t <= 0) return -DROP;
  if (t < T_FALL) return -DROP + DROP * (t / T_FALL) ** 2; // gravity
  if (t < T_FALL + T_B1) { const u = (t - T_FALL) / T_B1; return -DROP * 0.3 * 4 * u * (1 - u); } // bounce 1: 30 %
  if (t < T_FALL + T_B1 + T_B2) { const u = (t - T_FALL - T_B1) / T_B2; return -DROP * 0.09 * 4 * u * (1 - u); } // bounce 2: 9 %
  return 0;
};
const IMPACTS: [number, number][] = [[T_FALL, 1], [T_FALL + T_B1, 0.45], [T_FALL + T_B1 + T_B2, 0.18]];
const squashAt = (t: number) => {
  let s = 0;
  for (const [t0, k] of IMPACTS) {
    const d = t - t0;
    if (d < 0 || d > 16) continue;
    s += k * Math.exp(-d / 2.6) * Math.cos(d * 0.85);
  }
  return s;
};

// Directional speed blur (video-shotcraft demos/_fixtures/Polish.tsx SpeedBlur)
const SpeedBlur: React.FC<{ vx: number; vy?: number; amount?: number; max?: number; children: React.ReactNode }> = ({ vx, vy = 0, amount = 0.45, max = 36, children }) => {
  const rid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const sd = Math.min(max, Math.hypot(vx, vy) * amount);
  const fill: React.CSSProperties = { position: 'absolute', inset: 0 };
  if (sd < 0.35) return <div style={fill}>{children}</div>;
  const deg = (Math.atan2(vy, vx) * 180) / Math.PI;
  const id = `speedblur-${rid}`;
  return (
    <div style={fill}>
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

// ───────────────────────── scene ─────────────────────────
export const Brand: React.FC<BrandProps> = (props) => {
  const P = { ...BRAND_DEFAULTS, ...props };
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const waves = P.waveColors.map(hexRgb);

  const SIZE = P.fontSize;
  const BASE = Math.round(SIZE * BASE_EM);
  const ROW_TOP = Math.round(P.pillCy - SIZE * INK_MID_EM);
  const HALF_W = SIZE * 0.27; // corner-on-ground lift (card: 48 at 176 px)
  const textStyle: React.CSSProperties = {
    fontFamily: FONT, fontSize: SIZE, fontWeight: 800, lineHeight: 1, letterSpacing: `${P.tracking}em`, whiteSpace: 'pre',
  };

  // Pill slap-on: 0.18 → 1 on cubic-bezier(.34,1.56,.64,1) peaks at ≈1.08
  const pillS = mix(0.18, 1, ramp(frame, 0, 8, EASE.slap));
  const pillOp = ramp(frame, 0, 3, EASE.out);
  const pillRot = mix(-4, -1, ramp(frame, 0, 8, EASE.out));

  // Collective snap on B2
  const inhale = ramp(frame, SNAP - 2, 2, EASE.out);
  const snap = ramp(frame, SNAP, SNAP_DUR, EASE.snappy);
  const snapRot = ramp(frame, SNAP, SNAP_DUR + 2, EASE.overshoot);
  const pulse = 0.06 * inhale * (1 - snap);
  const sub = ramp(frame, SNAP + 4, 18, EASE.out);

  const chars = P.word.split('');
  const glyphIdx: number[] = [];
  let n = 0;
  for (const ch of chars) glyphIdx.push(ch === ' ' ? -1 : n++);
  const startOf = (i: number) => (n <= 1 ? 0 : STAGGER * (1 - Math.pow(1 - i / (n - 1), 1.5)));

  const subTop = P.pillCy + P.pillHeight / 2 + P.subGap;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Paper />
      <IconField frame={frame} duration={durationInFrames} waves={waves} />

      {/* Wordmark group: −1° sticker tilt shared by the pill (floor) and the letters */}
      <AbsoluteFill style={{ transform: 'rotate(-1deg)', transformOrigin: `960px ${P.pillCy}px` }}>
        {/* White sticker pill — the readability layer (replaces the card's dark scrim). Sized by a hidden copy of the word. */}
        <div style={{
          position: 'absolute', left: '50%', top: P.pillCy - P.pillHeight / 2, height: P.pillHeight,
          padding: `0 ${P.pillPadX}px`, borderRadius: 999, background: C.white, boxShadow: CARD_SHADOW,
          display: 'flex', alignItems: 'center',
          opacity: pillOp,
          transform: `translateX(-50%) rotate(${(pillRot + 1).toFixed(3)}deg) scale(${pillS.toFixed(4)})`,
        }}>
          <span style={{ ...textStyle, visibility: 'hidden' }}>{P.word}</span>
        </div>

        {/* Letters: flex slots at natural widths; all motion is transform-only. No overflow clipping anywhere. */}
        <div style={{
          position: 'absolute', left: 0, right: 0, top: ROW_TOP, height: SIZE,
          display: 'flex', justifyContent: 'center', color: P.letterColor, ...textStyle,
        }}>
          {chars.map((ch, k) => {
            const i = glyphIdx[k];
            if (i < 0) return <span key={k} style={{ display: 'inline-block' }}>{' '}</span>; // fixed slot, never drops
            const t = frame - startOf(i);
            const y = dropY(t);
            const vy = dropY(t + 0.5) - dropY(t - 0.5);
            const air = -y;
            const tiltTarget = (h(i + 1) - 0.5) * TILT_MAX;
            const landP = EASE.out(clamp01((t - T_FALL) / 6));
            const rot = tiltTarget * landP * (1 - snapRot);
            const jitter = -Math.sin((Math.abs(rot) * Math.PI) / 180) * HALF_W;
            const stretch = Math.min(1, Math.abs(vy) / 60) * 0.1 * (t < T_FALL ? 1 : 0.6);
            const sq = squashAt(t);
            const sy = (1 + stretch) * (1 - 0.2 * sq) + pulse;
            const sx = (1 - stretch * 0.55) * (1 + 0.15 * sq) + pulse;
            const lift = clamp01(air / 420);
            const shOp = (t < 0 ? 0 : 0.2) * (1 - lift * 0.85) * clamp01((t + 2) / 8);
            const shW = mix(0.74, 1.3, lift) * (1 + 0.12 * Math.max(0, sq));
            const shBlur = mix(7, 28, lift);
            return (
              <span key={k} style={{ position: 'relative', display: 'inline-block' }}>
                <span style={{ visibility: 'hidden' }}>{ch}</span>
                {/* contact shadow on the pill floor */}
                <div style={{
                  position: 'absolute', left: '50%', top: BASE - 7, width: '84%', height: 14,
                  transform: `translateX(-50%) scaleX(${shW.toFixed(3)})`,
                  borderRadius: '50%', background: 'rgba(0,0,0,1)', opacity: shOp, filter: `blur(${shBlur.toFixed(1)}px)`,
                }} />
                <div style={{
                  position: 'absolute', left: -PAD, right: -PAD, top: -PAD, bottom: -PAD,
                  transform: `translateY(${(y + jitter).toFixed(2)}px)`,
                }}>
                  <SpeedBlur vx={0} vy={vy} amount={t < T_FALL ? 0.26 : 0.12} max={16}>
                    <div style={{
                      position: 'absolute', left: PAD, right: PAD, top: PAD, bottom: PAD, textAlign: 'center',
                      transform: `rotate(${rot.toFixed(3)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
                      transformOrigin: '50% 86%',
                    }}>
                      {ch}
                    </div>
                  </SpeedBlur>
                </div>
              </span>
            );
          })}
        </div>
      </AbsoluteFill>

      {/* Subtitle sticker: rises in after the snap */}
      <div style={{
        position: 'absolute', left: '50%', top: subTop,
        transform: `translateX(-50%) translateY(${((1 - sub) * 10).toFixed(2)}px) rotate(1deg)`,
        opacity: sub,
        padding: '12px 30px', borderRadius: 999, background: C.white, boxShadow: PILL_SHADOW,
        // Neutral-positive tracking: at -0.01em the 800-weight "u" and "b" touch and "youtube" reads as "youtu.be".
        fontFamily: FONT, fontWeight: 800, fontSize: P.subtitleSize, lineHeight: 1.1, letterSpacing: '0.01em',
        color: P.subtitleColor, whiteSpace: 'nowrap',
      }}>
        {P.subtitle}
      </div>
    </AbsoluteFill>
  );
};
