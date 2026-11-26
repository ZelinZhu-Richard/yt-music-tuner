// Shot 0, the pain-point hook. Card: typewriter-moves (error-retype), re-skinned to Sticker Sheet.
// A white search pill on the dot-grid paper is pre-filled "i really want to stay at your house ".
// Two failed searches ("sped up", "slowed + reverb") each type at 2f/char, hesitate 16f (4f-half-period
// cursor blink) while two grey ghost "bad result" pills pop in, get a marker strike-through and peel off.
// Then select-all and a decisive 1.5f/char retype of "make it yourself." in accent blue, a marker underlay
// under "yourself.", two 5f-half-period cursor blinks, unmount, true stillness to the cut.
//
// Frame map (local, 152 f = 11 beats):
//   f0       pill on screen, pre-filled, cursor steady
//   f2–14    types "sped up" (2f/char)
//   f14–30   hesitation: cursor on[14,18) off[18,22) on[22,26) off[26,30)
//            ghosts pop f16 / f18 (8f slap), strike f22–27 / f23–28, peel+drop f30–42 (top) / f28–40 (bottom)
//   f30–39   backspaces "sped up" (1.5f/char)
//   f42–70   types "slowed + reverb" (2f/char)
//   f70–86   hesitation (same cadence), ghosts pop f72 / f74, strike f78–83 / f79–84, drop f86–98 (top) / f84–96 (bottom)
//   f86–88   select-all: sky selection behind the whole query, cursor hidden
//   f89–113  "make it yourself." replaces the query (1.5f/char, accent blue)
//   f113–128 cursor on[113,118) off[118,123) on[123,128); unmounted from f128
//   f114–128 marker underlay sweeps under "yourself." (ramp 14f, EASE.snappy)
//   f128–152 true stillness
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Paper } from '../Paper';
import { C, EASE, FONT, ramp, mix, clamp01 } from '../tokens';

export const HOOK_DEFAULTS = {
  prefix: 'i really want to stay at your house ',
  try1: 'sped up',
  try2: 'slowed + reverb',
  final: 'make it yourself.',
  highlight: 'yourself.',
  ghosts1: ['240p · muddy re-upload', 'pitch-shifted · deleted'] as [string, string],
  ghosts2: ['slowed (fan edit) · 144p', 'video unavailable'] as [string, string],
  fontSize: 56,
  ghostFontSize: 34,
  pillWidth: 1720,
  pillHeight: 128,
  pillTop: 430,
  inkColor: C.ink,
  finalColor: C.accent,
  selectionColor: C.sky,
  markerColor: 'rgba(15,107,219,0.24)',
  buttonColor: C.sky,
};
export type HookProps = Partial<typeof HOOK_DEFAULTS>;

// ---- Fixed timing (card cadences: type 2f, delete 1.5f, retype 1.5f; 16f hesitation) ----
const TYPE_STEP = 2;
const DEL_STEP = 1.5;
const RETYPE_STEP = 1.5;
const PAUSE = 16;
const T1 = 2; // round 1 typing starts
const DEL_GAP = 3; // breath between last backspace and round 2
const SELECT_HOLD = 3; // select-all held before the first retype keystroke
const POP_DUR = 8;
const STRIKE_DUR = 5;
const DROP_DUR = 12;
const HL_DUR = 14;
const BLINK_PAUSE = 4; // half-period during hesitation
const BLINK_FINAL = 5; // half-period after the final word

