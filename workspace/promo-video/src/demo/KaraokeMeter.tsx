// Karaoke meter (DESIGN.md shot 5; card before-after-slider-scrub).
// A die-cut sticker in the lower-right zone of the player card holding a DUAL-RIBBON waveform: a pink
// "vocals" ribbon above a sky "music" ribbon, both scrolling over a short history window of the real
// take C audio features. On the "Remove vocals" click a before/after divider flings across (fast,
// overshoot, bounce), pauses, then scrubs slowly back to 40%. Left of the divider ("after") the vocal
// ribbon is a calm dashed line while the music keeps bouncing; right of it ("before") both are live.
// "before" is real vocals-on data: the pre-click part of take C (same song window), ping-ponged.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, CARD_SHADOW, EASE, FONT, clamp01, mix, ramp } from '../tokens';
import { CLICKS } from '../capture-data';
import { DEMO_EDL } from '../demo-edl';
import FEATURES from '../audio-features.json';
import { clipsOf, demoFrame, featureAt, type ShotKey } from './layout';
import { SpeedBlur, velocity } from './Seams';

export const KARAOKE_METER_DEFAULTS = {
  // sticker geometry (desk px; sits over the player card's bottom-right edge)
  x: 704,
  y: 824,
  w: 624,
  h: 196,
  radius: 34,
  tilt: -1, // deg
  pad: 16,
  labelCol: 128,
  // ribbons
  hist: 40, // frames of history across the strip
  laneAmp: 23, // px half-height at full level
  vocalLevel: { floor: 0.04, span: 1.05 }, // feature → 0..1 ribbon level
  musicLevel: { floor: 0.38, span: 0.72 },
  minAmp: 1.5,
  vocalY: 84, // lane centre, strip px
  musicY: 136,
  vocalFill: C.pink,
  vocalStroke: '#d94a8c',
  musicFill: C.sky,
  musicStroke: C.accent,
  dash: '10 8',
  // text
  labels: { vocals: 'vocals', music: 'music', before: 'before', after: 'after' },
  fontSize: 32, // Q11: auxiliary text >= 32 px
  afterTagX: 46, // hidden behind the divider at rest (8%), fully visible at the 40% end
  // slider timing, frames relative to the "Remove vocals" click c (card: 12/12/18/48 → compressed, ratio 3:1)
  restPos: 8,
  prePos: 6.5,
  preLead: 4,
  fling: 10,
  flingPos: 76,
  bounce: 10,
  bouncePos: 70,
  pause: 8,
  scrub: 30,
  endPos: 40,
  // entrance (shot-local frames)
  enterDur: 12,
};
export type KaraokeMeterParams = typeof KARAOKE_METER_DEFAULTS;

type Feat = 'vocal' | 'music';
const F = FEATURES as Record<string, Record<string, number[]>>;
const CLIP_C = clipsOf('karaoke')[0];
const CLICK = CLICKS.find((c) => c.take === CLIP_C.take && c.label === 'Remove vocals')!;
const REF_LO = 20; // skip the quiet pre-roll before the phrase
const WARMUP = 9; // first take frame with settled audio features
const REF_END = CLICK.f - 7; // last take frame before the vocal stem drops out

/** Take-C frame → raw feature, reflected into the recorded range (no silent pre-roll). */
const raw = (key: Feat, f: number) => {
  const arr = F[CLIP_C.take][key];
  let i = Math.round(f);
  // Recorder warm-up: frames 0-3 are silent and 4-8 are still ramping (music 0.11-0.23 against ~0.8
  // from frame 9), which drew a fake dead stretch through the history at shot f0-20. Reflect about 9.
  if (i < WARMUP) i = 2 * WARMUP - i;
  return arr[Math.max(0, Math.min(arr.length - 1, i))] ?? 0;
};
/** Demo frame → take frame (also before the clip starts, for the ribbon's history). */
const takeF = (d: number) => CLIP_C.srcFrom + (d - CLIP_C.from);
/** What the viewer hears on a demo frame (featureAt inside the clip; reflected history before it). */
const heard = (key: Feat, d: number) => (d >= CLIP_C.from ? featureAt(d, key) : raw(key, takeF(d)));
/** Vocals-on reference: real pre-click vocal envelope of take C, ping-ponged past the click. */
const vocalsOn = (d: number) => {
  const f = takeF(d);
  if (f < REF_END) return heard('vocal', d);
  const span = REF_END - REF_LO;
  const k = (f - REF_END) % (2 * span);
  return raw('vocal', k < span ? REF_END - 1 - k : REF_LO + (k - span));
};


