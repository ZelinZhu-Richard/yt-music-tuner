// Shot 0, the pain-point hook. Card: typewriter-moves (error-retype), re-skinned to Sticker Sheet and
// compressed to 111 f (8 beats) because the user asked for a 3.0-3.5 s hook; the user's length wins over
// the card's 16f pause / 50f hold. Kept from the card: frame-deterministic character counts, per-char spans
// (no reflow), the three cursor states, the marker underlay, true stillness at the end.
// A white search pill on the dot-grid paper is pre-filled "i really want to stay at your house ".
// Two failed searches; each pops two grey ghost "bad result" pills (readable >= 8f), marker-strikes them
// and peels them off. Then select-all and a SNAP: the query is replaced by "make it yourself." and the
// pill morphs (slap easing, 10f) from the 1720 px bar into a pill that hugs the big accent line in the
// centre of the frame. Marker underlay under "yourself.", two short cursor blinks, unmount, stillness.
//
// Frame map (local, 111 f = 8 beats):
//   f0       pill on screen, pre-filled, cursor steady
//   f2-14    types "sped up" (2f/char)
//   f12/13   ghost pills 1 pop (6f slap); readable ~f14-22; strike f22-26 / f23-27; peel+drop f28-36 / f27-35
//   f14-22   one hesitation blink: cursor on[14,18) off[18,22)
//   f22-31   backspaces "sped up" (1.5f/char)
//   f33-54   types "slowed + reverb" (1.5f/char)
//   f45/46   ghost pills 2 pop; readable ~f47-55; strike f55-59 / f56-60; peel+drop f61- / f60-,
//            cut short by a 2f fade with the pill furniture at the snap (gone from f69)
//   f54-64   one hesitation blink: cursor on[54,59) off[59,64)
//   f64-67   select-all: sky fill behind the whole query, cursor hidden
//   f67-77   SNAP: query replaced by "make it yourself." (accent); pill + text morph to the centre.
//            Geometry rides the slap curve up to 1 (lands ~f71), the curve's overshoot past 1 is spent
//            as a uniform scale on the whole pill (peak ~1.1 at ~f73), settling to 1 at f77.
//   f77-89   cursor on[77,81) off[81,85) on[85,89); unmounted from f89
//   f78-88   marker underlay sweeps under "yourself." (ramp 10f, EASE.snappy)
//   f89-111  true stillness (22 f)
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
  finalFontSize: 104,
  ghostFontSize: 40,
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

// ---- Fixed timing (compressed to the user's 3.0-3.5 s hook) ----
const TYPE_STEP = 2; // "sped up"
const DEL_STEP = 1.5; // backspace
const TYPE2_STEP = 1.5; // "slowed + reverb"
const T1 = 2; // round 1 typing starts
const PAUSE1 = 8; // one hesitation blink (4f half-period)
const PAUSE2 = 10; // one hesitation blink (5f half-period)
const DEL_GAP = 2; // breath between last backspace and round 2
const SELECT_HOLD = 3; // select-all held before the snap
const SNAP_DUR = 10;
const POP_DUR = 6;
const READ = 10; // pop -> strike (label legible for >= 8f of it)
const STRIKE_DUR = 4;
const DROP_DUR = 8;
const HL_DUR = 10;
const BLINK_FINAL = 4; // half-period after the snap
const FINAL_PAD_X = 76;
const FINAL_PAD_Y = 34;

type Plan = ReturnType<typeof makePlan>;
const makePlan = (p: typeof HOOK_DEFAULTS) => {
  const t1End = T1 + (p.try1.length - 1) * TYPE_STEP; // f14
  const ds = t1End + PAUSE1; // f22
  const delEnd = ds + (p.try1.length - 1) * DEL_STEP; // f31
  const t2 = Math.ceil(delEnd) + DEL_GAP; // f33
  const t2End = t2 + (p.try2.length - 1) * TYPE2_STEP; // f54
  const sel = t2End + PAUSE2; // f64
  const snap = sel + SELECT_HOLD; // f67
  const snapEnd = snap + SNAP_DUR; // f77
  const cursorOff = snapEnd + 3 * BLINK_FINAL; // f89: on, off, on, then unmounted
  const hlStart = snapEnd + 1; // f78
  // ghost beats: results pop while the last characters are still typing (search-as-you-type)
  const ghostBeat = (popAt: number) => ({
    pop: [popAt, popAt + 1],
    strike: [popAt + READ, popAt + READ + 1],
    drop: [popAt + READ + STRIKE_DUR + 2, popAt + READ + STRIKE_DUR + 1], // lower pill peels first, once its strike lands
  });
  return {
    t1End, ds, delEnd, t2, t2End, sel, snap, snapEnd, cursorOff, hlStart,
    g1: ghostBeat(t1End - 2), // f12
    g2: ghostBeat(t2End - 9), // f45: gone before the snap's geometry lands
  };
};