type Plan = ReturnType<typeof makePlan>;
const makePlan = (p: typeof HOOK_DEFAULTS) => {
  const t1End = T1 + (p.try1.length - 1) * TYPE_STEP; // f14
  const ds = t1End + PAUSE; // f30
  const delEnd = ds + (p.try1.length - 1) * DEL_STEP; // f39
  const t2 = Math.ceil(delEnd) + DEL_GAP; // f42
  const t2End = t2 + (p.try2.length - 1) * TYPE_STEP; // f70
  const sel = t2End + PAUSE; // f86
  const t3 = sel + SELECT_HOLD; // f89
  const t3End = t3 + (p.final.length - 1) * RETYPE_STEP; // f113
  const cursorOff = t3End + 3 * BLINK_FINAL; // f128: on, off, on, then unmounted
  const hlStart = t3End + 1; // f114
  // ghost beats, anchored to each hesitation
  const ghostBeat = (pauseStart: number) => ({
    pop: [pauseStart + 2, pauseStart + 4],
    strike: [pauseStart + 8, pauseStart + 9],
    drop: [pauseStart + 16, pauseStart + 14], // lower pill peels first so the two never collide
  });
  return { t1End, ds, delEnd, t2, t2End, sel, t3, t3End, cursorOff, hlStart, g1: ghostBeat(t1End), g2: ghostBeat(t2End) };
};

/** Keystroke frames (local) for central SFX pinning: type ticks and lower-pitched backspace ticks. */
export const hookKeyEvents = (props: HookProps = {}) => {
  const p = { ...HOOK_DEFAULTS, ...props };
  const pl = makePlan(p);
  const ev: { frame: number; kind: 'type' | 'backspace' | 'select' }[] = [];
  for (let i = 0; i < p.try1.length; i++) ev.push({ frame: T1 + i * TYPE_STEP, kind: 'type' });
  for (let i = 0; i < p.try1.length; i++) ev.push({ frame: Math.ceil(pl.ds + i * DEL_STEP), kind: 'backspace' });
  for (let i = 0; i < p.try2.length; i++) ev.push({ frame: pl.t2 + i * TYPE_STEP, kind: 'type' });
  ev.push({ frame: pl.sel, kind: 'select' });
  for (let i = 0; i < p.final.length; i++) ev.push({ frame: Math.ceil(pl.t3 + i * RETYPE_STEP), kind: 'type' });
  return ev;
};

// Frame-deterministic character counts: floor((f - start) / step) + 1, never eased.
const count = (f: number, start: number, step: number, max: number) =>
  f < start ? 0 : Math.min(max, Math.floor((f - start) / step) + 1);

const cursorOn = (f: number, pl: Plan): boolean => {
  if (f >= pl.cursorOff) return false; // unmounted: true stillness
  if (f >= pl.t3End) return Math.floor((f - pl.t3End) / BLINK_FINAL) % 2 === 0;
  if (f >= pl.t3) return true; // decisive retype: steady
  if (f >= pl.sel) return false; // select-all: caret hidden
  if (f >= pl.t2End) return Math.floor((f - pl.t2End) / BLINK_PAUSE) % 2 === 0; // hesitation 2
  if (f >= pl.t1End && f < pl.ds) return Math.floor((f - pl.t1End) / BLINK_PAUSE) % 2 === 0; // hesitation 1
  return true; // typing / deleting: steady
};