/** Closed ribbon path (symmetric envelope around cy) through points, with quadratic smoothing. */
const ribbonPath = (xs: number[], amps: number[], cy: number) => {
  const top = xs.map((x, i) => [x, cy - amps[i]] as const);
  const bot = xs.map((x, i) => [x, cy + amps[i]] as const).reverse();
  const curve = (pts: readonly (readonly [number, number])[], move: boolean) => {
    let s = `${move ? 'M' : 'L'}${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      s += ` Q${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`;
    }
    const l = pts[pts.length - 1];
    return s + ` L${l[0].toFixed(1)},${l[1].toFixed(1)}`;
  };
  return `${curve(top, true)} ${curve(bot, false)} Z`;
};

const Ribbon: React.FC<{ d: number; o: KaraokeMeterParams; sw: number; g: (d: number) => number; lv: { floor: number; span: number }; cy: number; fill: string; stroke: string }> = ({ d, o, sw, g, lv, cy, fill, stroke }) => {
  const xs: number[] = [], amps: number[] = [];
  for (let i = 0; i <= o.hist; i++) {
    const s = d - o.hist + i;
    xs.push((i / o.hist) * sw);
    amps.push(Math.max(o.minAmp, o.laneAmp * clamp01((g(s) - lv.floor) / lv.span)));
  }
  return <path d={ribbonPath(xs, amps, cy)} fill={fill} stroke={stroke} strokeWidth={3} strokeLinejoin="round" />;
};

const Tag: React.FC<{ text: string; x?: number; right?: number; accent?: boolean; o: KaraokeMeterParams }> = ({ text, x, right, accent, o }) => (
  <div
    style={{
      position: 'absolute', top: 10, left: x, right, height: 40, padding: '0 16px', borderRadius: 999,
      display: 'flex', alignItems: 'center', fontFamily: FONT, fontWeight: 800, fontSize: o.fontSize, lineHeight: 1,
      letterSpacing: '-0.01em', whiteSpace: 'nowrap', textTransform: 'lowercase',
      background: accent ? C.accent : C.white, color: accent ? C.white : C.ink,
      boxShadow: accent ? 'none' : '0 0 0 1.5px rgba(0,0,0,.12)',
    }}
  >
    {text}
  </div>
);

const LaneLabel: React.FC<{ text: string; cy: number; bg: string; o: KaraokeMeterParams }> = ({ text, cy, bg, o }) => (
  <div
    style={{
      position: 'absolute', left: o.pad, top: o.pad + cy - 20, width: o.labelCol, height: 40, borderRadius: 999, background: bg,
      display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 800, fontSize: o.fontSize,
      lineHeight: 1, color: C.ink, letterSpacing: '-0.01em', textTransform: 'lowercase',
    }}
  >
    {text}
  </div>
);

export const KaraokeMeter: React.FC<{ shot: ShotKey; params?: Partial<KaraokeMeterParams> }> = ({ shot, params }) => {
  const o = { ...KARAOKE_METER_DEFAULTS, ...(params ?? {}) };
  const f = useCurrentFrame();
  if (shot !== 'karaoke') return null;
  const d = demoFrame(shot, f);
  const c = CLICK.demoF - DEMO_EDL[shot].from; // shot-local click frame (the button lights up)

  // ---- divider position (% of strip width), card timeline compressed to fit the shot
  const T0 = c, FL = T0 + o.fling, BO = FL + o.bounce, HO = BO + o.pause, SC = HO + o.scrub;
  const posAt = (t: number) => {
    if (t < T0) return mix(o.restPos, o.prePos, ramp(t, T0 - o.preLead, o.preLead, EASE.smooth));
    if (t < FL) return mix(o.prePos, o.flingPos, ramp(t, T0, o.fling, EASE.out));
    if (t < BO) return mix(o.flingPos, o.bouncePos, ramp(t, FL, o.bounce, EASE.smooth));
    if (t < HO) return o.bouncePos;
    return mix(o.bouncePos, o.endPos, ramp(t, HO, o.scrub, EASE.smooth));
  };
  const sw = o.w - o.pad * 2 - o.labelCol - 8; // strip width
  const sh = o.h - o.pad * 2;
  const k = sw / 1920; // velocity normaliser scale (card constants were tuned on a 1920 px travel)
  const xAt = (t: number) => (posAt(t) / 100) * sw;
  const x = xAt(f);
  const vx = velocity(xAt, f);
  const speed = Math.abs(vx);
  const squish = 1 + Math.min(speed / (110 * k), 1) * 0.18;
  const press = 1 - 0.06 * Math.sin(Math.PI * ramp(f, T0 - o.preLead, o.fling + o.preLead, EASE.linear));

  // ---- sticker entrance: playful slap from the first frame of the shot
  const e = ramp(f, 0, o.enterDur, EASE.slap);
  const scale = mix(0.82, 1, e);

  const strip: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: sw, height: sh };
  const svg = (children: React.ReactNode) => (
    <svg width={sw} height={sh} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
      <line x1={0} x2={sw} y1={o.vocalY} y2={o.vocalY} stroke="rgba(0,0,0,.08)" strokeWidth={1.5} />
      <line x1={0} x2={sw} y1={o.musicY} y2={o.musicY} stroke="rgba(0,0,0,.08)" strokeWidth={1.5} />
      {children}
    </svg>
  );
  const music = <Ribbon d={d} o={o} sw={sw} g={(s) => heard('music', s)} lv={o.musicLevel} cy={o.musicY} fill={o.musicFill} stroke={o.musicStroke} />;

  return (
    <div
      style={{
        position: 'absolute', left: o.x, top: o.y, width: o.w, height: o.h, borderRadius: o.radius,
        background: C.white, boxShadow: CARD_SHADOW, transform: `rotate(${o.tilt}deg) scale(${scale.toFixed(4)})`,
        transformOrigin: '60% 70%', opacity: clamp01(0.35 + f / 3),
      }}
    >
      <LaneLabel text={o.labels.vocals} cy={o.vocalY} bg={o.vocalFill} o={o} />
      <LaneLabel text={o.labels.music} cy={o.musicY} bg={o.musicFill} o={o} />
      {/* the strip: paper + dot grid, before layer under the clipped after layer */}
      <div
        style={{
          position: 'absolute', left: o.pad + o.labelCol + 8, top: o.pad, width: sw, height: sh, borderRadius: 22, overflow: 'hidden',
          background: C.paper, backgroundImage: 'radial-gradient(circle, rgba(0,0,0,.07) 1px, transparent 1.2px)', backgroundSize: '14px 14px',
          boxShadow: 'inset 0 0 0 1.5px rgba(0,0,0,.06)',
        }}
      >
        {/* before: vocals on (live) + music (live) */}
        <div style={strip}>
          {svg(
            <>
              <Ribbon d={d} o={o} sw={sw} g={vocalsOn} lv={o.vocalLevel} cy={o.vocalY} fill={o.vocalFill} stroke={o.vocalStroke} />
              {music}
            </>,
          )}
          <Tag text={o.labels.before} right={10} o={o} />
        </div>
        {/* after: vocals removed = calm dashed line; music keeps bouncing. Revealed left of the divider. */}
        <div style={{ ...strip, clipPath: `inset(0 ${(sw - x).toFixed(2)}px 0 0)`, background: C.paper, backgroundImage: 'radial-gradient(circle, rgba(0,0,0,.07) 1px, transparent 1.2px)', backgroundSize: '14px 14px' }}>
          {svg(
            <>
              <line x1={0} x2={sw} y1={o.vocalY} y2={o.vocalY} stroke={o.vocalStroke} strokeWidth={4} strokeDasharray={o.dash} strokeLinecap="round" />
              {music}
            </>,
          )}
          <Tag text={o.labels.after} x={o.afterTagX} accent o={o} />
          {/* reveal edge contact shadow */}
          <div style={{ position: 'absolute', left: x - 24, top: 0, width: 24, height: sh, background: 'linear-gradient(90deg, rgba(16,18,26,0), rgba(16,18,26,0.07))' }} />
        </div>
        {/* divider + handle (directional blur only while flinging) */}
        <SpeedBlur vx={vx} amount={0.12} max={6}>
          <div style={{ position: 'absolute', left: x - 1, top: 0, width: 2, height: sh, background: C.white, boxShadow: '0 0 0 1px rgba(16,18,26,0.14)' }} />
          <div
            style={{
              position: 'absolute', left: x - 24, top: (o.vocalY + o.musicY) / 2 - 24, width: 48, height: 48, borderRadius: 24,
              background: C.white, boxShadow: `0 0 0 4px #fff, 0 0 0 5px rgba(0,0,0,.08), 0 ${(3 + Math.min(speed / (8 * k), 10) * 0.4).toFixed(1)}px ${(8 + Math.min(speed / (8 * k), 10)).toFixed(1)}px rgba(0,0,0,.2)`,
              transform: `scale(${(press * squish).toFixed(4)}, ${press.toFixed(4)})`, display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <svg width={28} height={16} viewBox="0 0 36 20" style={{ display: 'block' }}>
              <path d="M11 3 L4 10 L11 17" fill="none" stroke={C.accent} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
              <path d="M25 3 L32 10 L25 17" fill="none" stroke={C.accent} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </SpeedBlur>
      </div>
    </div>
  );
};