/** Keystroke frames (local) for central SFX pinning: type ticks, lower-pitched backspace ticks, the
 *  select-all and the punchline snap (no per-character typing on the final line any more). */
export const hookKeyEvents = (props: HookProps = {}) => {
  const p = { ...HOOK_DEFAULTS, ...props };
  const pl = makePlan(p);
  const ev: { frame: number; kind: 'type' | 'backspace' | 'select' | 'snap' }[] = [];
  for (let i = 0; i < p.try1.length; i++) ev.push({ frame: T1 + i * TYPE_STEP, kind: 'type' });
  for (let i = 0; i < p.try1.length; i++) ev.push({ frame: Math.ceil(pl.ds + i * DEL_STEP), kind: 'backspace' });
  for (let i = 0; i < p.try2.length; i++) ev.push({ frame: Math.ceil(pl.t2 + i * TYPE2_STEP), kind: 'type' });
  ev.push({ frame: pl.sel, kind: 'select' });
  ev.push({ frame: pl.snap, kind: 'snap' });
  return ev;
};

// Frame-deterministic character counts: floor((f - start) / step) + 1, never eased.
const count = (f: number, start: number, step: number, max: number) =>
  f < start ? 0 : Math.min(max, Math.floor((f - start) / step) + 1);

const cursorOn = (f: number, pl: Plan): boolean => {
  if (f >= pl.cursorOff) return false; // unmounted: true stillness
  if (f >= pl.snapEnd) return Math.floor((f - pl.snapEnd) / BLINK_FINAL) % 2 === 0;
  if (f >= pl.sel) return false; // select-all and snap: caret hidden
  if (f >= pl.t2End) return Math.floor((f - pl.t2End) / (PAUSE2 / 2)) % 2 === 0; // hesitation 2
  if (f >= pl.t1End && f < pl.ds) return Math.floor((f - pl.t1End) / (PAUSE1 / 2)) % 2 === 0; // hesitation 1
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
  if (f >= drop + DROP_DUR) return null; // dropped out of frame
  const tp = clamp01((f - pop) / POP_DUR);
  const s = mix(0.5, 1, EASE.slap(tp)); // slap landing, overshoot ≈ 1.05
  const op = clamp01((f - pop + 1) / 2);
  const st = ramp(f, strike, STRIKE_DUR, EASE.snappy);
  const dt = ramp(f, drop, DROP_DUR, EASE.exit);
  const ty = mix(-14, 0, EASE.snappy(tp));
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
      {/* marker strike-through: ink, 7px, -2.5°, draws from the left, pivoting on the pill's centre */}
      {st > 0 && (
        <div
          style={{
            position: 'absolute',
            left: -14,
            right: -14,
            top: '50%',
            height: 7,
            marginTop: -4,
            transform: 'rotate(-2.5deg)',
            transformOrigin: '50% 50%',
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: 4,
              background: C.ink,
              transform: `scaleX(${st})`,
              transformOrigin: '0% 50%',
            }}
          />
        </div>
      )}
    </div>
    </div>
  );
};

const PILL_SHADOW_BIG = '0 0 0 5px #fff, 0 0 0 7px rgba(0,0,0,.06), 0 10px 24px 4px rgba(0,0,0,.12), 0 2px 5px rgba(0,0,0,.08)';

