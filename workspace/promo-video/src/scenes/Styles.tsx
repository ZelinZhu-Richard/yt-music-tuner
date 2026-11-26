// Shot 7: "15 styles" (8 BGM beats, ~111 f).
// Card: beat-step-list-theme-cycle (rhythm), re-skinned to the Sticker Sheet look per analysis/card-notes.json.
// Three channels locked to ONE clock: the theme-name list steps up one row (the pill stays fixed and catches the
// name as a lens), the pill colour, and the flat pastel field. The real panel screenshot (theme-<id>.png) swaps on
// the same step inside a fixed sticker frame, and a swatch fan behind it flips its front card away on each beat.
//
// Frame map (local; Bk = local.styles(k) = 0, 14, 27, 41, 55, 69, 83, 97; shot = 111 f):
//   0–10    entrance on the playful bezier: pill opens, list rises in, panel slaps on (-1° tilt), fan deals out,
//           "15 styles." headline and the style counter land. Sticker Sheet already sits in the pill (beat 0).
//   B1..B7  one jump per beat, first JUMP=6 f with snap = 1-(1-x)^3.2, the rest of each beat fully static:
//           list +1 row, pill colour / width / squash / hit, field tint, panel screenshot, fan flip, counter.
//           B1 bubblegum · B2 candy · B3 boombox · B4 rave · B5 pixel · B6 jukebox · B7 night drive
//   B5, B6, B7  "pick" / "your" / "vibe." land after "15 styles." on the same clock (line complete at B7 + 6).
//   B7+6..110  hold: "15 styles. pick your vibe." / night drive.
import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Paper } from '../Paper';
import { C, CARD_SHADOW, EASE, FONT, PILL_SHADOW, clamp01, mix, ramp } from '../tokens';
import { SHOTS, local } from '../timing';
import { SpeedBlur, velocity } from './styles/SpeedBlur';
import { useThemeFonts } from './styles/themeFonts';

// ───────────────────────── theme data ─────────────────────────
type ThemeRow = {
  id: string; // capture/panel/theme-<id>.png
  name: string; // lowercase theme name in the list
  pill: string; // pill fill (the theme's signature colour)
  ink: string; // name colour inside the pill
  field: string; // flat pastel paper tint (all ≈ same lightness, no flashes)
  r: string; // panel radius in CSS px (themes.json)
  font: React.CSSProperties; // the theme's own display font (panel-styles.js fonts[0])
  inkW: number; // measured ink width of `name` in `font` at FS (Chromium, fonts loaded)
  dy?: number; // optical baseline nudge inside the pill (px), for fonts with deep descenders
};

// Cycled on beats 0..7. inkW re-measured for FS=92 (card pitfall: re-measure on font/size change).
const THEMES: ThemeRow[] = [
  { id: 'sticker', name: 'sticker sheet', pill: '#0F6BDB', ink: '#ffffff', field: '#cfe8ff', r: '26px',
    font: { fontFamily: FONT, fontWeight: 800, letterSpacing: '-0.03em' }, inkW: 533 },
  { id: 'bubblegum', name: 'bubblegum deck', pill: '#def915', ink: '#0a0a0a', field: '#ffd6e7', r: '28px',
    font: { fontFamily: "'MT Bricolage', sans-serif", fontWeight: 800, letterSpacing: '-0.035em' }, inkW: 642 },
  { id: 'candy', name: 'candy arcade', pill: '#f53fd6', ink: '#0a0a0a', field: '#fff1b8', r: '30px',
    font: { fontFamily: "'MT Gabarito', sans-serif", fontWeight: 900, letterSpacing: '-0.02em' }, inkW: 531 },
  { id: 'boombox', name: 'boombox', pill: '#de194b', ink: '#ffffff', field: '#ffe0cc', r: '22px',
    font: { fontFamily: "'MT Anybody', sans-serif", fontWeight: 800, fontStretch: '112%', letterSpacing: '-0.02em' }, inkW: 521 },
  { id: 'rave', name: 'rave flyer', pill: '#1423b8', ink: '#ffe14a', field: '#d9ddff', r: '0',
    font: { fontFamily: "'MT Anybody', sans-serif", fontWeight: 900, fontStretch: '118%', letterSpacing: '-0.01em' }, inkW: 644 },
  { id: 'pixel', name: 'pocket pixel', pill: '#0f1f10', ink: '#c6f19d', field: '#d9f7c8', r: '20px 20px 60px 20px',
    font: { fontFamily: "'MT Pixelify', sans-serif", fontWeight: 700, letterSpacing: '0em' }, inkW: 560 },
  { id: 'jukebox', name: 'jukebox', pill: '#24338f', ink: '#fff4d6', field: '#ffedc4', r: '170px 170px 24px 24px',
    font: { fontFamily: "'MT Fraunces', serif", fontWeight: 900, letterSpacing: '-0.02em', fontVariationSettings: "'SOFT' 100" }, inkW: 310, dy: -6 }, // Fraunces 'j' tail otherwise kisses the pill edge
  { id: 'nightdrive', name: 'night drive', pill: '#0B0B1E', ink: '#ECEBFF', field: '#eadcff', r: '18px',
    font: { fontFamily: "'MT Sora', sans-serif", fontWeight: 700, letterSpacing: '-0.03em' }, inkW: 488 },
];