// ---- Icons (flat, ink) ----
const Magnifier: React.FC<{ size: number; color: string; stroke?: number }> = ({ size, color, stroke = 5 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={{ display: 'block' }}>
    <circle cx="20" cy="20" r="13" fill="none" stroke={color} strokeWidth={stroke} />
    <line x1="30" y1="30" x2="42" y2="42" stroke={color} strokeWidth={stroke} strokeLinecap="round" />
  </svg>
);

// ---- Ghost "bad result" pill ----
const GhostPill: React.FC<{
  text: string; f: number; pop: number; strike: number; drop: number; tilt: number; dropTilt: number; fontSize: number;
}> = ({ text, f, pop, strike, drop, tilt, dropTilt, fontSize }) => {
  if (f < pop) return null;
  const tp = clamp01((f - pop) / POP_DUR);
  if (f >= drop + DROP_DUR) return null; // dropped out of frame
  const s = mix(0.2, 1, EASE.slap(tp)); // slap landing, overshoot ≈ 1.08
  const op = clamp01((f - pop) / 3);
  const st = ramp(f, strike, STRIKE_DUR, EASE.snappy);
  const dt = ramp(f, drop, DROP_DUR, EASE.exit);
  const ty = mix(-18, 0, EASE.snappy(tp));
  const thumbH = Math.round(fontSize * 1.18);
  const thumbW = Math.round(thumbH * 16 / 9);
  return (
    <div style={{ transform: `translateY(${dt * 560}px) rotate(${dt * dropTilt}deg)`, transformOrigin: dropTilt > 0 ? '0% 0%' : '100% 0%' /* peel from one top corner */ }}>
    <div
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 18,
        padding: '10px 30px 10px 12px',
        borderRadius: 999,
        background: 'rgba(255,255,255,0.86)',
        boxShadow: '0 0 0 4px rgba(255,255,255,0.9), 0 4px 10px rgba(0,0,0,.10)',
        transform: `translateY(${ty}px) rotate(${tilt}deg) scale(${s})`,
        transformOrigin: '30% 50%',
        opacity: op,
        fontFamily: FONT,
        fontWeight: 700,
        fontSize,
        lineHeight: 1,
        color: 'rgba(0,0,0,0.56)',
        whiteSpace: 'nowrap',
      }}
    >
      {/* greyed-out video thumbnail */}
      <div style={{ width: thumbW, height: thumbH, borderRadius: thumbH / 2.6, background: '#d6d6d1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={thumbH * 0.5} height={thumbH * 0.5} viewBox="0 0 20 20"><path d="M6 3.5 L16 10 L6 16.5 Z" fill="#ffffff" /></svg>
      </div>
      <span style={{ paddingBottom: 4 }}>{text}</span>
      {/* marker strike-through: ink, ~6px, -3°, draws from the left */}
      {st > 0 && (
        <div
          style={{
            position: 'absolute',
            left: -14,
            right: -14,
            top: '50%',
            height: 7,
            marginTop: -3,
            borderRadius: 4,
            background: C.ink,
            transform: `rotate(-2.5deg) scaleX(${st})`,
            transformOrigin: '0% 50%',
          }}
        />
      )}
    </div>
    </div>
  );
};

export const Hook: React.FC<HookProps> = (props) => {
  const p = { ...HOOK_DEFAULTS, ...props };
  const f = useCurrentFrame();
  const pl = makePlan(p);

  // ---- query text, frame-deterministic ----
  let typed: string; // the part after the prefix (or the whole query once retyped)
  let showPrefix = true;
  let isFinal = false;
  if (f < pl.t2) {
    const n1 = count(f, T1, TYPE_STEP, p.try1.length);
    const removed = count(f, pl.ds, DEL_STEP, p.try1.length);
    typed = p.try1.slice(0, Math.max(0, n1 - removed));
  } else if (f < pl.t3) {
    typed = p.try2.slice(0, count(f, pl.t2, TYPE_STEP, p.try2.length));
  } else {
    showPrefix = false;
    isFinal = true;
    typed = p.final.slice(0, count(f, pl.t3, RETYPE_STEP, p.final.length));
  }
  const selected = f >= pl.sel && f < pl.t3;
  const query = (showPrefix ? p.prefix : '') + typed;
  const chars = query.split('');
  const color = isFinal ? p.finalColor : p.inkColor;

  // marker underlay under the highlight word (final line only)
  const hlFrom = p.final.lastIndexOf(p.highlight);
  const hl = ramp(f, pl.hlStart, HL_DUR, EASE.snappy);

  const charSpan = (c: string, i: number, first: boolean, last: boolean) => (
    <span
      key={i}
      style={{
        position: 'relative',
        zIndex: 1,
        display: 'inline-block',
        whiteSpace: 'pre',
        background: selected ? p.selectionColor : undefined,
        borderTopLeftRadius: selected && first ? 10 : 0,
        borderBottomLeftRadius: selected && first ? 10 : 0,
        borderTopRightRadius: selected && last ? 10 : 0,
        borderBottomRightRadius: selected && last ? 10 : 0,
        padding: '4px 0 8px',
      }}
    >
      {c === ' ' ? ' ' : c}
    </span>
  );

  const textRow = () => {
    if (!isFinal || hlFrom < 0 || chars.length <= hlFrom) {
      return chars.map((c, i) => charSpan(c, i, i === 0, i === chars.length - 1));
    }
    const head = chars.slice(0, hlFrom);
    const tail = chars.slice(hlFrom);
    return [
      ...head.map((c, i) => charSpan(c, i, false, false)),
      <span key="hl" style={{ position: 'relative', display: 'inline-flex' }}>
        {hl > 0 && (
          <span
            style={{
              position: 'absolute',
              zIndex: 0,
              left: -10,
              top: '50%',
              marginTop: p.fontSize * 0.06,
              height: p.fontSize * 0.36,
              width: `calc((100% + 20px) * ${hl})`,
              borderRadius: 6,
              background: p.markerColor,
            }}
          />
        )}
        {tail.map((c, i) => charSpan(c, hlFrom + i, false, false))}
      </span>,
    ];
  };

  const pillLeft = (1920 - p.pillWidth) / 2;
  const textLeft = pillLeft + 112; // after the magnifier
  const pillBottom = p.pillTop + p.pillHeight;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Paper />

      {/* the search pill */}
      <div
        style={{
          position: 'absolute',
          left: pillLeft,
          top: p.pillTop,
          width: p.pillWidth,
          height: p.pillHeight,
          borderRadius: 999,
          background: C.white,
          boxShadow: '0 0 0 5px #fff, 0 0 0 7px rgba(0,0,0,.06), 0 10px 24px 4px rgba(0,0,0,.12), 0 2px 5px rgba(0,0,0,.08)',
        }}
      >
        <div style={{ position: 'absolute', left: 44, top: (p.pillHeight - 46) / 2 }}>
          <Magnifier size={46} color={C.ink} />
        </div>
        {/* search button sticker at the right end */}
        <div
          style={{
            position: 'absolute',
            right: 14,
            top: 14,
            height: p.pillHeight - 28,
            width: p.pillHeight - 28 + 30,
            borderRadius: 999,
            background: p.buttonColor,
            boxShadow: '0 0 0 4px #fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Magnifier size={40} color={C.ink} stroke={6} />
        </div>
      </div>

      {/* query line: one inline-block span per char, left-anchored, no kerning, so nothing reflows */}
      <div
        style={{
          position: 'absolute',
          left: textLeft,
          top: p.pillTop,
          height: p.pillHeight,
          display: 'flex',
          alignItems: 'center',
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: p.fontSize,
          lineHeight: 1,
          fontKerning: 'none',
          fontFeatureSettings: '"kern" 0, "liga" 0',
          color,
          whiteSpace: 'pre',
        }}
      >
        {textRow()}
        {cursorOn(f, pl) && (
          <span
            style={{
              display: 'inline-block',
              width: 6,
              height: p.fontSize * 0.98,
              marginLeft: 4,
              borderRadius: 3,
              background: C.accent,
            }}
          />
        )}
      </div>

      {/* ghost "bad result" pills beneath the query */}
      {[
        { g: pl.g1, texts: p.ghosts1 },
        { g: pl.g2, texts: p.ghosts2 },
      ].map(({ g, texts }, r) =>
        texts.map((t, i) => (
          <div key={`${r}-${i}`} style={{ position: 'absolute', left: textLeft - 14, top: pillBottom + 40 + i * 92 }}>
            <GhostPill
              text={t}
              f={f}
              pop={g.pop[i]}
              strike={g.strike[i]}
              drop={g.drop[i]}
              tilt={i === 0 ? -1 : 1}
              dropTilt={i === 0 ? 8 : -8}
              fontSize={p.ghostFontSize}
            />
          </div>
        )),
      )}
    </AbsoluteFill>
  );
};