export const Hook: React.FC<HookProps> = (props) => {
  const p = { ...HOOK_DEFAULTS, ...props };
  const f = useCurrentFrame();
  const pl = makePlan(p);
  const isFinal = f >= pl.snap;

  // ---- query text, frame-deterministic ----
  let query: string;
  if (f < pl.t2) {
    const n1 = count(f, T1, TYPE_STEP, p.try1.length);
    const removed = count(f, pl.ds, DEL_STEP, p.try1.length);
    query = p.prefix + p.try1.slice(0, Math.max(0, n1 - removed));
  } else if (!isFinal) {
    query = p.prefix + p.try2.slice(0, count(f, pl.t2, TYPE2_STEP, p.try2.length));
  } else {
    query = p.final; // the snap replaces the whole query at once
  }
  const selected = f >= pl.sel && !isFinal;
  const chars = query.split('');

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
      {c === ' ' ? ' ' : c}
    </span>
  );

  const textRow = (size: number) => {
    if (!isFinal || hlFrom < 0) {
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
              left: -12,
              top: '50%',
              marginTop: size * 0.06,
              height: size * 0.36,
              width: `calc((100% + 24px) * ${hl})`,
              borderRadius: 8,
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
  const pillMidY = p.pillTop + p.pillHeight / 2;

  const textStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    fontFamily: FONT,
    fontWeight: 800,
    lineHeight: 1,
    fontKerning: 'none',
    fontFeatureSettings: '"kern" 0, "liga" 0',
    whiteSpace: 'pre',
  };

  // pill furniture (magnifier + search button), relative to the pill box
  const furniture = (op: number) =>
    op <= 0 ? null : (
      <>
        <div style={{ position: 'absolute', left: 44, top: (p.pillHeight - 46) / 2, opacity: op }}>
          <Magnifier size={46} color={C.ink} />
        </div>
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
            opacity: op,
          }}
        >
          <Magnifier size={40} color={C.ink} stroke={6} />
        </div>
      </>
    );

  // ---- ghost "bad result" pills beneath the query (under the pill in z-order) ----
  const ghosts = [
    { g: pl.g1, texts: p.ghosts1 },
    { g: pl.g2, texts: p.ghosts2 },
  ].map(({ g, texts }, r) =>
    texts.map((t, i) => (
      <div key={`${r}-${i}`} style={{ position: 'absolute', left: textLeft - 14, top: pillBottom + 36 + i * 100 }}>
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
  );

  if (!isFinal) {
    return (
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        <Paper />
        {ghosts}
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
            boxShadow: PILL_SHADOW_BIG,
          }}
        >
          {furniture(1)}
        </div>
        {/* query line: one inline-block span per char, left-anchored, no kerning, so nothing reflows */}
        <div
          style={{
            ...textStyle,
            position: 'absolute',
            left: textLeft,
            top: p.pillTop,
            height: p.pillHeight,
            fontSize: p.fontSize,
            color: p.inkColor,
          }}
        >
          {textRow(p.fontSize)}
          {cursorOn(f, pl) && (
            <span style={{ display: 'inline-block', width: 6, height: p.fontSize * 0.98, marginLeft: 4, borderRadius: 3, background: C.accent }} />
          )}
        </div>
      </AbsoluteFill>
    );
  }

  // ---- SNAP: pill + text morph from the search bar into a pill hugging the big line, centred ----
  // The final pill is content-sized and flex-centred, so nothing is measured. The bar's start geometry
  // is expressed relative to it with % of its own size: left = (1-q)(50% - (960 - pillLeft)), etc.
  const ps = EASE.slap(clamp01((f - pl.snap) / SNAP_DUR)); // cubic-bezier(.34,1.56,.64,1), peaks ≈ 1.1
  const q = Math.min(1, ps); // geometry progress
  const overshoot = 1 + Math.max(0, ps - 1); // overshoot spent as a uniform scale of pill + text together
  const k = 1 - q;
  const s0 = p.fontSize / p.finalFontSize;
  const textScale = mix(s0, 1, q);
  const furnOp = 1 - ramp(f, pl.snap, 2, EASE.out);

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Paper />
      {/* the last falling ghosts clear with the pill furniture (2f), so only the punchline moves in the snap */}
      {furnOp > 0 && <AbsoluteFill style={{ opacity: furnOp }}>{ghosts}</AbsoluteFill>}
      <AbsoluteFill
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: overshoot !== 1 ? `scale(${overshoot})` : undefined,
          transformOrigin: '50% 50%',
        }}
      >
        <div style={{ position: 'relative', display: 'inline-flex', padding: `${FINAL_PAD_Y}px ${FINAL_PAD_X}px` }}>
          {/* pill body */}
          <div
            style={{
              position: 'absolute',
              left: `calc(${k * 50}% - ${k * (960 - pillLeft)}px)`,
              top: `calc(${k * 50}% - ${k * (540 - p.pillTop)}px)`,
              width: `calc(${q * 100}% + ${k * p.pillWidth}px)`,
              height: `calc(${q * 100}% + ${k * p.pillHeight}px)`,
              borderRadius: 999,
              background: C.white,
              boxShadow: PILL_SHADOW_BIG,
            }}
          >
            {furniture(furnOp)}
          </div>
          {/* the punchline: starts where the query sat (left-anchored, 56 px), lands centred at full size */}
          <div
            style={{
              ...textStyle,
              position: 'relative',
              zIndex: 1,
              fontSize: p.finalFontSize,
              color: p.finalColor,
              transform:
                k > 0
                  ? `translate(calc(${k * 50}% - ${k * (960 - textLeft)}px), ${-k * (540 - pillMidY)}px) scale(${textScale})`
                  : undefined,
              transformOrigin: '0% 50%',
            }}
          >
            {textRow(p.finalFontSize)}
            {cursorOn(f, pl) && (
              <span
                style={{
                  position: 'absolute', // out of flow: mounting/unmounting never re-centres the line
                  left: '100%',
                  top: '50%',
                  marginLeft: 8,
                  marginTop: -p.finalFontSize * 0.49,
                  width: 9,
                  height: p.finalFontSize * 0.98,
                  borderRadius: 4,
                  background: C.accent,
                }}
              />
            )}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
