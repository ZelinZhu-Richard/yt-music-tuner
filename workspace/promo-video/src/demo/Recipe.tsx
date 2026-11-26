// Recipe sticker: "what we did to the music". A white Sticker Sheet card, top-left over the player
// card's corner, with a vibe-coloured "recipe" header pill, a live level meter (the cue for muted
// viewers) and four FIXED rows: key / speed / preset / vocals. The card never changes size.
//
// Motion grammar
// - First appearance (start of Steps only): the shell slaps on (EASE.slap, -1° tilt), then each row
//   drops into its dashed slot with the row-embed card grammar (FLY_EASE bezier(.5,0,.8,.75), 12 f,
//   perspective 900 / translateY -120·air / rotateX 16°·air, scale 1.06 → 0.995 + 4 f press, Y-only
//   velocity blur, contact shadow, 2 px accent seam on the row's bottom divider, clipped to the card).
// - Afterwards a changed value rolls in place (old slides up and out, new rolls in from below,
//   DigitRoll easing bezier(.25,.8,.25,1), 22 f, starting on the click frame), briefly accent.
// - Only when something turns off (vocals on → off) the old value is struck through and falls out,
//   and the new one lands with the playful slap.
// - Presets / Karaoke render it already landed (no re-entrance); a take seam that resets the panel
//   rolls the values back like any other change.
import React from 'react';
import { Easing, interpolate, interpolateColors, useCurrentFrame } from 'remotion';
import { C, CARD_SHADOW, EASE, FONT, clamp01, mix, ramp } from '../tokens';
import { DEMO_EDL } from '../demo-edl';
import type { PanelState } from '../capture-data';
import { type ShotKey, demoFrame, featureAt, fmt, stateAt } from './layout';
import { useVibeColor } from './Desk';

export const RECIPE_DEFAULTS = {
  x: 28,
  y: 60,
  width: 456,
  radius: 24,
  tilt: -1,
  pad: 16,
  padX: 22,
  headerH: 48,
  gap: 6,
  rowH: 48,
  title: 'recipe',
  titleSize: 32, // Q11: supporting text >= 32 px
  labelSize: 32,
  valueSize: 36,
  noteSize: 32,
  labels: { key: 'key', speed: 'speed', preset: 'preset', vocals: 'vocals' } as Record<RowId, string>,
  // live level meter in the header
  bars: 10,
  barStep: 2, // frames of history between neighbouring bars
  barW: 5,
  barGap: 4,
  barMaxH: 30,
  // in-place value change
  rollDur: 22,
  flashHold: 24, // frames the new value stays accent after the roll lands
  // entrance (shot-local frames, Steps only)
  shellDur: 10,
  cues: [10, 19, 27, 34],
  fly: 12,
  flyTravel: 64, // card: -120 px for ≈95 px rows (≈1.3 row heights); scaled to this card's 48 px rows
  ink: C.ink,
  labelColor: C.mute,
  accent: C.accent,
  body: C.white,
};
export type RecipeProps = { shot: ShotKey } & Partial<typeof RECIPE_DEFAULTS>;

type RowId = 'key' | 'speed' | 'preset' | 'vocals';
const ROWS: RowId[] = ['key', 'speed', 'preset', 'vocals'];

const clampX = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const FLY_EASE = Easing.bezier(0.5, 0, 0.8, 0.75);
const ROLL_EASE = Easing.bezier(0.25, 0.8, 0.25, 1);
const SHADOW_INK = '10,20,40';

// key carries its "vinyl" note in the same string so a vinyl toggle is a change too
const valueOf = (r: RowId, s: PanelState) => (r === 'key' ? `${fmt.key(s)}|${fmt.keyNote(s)}` : fmt[r](s));

/** Current value of a row at demo frame d, the value before it, and when it changed. */
const rowAt = (shot: ShotKey, r: RowId, d: number) => {
  const lo = DEMO_EDL[shot].from;
  const floor = lo > 0 ? lo - 1 : lo; // the previous shot's last frame counts (continuity across cuts)
  const v = (x: number) => valueOf(r, stateAt(x).state);
  const cur = v(d);
  let x = d;
  while (x - 1 >= floor && v(x - 1) === cur) x--;
  if (x - 1 >= floor) return { cur, prev: v(x - 1), since: x };
  return { cur, prev: null as string | null, since: -Infinity };
};