// Swatch-fan cards: the themes after the active one (the cycled ones, then the rest of the 15 so the deck
// still shows variety after the last beat). Colours from public/capture/panel/themes.json (swatch[0] = panel bg).
type FanCard = { bg: string; swatch: string[]; r: string };
const FAN: FanCard[] = [
  { bg: '#f7f7f5', swatch: ['#0F6BDB', '#ffd6e7', '#cfe8ff', '#d9f7c8'], r: '26px' }, // sticker (index 0, never shown)
  { bg: '#ff87ab', swatch: ['#def915', '#0a0a0a', '#ffffff', '#ff87ab'], r: '28px' }, // bubblegum
  { bg: '#ffd249', swatch: ['#f53fd6', '#35d0ff', '#7cf08a', '#0a0a0a'], r: '30px' }, // candy
  { bg: '#ff8126', swatch: ['#6bc7f5', '#c6f24e', '#de194b', '#111111'], r: '22px' }, // boombox
  { bg: '#1423b8', swatch: ['#1fc27a', '#ffe14a', '#ffffff', '#06103f'], r: '0' }, // rave
  { bg: '#e3e2da', swatch: ['#c6f19d', '#0f1f10', '#ff488b', '#ffffff'], r: '20px 20px 60px 20px' }, // pixel
  { bg: '#e1ac10', swatch: ['#24338f', '#c8202f', '#fff4d6', '#0b0b0b'], r: '170px 170px 24px 24px' }, // jukebox
  { bg: '#0B0B1E', swatch: ['#B555C6', '#3F46DC', '#ECEBFF', '#2A2B4E'], r: '18px' }, // night drive
  { bg: '#6bb4ee', swatch: ['#ff5a1f', '#f4f9ff', '#0e1822', '#d6e9fa'], r: '34px' }, // daydream
  { bg: '#000000', swatch: ['#9ae187', '#93f1f7', '#ff9ad5', '#1c1c1c'], r: '28px' }, // afterhours candy
  { bg: '#3d0012', swatch: ['#ff99d3', '#f4d96c', '#4d0519', '#ffffff'], r: '30px' }, // velvet disco
  { bg: '#B6FE00', swatch: ['#0D470C', '#0A1F0A', '#E9FFD0', '#1D4F1B'], r: '26px' }, // acid tape
];

// ───────────────────────── context-level params (workbench) ─────────────────────────
export const STYLES_DEFAULTS = {
  lead: '15 styles.',
  tail: ['pick', 'your', 'vibe.'] as string[], // land on beats 3, 4, 5
  padAbove: ['graphite', 'paper studio'] as string[],
  padBelow: ['daydream', 'acid tape', 'velvet disco'] as string[],
  counterLabel: 'style',
  total: 15,
  headlineSize: 84,
  headlineColor: C.ink as string,
  tailColor: C.accent as string,
  listInk: '0,0,0', // rgb of the off-pill rows (alpha from the card's falloff)
  themes: THEMES,
};
export type StylesProps = Partial<typeof STYLES_DEFAULTS>;

// ───────────────────────── fixed motion constants ─────────────────────────
const N_JUMPS = 5; // beats 1..5 (beat 0 = shot start = sticker sheet already in the pill); final review: the payoff line must hold ≥ 30 f, so beats 6-7 are hold
const BEATS = Array.from({ length: N_JUMPS + 1 }, (_, k) => local.styles(k)); // 0,14,27,41,55,69,83,97
const DUR = SHOTS.s7_styles.duration;
const JUMP = 6; // card: the jump takes the first 6 f of each beat
const TAIL_BEATS = [3, 4, 5];