const Value: React.FC<{ v: string; size: number; noteSize: number; color: string; muted: string }> = ({ v, size, noteSize, color, muted }) => {
  const [main, note] = v.split('|');
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, whiteSpace: 'nowrap', fontSize: size, lineHeight: 1, color }}>
      {note ? (
        <span style={{ fontSize: noteSize, color: muted, background: 'rgba(0,0,0,.06)', borderRadius: 999, padding: '4px 10px 5px', lineHeight: 1 }}>{note}</span>
      ) : null}
      {main}
    </span>
  );
};

/** The value cell of a row: static, rolling in place, or struck-through and falling out. */
const ValueCell: React.FC<{ row: RowId; d: number; shot: ShotKey; o: typeof RECIPE_DEFAULTS; lineH: number }> = ({ row, d, shot, o, lineH }) => {
  const { cur, prev, since } = rowAt(shot, row, d);
  const k = d - since; // frames since the change (Infinity when none in range)
  const colorNew = Number.isFinite(k) ? interpolateColors(k, [o.rollDur, o.rollDur + o.flashHold, o.rollDur + o.flashHold + 10], [o.accent, o.accent, o.ink]) : o.ink;
  const vp = { size: o.valueSize, noteSize: o.noteSize, muted: o.labelColor };
  const stack: React.CSSProperties = { gridArea: '1 / 1', justifySelf: 'end', alignSelf: 'center' };

  // strike-through + fall-out only when something turns off
  const turnsOff = row === 'vocals' && prev === 'on' && cur === 'off';
  if (prev !== null && turnsOff && k < 26) {
    const strike = ramp(k, 0, 6, EASE.snappy);
    const fall = ramp(k, 5, 10, Easing.in(Easing.quad)); // gravity
    const land = ramp(k, 10, 12, EASE.slap);
    return (
      <span style={{ display: 'inline-grid', height: lineH, alignItems: 'center' }}>
        <span
          style={{
            ...stack, position: 'relative',
            transform: `translateY(${(fall * 90).toFixed(2)}px) rotate(${(fall * 18).toFixed(2)}deg)`,
            transformOrigin: '100% 50%', opacity: 1 - fall * fall,
          }}
        >
          <Value v={prev} color={o.ink} {...vp} />
          <span
            style={{
              position: 'absolute', left: -4, right: -4, top: '52%', height: 5, borderRadius: 3, background: o.ink,
              transform: `scaleX(${strike.toFixed(4)})`, transformOrigin: '0 50%',
            }}
          />
        </span>
        <span
          style={{
            ...stack,
            opacity: clamp01((k - 10) / 3),
            transform: `translateY(${mix(-26, 0, land).toFixed(2)}px) scale(${mix(0.5, 1, land).toFixed(4)})`,
            transformOrigin: '100% 60%',
          }}
        >
          <Value v={cur} color={colorNew} {...vp} />
        </span>
      </span>
    );
  }

  if (prev !== null && k < o.rollDur) {
    const t = ROLL_EASE(clamp01(k / o.rollDur));
    return (
      <span style={{ display: 'inline-grid', height: lineH, overflow: 'hidden', alignItems: 'center' }}>
        <span style={{ ...stack, transform: `translateY(${(-t * lineH).toFixed(2)}px)`, opacity: 1 - t * 0.6 }}>
          <Value v={prev} color={o.ink} {...vp} />
        </span>
        <span style={{ ...stack, transform: `translateY(${((1 - t) * lineH).toFixed(2)}px)` }}>
          <Value v={cur} color={colorNew} {...vp} />
        </span>
      </span>
    );
  }
  return (
    <span style={{ display: 'inline-grid', height: lineH, alignItems: 'center' }}>
      <span style={stack}>
        <Value v={cur} color={colorNew} {...vp} />
      </span>
    </span>
  );
};