// List / pill geometry (card FS 132 / ROW_H 176 / PILL_H 156 / PAD 64+76, scaled to FS 92 for the left column)
const FS = 92;
const ROW_H = 124;
const PILL_H = 112;
const PAD_L = 46;
const PAD_R = 54;
const RIM = 5;
const PILL_X = 120;
const CY = 566; // centre row
const WORD_X = PILL_X + PAD_L;
const WIN_TOP = 236; // list window (feathered by mask-image, so it never desyncs from the field)
const WIN_BOT = 916;
const FEATHER = 120;

// Panel column: the real screenshot (540×1080 px = 360×720 CSS px at 1.5×) shown at 0.84
const P_SCALE = 0.84;
const PW = Math.round(540 * P_SCALE); // 454
const PH = Math.round(1080 * P_SCALE); // 907
const PX = 1180;
const PY = Math.round((1080 - PH) / 2);
const TILT = -1; // sticker slap tilt
const STRIP_GAP = 70;
const PITCH = PH + STRIP_GAP;
const CLIP_PAD = 48; // room for the white rim + soft shadow inside the strip window
const R_SCALE = 1.5 * P_SCALE; // CSS radius → displayed px

// Swatch fan: cards pivot on a point below the panel, one ANG per slot; slot 1 = next theme
const FAN_ANG = 3.2;
const FAN_PIVOT_Y = PH + 260;

// Counter
const SLOT = 48;

// ───────────────────────── helpers ─────────────────────────
// The card's jump curve: steep ease-out, exponent 3.2
const snap = (t: number) => 1 - Math.pow(1 - clamp01(t), 3.2);
const hex = (a: string) => [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
const mixRgb = (a: string, b: string, t: number) => {
  const pa = hex(a);
  const pb = hex(b);
  return pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
};
const css = (c: number[], a = 1) => (a >= 1 ? `rgb(${c.join(',')})` : `rgba(${c.join(',')},${a.toFixed(3)})`);
const lighten = (c: number[], k: number) => c.map((v) => Math.round(v + (255 - v) * k));
const scaleRadius = (r: string, k: number) => r.split(/\s+/).map((p) => `${(parseFloat(p) || 0) * k}px`).join(' ');
const clampI = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// ONE clock for every channel: beats fired + in-beat progress (the jump only takes the first JUMP frames)
const clock = (frame: number) => {
  let beat = 0;
  for (let k = 1; k <= N_JUMPS; k++) if (frame >= BEATS[k]) beat = k;
  const beatStart = BEATS[beat];
  const tInBeat = beat === 0 ? 1 : snap((frame - beatStart) / JUMP);
  const step = beat === 0 ? 0 : beat - 1 + tInBeat; // continuous row position
  return { beat, tInBeat, step, sinceBeat: beat === 0 ? 99 : frame - beatStart };
};

const wordBox: React.CSSProperties = {
  position: 'absolute', top: 0, height: ROW_H, display: 'flex', alignItems: 'center',
  fontSize: FS, lineHeight: 1, whiteSpace: 'nowrap', transformOrigin: '0% 50%',
};

// A fan card: the theme's panel colour with a column of its swatch chips along the peeking right edge.
const FanCardView: React.FC<{ card: FanCard }> = ({ card }) => (
  <div style={{
    position: 'absolute', inset: 0, background: card.bg, borderRadius: scaleRadius(card.r, R_SCALE), boxShadow: CARD_SHADOW,
    overflow: 'hidden',
  }}>
    <div style={{ position: 'absolute', right: 26, top: 96, display: 'flex', flexDirection: 'column', gap: 16 }}>
      {card.swatch.map((s, i) => (
        <div key={i} style={{ width: 46, height: 46, borderRadius: 23, background: s, boxShadow: '0 0 0 3px #fff' }} />
      ))}
    </div>
  </div>
);

// ───────────────────────── scene ─────────────────────────
export const Styles: React.FC<StylesProps> = (props) => {
  useThemeFonts();
  const P = { ...STYLES_DEFAULTS, ...props };
  const themes = P.themes;
  const frame = useCurrentFrame();
  const { beat, tInBeat, step, sinceBeat } = clock(frame);

  // Channel 1: list moves up whole rows under the fixed pill
  const listY = -step * ROW_H;
  const vyList = velocity((f) => -clock(f).step * ROW_H, frame);

  // Channels 2 + 3: pill colour and field tint cross-mix per RGB channel on the same tInBeat
  const prev = themes[Math.max(0, beat - 1)];
  const now = themes[beat];
  const mixT = beat === 0 ? 1 : tInBeat;
  const pill = mixRgb(prev.pill, now.pill, mixT);
  const field = css(mixRgb(prev.field, now.field, mixT));
  const pillW = mix(prev.inkW, now.inkW, mixT) + PAD_L + PAD_R;

  // Squash (card values, exact): vertical 1.14 → 0.96 → 1, horizontal 0.97 → 1.01 → 1 over the jump
  const sy = beat === 0 ? 1 : interpolate(tInBeat, [0, 0.6, 1], [1.14, 0.96, 1], clampI);
  const sx = beat === 0 ? 1 : interpolate(tInBeat, [0, 0.6, 1], [0.97, 1.01, 1], clampI);
  // Catch pulse (card code value exp(-sinceBeat/3.2)), flat: pill lightens, sticker shadow lifts a touch
  const hit = beat === 0 ? 0 : Math.exp(-sinceBeat / 3.2);
  const pillFill = css(lighten(pill, 0.23 * hit));

  // Entrance (beat 0 → before beat 1 at f14): playful bezier only here, never on the beat jumps
  // (starts 3 f before the cut so frame 0 is never an empty field)
  const open = ramp(frame, -3, 10, EASE.slap);
  const listIn = ramp(frame, -2, 10, EASE.out);
  const panelIn = ramp(frame, -3, 10, EASE.slap);
  const headIn = ramp(frame, -3, 10, EASE.slap);
  const counterIn = ramp(frame, 0, 10, EASE.slap);

  // Slow push on the list group across the shot (element layer, continuous, no beat pump)
  const cam = mix(1, 1.03, ramp(frame, 0, DUR, EASE.smooth));

  const words = [...P.padAbove, ...themes.map((t) => t.name), ...P.padBelow];
  const START_IDX = P.padAbove.length;
  const listPos = START_IDX + step;

  // Panel strip: same step, same blur; reduced echo of the squash on the frame
  const vyPanel = velocity((f) => -clock(f).step * PITCH, frame);
  const psy = beat === 0 ? 1 : interpolate(tInBeat, [0, 0.6, 1], [1.035, 0.99, 1], clampI);
  const psx = beat === 0 ? 1 : interpolate(tInBeat, [0, 0.6, 1], [0.99, 1.004, 1], clampI);

  const listMask = `linear-gradient(to bottom, transparent 0px, #000 ${FEATHER}px, #000 calc(100% - ${FEATHER}px), transparent 100%)`;
  const stripMask = `linear-gradient(to bottom, transparent 0px, #000 ${CLIP_PAD - 6}px, #000 calc(100% - ${CLIP_PAD - 6}px), transparent 100%)`;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', fontFamily: FONT }}>
      {/* Field: flat pastel tint of the dot-grid paper, mixed on the same clock */}
      <Paper tint={field} tintOpacity={1} />

      {/* ── list + pill (left column) ── */}
      <AbsoluteFill style={{ transform: `scale(${cam.toFixed(4)})`, transformOrigin: `${PILL_X}px ${CY}px` }}>
        {/* off-pill rows: Funnel Display 800, black at the card's falloff alpha, feathered window */}
        <div style={{
          position: 'absolute', left: 0, width: 1140, top: WIN_TOP, height: WIN_BOT - WIN_TOP,
          WebkitMaskImage: listMask, maskImage: listMask,
        }}>
          <SpeedBlur vx={0} vy={vyList} amount={0.16} max={9}>
            <div style={{
              position: 'absolute', left: 0, right: 0, top: CY - WIN_TOP - ROW_H / 2 - START_IDX * ROW_H,
              transform: `translateY(${(listY + (1 - listIn) * 40).toFixed(2)}px)`,
            }}>
              {words.map((w, i) => {
                const d = Math.abs(i - listPos);
                // card falloff; plus the row under the pill hands over to the lens copy (theme fonts are narrower
                // than Funnel, so the outer copy would otherwise poke out past the pill's right edge)
                const underPill = clamp01((d - 0.25) / 0.5);
                const op = Math.max(0, 0.42 - 0.15 * Math.max(0, d - 1)) * listIn * underPill;
                const sc = 1 - Math.min(0.14, 0.05 * Math.max(0, d - 0.5));
                const blur = Math.max(0, d - 1.2) * 3.5 + (1 - listIn) * 10;
                return (
                  <div key={`${w}-${i}`} style={{ height: ROW_H, position: 'relative' }}>
                    <span style={{
                      ...wordBox, left: WORD_X, fontWeight: 800, letterSpacing: '-0.03em',
                      color: `rgba(${P.listInk},${op.toFixed(3)})`, transform: `scale(${sc.toFixed(4)})`,
                      filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : undefined,
                    }}>{w}</span>
                  </div>
                );
              })}
            </div>
          </SpeedBlur>
        </div>

        {/* the pill = lens: fixed, catches each name; inside is a clipped copy of the list in each theme's font + ink */}
        <div style={{
          position: 'absolute', left: PILL_X, top: CY - PILL_H / 2, width: pillW, height: PILL_H,
          transformOrigin: '0% 50%', transform: `scale(${(sx * mix(0.55, 1, open)).toFixed(4)}, ${sy.toFixed(4)})`,
          opacity: Math.min(1, open * 2.5), borderRadius: 999, overflow: 'hidden', background: pillFill,
          boxShadow: `0 0 0 ${RIM}px #fff, 0 ${(6 + 4 * hit).toFixed(1)}px ${(14 + 6 * hit).toFixed(1)}px 5px rgba(0,0,0,${(0.14 + 0.06 * hit).toFixed(3)})`,
        }}>
          <SpeedBlur vx={0} vy={vyList} amount={0.16} max={9}>
            <div style={{
              position: 'absolute', left: 0, right: 0, top: PILL_H / 2 - ROW_H / 2 - START_IDX * ROW_H,
              transform: `translateY(${listY.toFixed(2)}px)`,
            }}>
              {words.map((w, i) => {
                const k = i - START_IDX;
                const th = k >= 0 && k < themes.length ? themes[k] : null;
                return (
                  <div key={`${w}-${i}`} style={{ height: ROW_H, position: 'relative' }}>
                    <span style={{
                      ...wordBox, left: PAD_L, fontWeight: 800, letterSpacing: '-0.03em', ...(th ? th.font : null),
                      color: th ? th.ink : now.ink, opacity: Math.min(1, open * 2),
                      transform: th?.dy ? `translateY(${th.dy}px)` : undefined,
                    }}>{w}</span>
                  </div>
                );
              })}
            </div>
          </SpeedBlur>
        </div>
      </AbsoluteFill>

      {/* ── headline: "15 styles." from the start; "pick your vibe." lands word by word on beats 5, 6, 7 ── */}
      <div style={{
        position: 'absolute', left: PILL_X, top: 84, display: 'flex', alignItems: 'baseline', gap: Math.round(P.headlineSize * 0.26),
        fontSize: P.headlineSize, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, whiteSpace: 'nowrap',
      }}>
        <span style={{
          display: 'inline-block', color: P.headlineColor, transformOrigin: '0% 70%',
          transform: `translateY(${((1 - headIn) * 24).toFixed(2)}px) rotate(${mix(-3, 0, headIn).toFixed(2)}deg) scale(${mix(0.9, 1, headIn).toFixed(4)})`,
          opacity: Math.min(1, headIn * 3),
        }}>{P.lead}</span>
        {P.tail.map((w, i) => {
          const bk = TAIL_BEATS[i] ?? N_JUMPS;
          const t = beat > bk ? 1 : beat === bk ? tInBeat : 0;
          const s = t <= 0 ? 0.6 : interpolate(t, [0, 0.6, 1], [0.6, 1.1, 1], clampI);
          return (
            <span key={`${w}-${i}`} style={{
              display: 'inline-block', color: P.tailColor, transformOrigin: '50% 80%',
              transform: `translateY(${((1 - t) * 26).toFixed(2)}px) scale(${s.toFixed(4)})`,
              opacity: Math.min(1, t * 3),
            }}>{w}</span>
          );
        })}
      </div>

      {/* ── style counter (rolls one slot per beat on the same step) ── */}
      <div style={{
        position: 'absolute', left: PILL_X, top: 956, display: 'flex', alignItems: 'center', gap: 14,
        padding: '8px 26px 10px', borderRadius: 999, background: C.white, boxShadow: PILL_SHADOW,
        transformOrigin: '0% 50%', transform: `scale(${mix(0.7, 1, counterIn).toFixed(4)}) rotate(-1deg)`, opacity: Math.min(1, counterIn * 3),
        fontWeight: 800, letterSpacing: '-0.01em', fontVariantNumeric: 'tabular-nums',
      }}>
        <span style={{ fontSize: 34, color: C.mute }}>{P.counterLabel}</span>
        <span style={{ display: 'inline-block', height: SLOT, overflow: 'hidden', fontSize: 40, color: C.ink }}>
          <span style={{ display: 'block', transform: `translateY(${(-step * SLOT).toFixed(2)}px)` }}>
            {themes.map((_, k) => (
              <span key={k} style={{ display: 'block', height: SLOT, lineHeight: `${SLOT}px` }}>{String(k + 1).padStart(2, '0')}</span>
            ))}
          </span>
        </span>
        <span style={{ fontSize: 34, color: C.mute }}>/ {P.total}</span>
      </div>

      {/* ── panel column: swatch fan behind, real screenshot strip in a fixed sticker frame ── */}
      <div style={{
        position: 'absolute', left: PX, top: PY, width: PW, height: PH, transformOrigin: '50% 60%',
        transform: `rotate(${mix(-4, TILT, panelIn).toFixed(3)}deg) scale(${mix(0.86, 1, panelIn).toFixed(4)})`,
        opacity: Math.min(1, panelIn * 3),
      }}>
        {/* swatch fan: card j sits at slot j - step; slot 1 = next theme; slot (0,1) = flipping away */}
        <div style={{ position: 'absolute', inset: 0, perspective: 1800 }}>
          {FAN.map((card, j) => {
            const s = j - step;
            if (s <= 0 || s >= 4) return null;
            const appear = ramp(frame, 2 * j - 2, 10, EASE.slap);
            let ang = FAN_ANG * s;
            let ry = 0;
            let op = s > 3 ? 4 - s : 1;
            if (s < 1) {
              const p = 1 - s; // flip-away progress, straight from the shared step
              ang = FAN_ANG + 22 * p;
              ry = -70 * p;
              op = 1 - p;
            }
            return (
              <div key={j} style={{
                position: 'absolute', inset: 0, zIndex: Math.round(100 - s * 10),
                transformOrigin: `50% ${FAN_PIVOT_Y}px`,
                transform: `rotate(${(ang * appear).toFixed(3)}deg) rotateY(${ry.toFixed(2)}deg)`,
                opacity: op * Math.min(1, appear * 2),
              }}>
                <FanCardView card={card} />
              </div>
            );
          })}
        </div>

        {/* strip window: the world moves inside a fixed frame, lands in 6 f */}
        <div style={{
          position: 'absolute', left: -CLIP_PAD, top: -CLIP_PAD, width: PW + 2 * CLIP_PAD, height: PH + 2 * CLIP_PAD,
          overflow: 'hidden', WebkitMaskImage: stripMask, maskImage: stripMask, zIndex: 200,
          transform: `scale(${psx.toFixed(4)}, ${psy.toFixed(4)})`, transformOrigin: '50% 50%',
        }}>
          <SpeedBlur vx={0} vy={vyPanel} amount={0.16} max={9}>
            {themes.map((t, i) => {
              const y = (i - step) * PITCH;
              if (Math.abs(i - step) > 1.2) return null;
              return (
                <div key={t.id} style={{
                  position: 'absolute', left: CLIP_PAD, top: CLIP_PAD, width: PW, height: PH,
                  transform: `translateY(${y.toFixed(2)}px)`, borderRadius: scaleRadius(t.r, R_SCALE),
                  boxShadow: CARD_SHADOW, overflow: 'hidden', background: C.white,
                }}>
                  <Img src={staticFile(`capture/panel/theme-${t.id}.png`)} style={{ width: PW, height: PH, display: 'block' }} />
                </div>
              );
            })}
          </SpeedBlur>
        </div>
      </div>
    </AbsoluteFill>
  );
};