const LevelBars: React.FC<{ d: number; o: typeof RECIPE_DEFAULTS }> = ({ d, o }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: o.barGap, height: o.barMaxH }}>
    {Array.from({ length: o.bars }, (_, i) => {
      const lv = Math.sqrt(clamp01(featureAt(d - (o.bars - 1 - i) * o.barStep, 'level') / 1.2));
      const h = 5 + (o.barMaxH - 5) * lv;
      return <span key={i} style={{ width: o.barW, height: h, borderRadius: o.barW / 2, background: o.accent, opacity: 0.55 + 0.45 * lv }} />;
    })}
  </div>
);

export const Recipe: React.FC<RecipeProps> = ({ shot, ...props }) => {
  const o = { ...RECIPE_DEFAULTS, ...props };
  const f = useCurrentFrame();
  const d = demoFrame(shot, f);
  const { color: vibe } = useVibeColor(shot);
  const entering = shot === 'steps';
  const e = entering ? f : 10_000; // entrance clock: already landed outside Steps

  const height = o.pad * 2 + o.headerH + o.gap + o.rowH * ROWS.length;
  const rowsTop = o.pad + o.headerH + o.gap;
  const innerW = o.width - o.padX * 2;

  // shell slap
  const s = ramp(e, 0, o.shellDur, EASE.slap);
  const shellOpacity = clamp01(e / 3);
  const shellT = `rotate(${mix(-4, o.tilt, s).toFixed(3)}deg) scale(${mix(0.3, 1, s).toFixed(4)})`;

  return (
    <div
      style={{
        position: 'absolute', left: o.x, top: o.y, width: o.width, height,
        transform: shellT, transformOrigin: '30% 30%', opacity: shellOpacity,
        fontFamily: FONT, fontWeight: 800, textTransform: 'lowercase', letterSpacing: '-0.01em',
      }}
    >
      {/* body */}
      <div style={{ position: 'absolute', inset: 0, borderRadius: o.radius, background: o.body, boxShadow: CARD_SHADOW }} />

      {/* header: vibe pill + live level meter */}
      <div style={{ position: 'absolute', left: o.padX - 6, right: o.padX, top: o.pad, height: o.headerH, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span
          style={{
            background: vibe, color: o.ink, fontSize: o.titleSize, lineHeight: 1, padding: '8px 18px 10px', borderRadius: 999,
            boxShadow: 'inset 0 0 0 1.5px rgba(0,0,0,.06)',
          }}
        >
          {o.title}
        </span>
        <LevelBars d={d} o={o} />
      </div>

      {/* rows */}
      {ROWS.map((r, i) => {
        const top = rowsTop + i * o.rowH;
        const cue = o.cues[i];
        const land = cue + o.fly;
        const airOf = (x: number) => 1 - interpolate(x, [cue, cue + o.fly], [0, 1], { ...clampX, easing: FLY_EASE });
        const air = airOf(e);
        const p = 1 - air;
        const appear = interpolate(e, [cue, cue + 2], [0, 1], clampX);
        const scale = e < land ? 1.06 - 0.065 * p : interpolate(e, [land, land + 4], [0.995, 1], { ...clampX, easing: Easing.out(Easing.quad) });
        const vy = o.flyTravel * (airOf(e - 0.5) - airOf(e + 0.5));
        const mb = e < land ? Math.min(3.2, vy * 0.22) : 0;
        const flying = e < land + 4;
        const slotOp = interpolate(e, [land, land + 2], [1, 0], clampX);
        const slotHint = interpolate(e, [cue - 6, cue + 4], [0.55, 1], clampX);
        const near = interpolate(air, [0, 0.5], [1, 0], clampX);
        const contactOp = e < cue ? 0 : e < land ? near * 0.5 : interpolate(e, [land, land + 3], [0.5, 0], clampX);
        const fid = `recipe-mb-${shot}-${i}`;
        return (
          <React.Fragment key={r}>
            {slotOp > 0 ? (
              <div
                style={{
                  position: 'absolute', left: o.padX - 8, top: top + 5, width: innerW + 16, height: o.rowH - 10, borderRadius: 12,
                  border: '1.5px dashed rgba(0,0,0,0.20)', background: 'rgba(0,0,0,0.018)', boxSizing: 'border-box',
                  opacity: slotOp * slotHint,
                }}
              />
            ) : null}
            {contactOp > 0.001 ? (
              <div
                style={{
                  position: 'absolute', left: o.padX + 2, top: top + 6, width: innerW - 4, height: o.rowH - 8, borderRadius: 10,
                  boxShadow: `0 ${(2 + 6 * air).toFixed(1)}px ${(6 + 18 * air).toFixed(1)}px rgba(${SHADOW_INK},${(0.22 * contactOp).toFixed(3)})`,
                }}
              />
            ) : null}
            <div
              style={{
                position: 'absolute', left: o.padX - 8, top, width: innerW + 16, height: o.rowH,
                opacity: appear, zIndex: 3,
                transform: flying ? `perspective(900px) translateY(${(-o.flyTravel * air).toFixed(2)}px) rotateX(${(16 * air).toFixed(3)}deg) scale(${scale.toFixed(4)})` : undefined,
                filter: mb > 0.25 ? `url(#${fid})` : undefined,
              }}
            >
              {mb > 0.25 ? (
                <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden>
                  <filter id={fid} x="-5%" y="-30%" width="110%" height="160%">
                    <feGaussianBlur stdDeviation={`0 ${mb.toFixed(2)}`} />
                  </filter>
                </svg>
              ) : null}
              <div
                style={{
                  position: 'absolute', inset: 0, borderRadius: 12, background: flying && air > 0.001 ? o.body : 'transparent',
                  boxShadow: flying
                    ? `0 0 0 1px rgba(${SHADOW_INK},${(0.07 * air).toFixed(3)}), ` +
                      `0 ${(34 * air).toFixed(1)}px ${(64 * air).toFixed(1)}px -${(10 * air).toFixed(1)}px rgba(${SHADOW_INK},${(0.24 * air).toFixed(3)}), ` +
                      `0 ${(6 * air).toFixed(1)}px ${(14 * air).toFixed(1)}px rgba(${SHADOW_INK},${(0.1 * air).toFixed(3)})`
                    : undefined,
                }}
              />
              <div
                style={{
                  position: 'absolute', left: 8, right: 8, top: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  borderBottom: i < ROWS.length - 1 ? `1.5px solid ${C.line}` : undefined,
                }}
              >
                <span style={{ fontSize: o.labelSize, color: o.labelColor, lineHeight: 1 }}>{o.labels[r]}</span>
                <ValueCell row={r} d={d} shot={shot} o={o} lineH={o.rowH} />
              </div>
            </div>
          </React.Fragment>
        );
      })}

      {/* embed seams, clipped inside the card's rounded body */}
      {entering ? (
        <div style={{ position: 'absolute', inset: 0, borderRadius: o.radius, overflow: 'hidden', pointerEvents: 'none', zIndex: 4 }}>
          {ROWS.map((r, i) => {
            const land = o.cues[i] + o.fly;
            if (e < land || e >= land + 8) return null;
            const spread = interpolate(e, [land, land + 5], [0, 1], { ...clampX, easing: Easing.out(Easing.cubic) });
            const op = interpolate(e, [land, land + 2, land + 8], [1, 1, 0], clampX);
            const w = innerW * spread;
            return (
              <div
                key={r}
                style={{
                  position: 'absolute', left: o.padX + (innerW - w) / 2, top: rowsTop + (i + 1) * o.rowH - 2, width: w, height: 2, borderRadius: 1,
                  background: 'linear-gradient(90deg, rgba(15,107,219,0) 0%, #0F6BDB 18%, #3D8BEA 50%, #0F6BDB 82%, rgba(15,107,219,0) 100%)',
                  boxShadow: '0 0 7px rgba(15,107,219,0.38)', opacity: op,
                }}
              />
            );
          })}
        </div>
      ) : null}
    </div>
  );
};
