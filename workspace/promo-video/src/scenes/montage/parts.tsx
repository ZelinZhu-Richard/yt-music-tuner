// Shot 6 building blocks: sticker card shell, header widgets, badges, caption words.
// Pure functions of the shot-local frame `f` (no randomness, no clocks).
import React from 'react';
import { C, EASE, FONT, PILL_SHADOW, clamp01, mix, ramp } from '../../tokens';

// ── card grammar helpers ──────────────────────────────────────────────────────

/** quad-split BL word-slam formula, with the Sticker "slap" curve (.34,1.56,.64,1; peak ≈1.10, crosses 1 at s≈0.37).
 *  s = (f − at)/8 linear; y = (1 − slap(s))·−70; scale 1.12 → 1 (snappy); opacity min(1, 3s). */
export const slam = (f: number, at: number) => {
  const s = clamp01((f - at) / 8);
  return {
    s,
    y: (1 - EASE.slap(s)) * -70,
    scale: mix(1.12, 1, EASE.snappy(s)),
    opacity: Math.min(1, s * 3),
  };
};

/** quad-split BR toast pop: ramp(10, overshoot); translateY 40 → 0, scale 0.85 → 1, opacity min(1, 2t). */
export const toast = (f: number, at: number) => {
  const t = ramp(f, at, 10, EASE.overshoot);
  return { t, y: (1 - t) * 40, scale: mix(0.85, 1, t), opacity: clamp01(Math.min(1, t * 2)) };
};

/** quad-split press: sin over 5 f. */
export const press = (f: number, at: number) => Math.sin(Math.PI * clamp01((f - at) / 5));

/** quad-split caret blink: period in frames, optional phase. */
export const blink = (f: number, period: number, phase = 0) => (Math.floor((f + phase) / (period / 2)) % 2 === 0 ? 1 : 0);

export const qBez = (a: [number, number], b: [number, number], c: [number, number], t: number): [number, number] => {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]];
};

// ── header widgets ────────────────────────────────────────────────────────────

/** Card header: number + label. `plate` = accent plate with white text (luminance checkerboard). */
export const Header: React.FC<{ n: string; label: string; plate: boolean; width: number; children?: React.ReactNode }> = ({
  n,
  label,
  plate,
  width,
  children,
}) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: 0,
      width,
      height: 46,
      borderRadius: 16,
      background: plate ? C.accent : 'transparent',
      display: 'flex',
      alignItems: 'center',
      padding: plate ? '0 16px' : '0 6px',
      boxSizing: 'border-box',
      gap: 12,
      fontFamily: FONT,
      fontWeight: 800,
      color: plate ? C.white : C.ink,
      textTransform: 'lowercase',
    }}
  >
    <span style={{ fontSize: 22, letterSpacing: '0.2em', opacity: 0.7 }}>{n}</span>
    <span style={{ fontSize: 34, letterSpacing: '-0.01em', lineHeight: 1 }}>{label}</span>
    <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>{children}</div>
  </div>
);

/** Beats: 16-step sequencer LED strip; `step` = current 16th (beat-grid anchored). */
export const LedStrip: React.FC<{ step: number; on: boolean }> = ({ step, on }) => (
  <div style={{ display: 'flex', gap: 3 }}>
    {Array.from({ length: 16 }, (_, i) => {
      const lit = on && i === step % 16;
      const down = i % 4 === 0;
      return (
        <span
          key={i}
          style={{
            width: 9,
            height: down ? 16 : 12,
            borderRadius: 3,
            background: lit ? C.accent : down ? 'rgba(0,0,0,.28)' : 'rgba(0,0,0,.14)',
          }}
        />
      );
    })}
  </div>
);

/** Pads header icon: 2×2 pad squares. */
export const PadsIcon: React.FC<{ lit: number }> = ({ lit }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '12px 12px', gap: 4 }}>
    {[0, 1, 2, 3].map((i) => (
      <span key={i} style={{ width: 12, height: 12, borderRadius: 3, background: i === 0 ? `rgba(255,255,255,${mix(0.55, 1, lit)})` : 'rgba(255,255,255,.55)' }} />
    ))}
  </div>
);

/** Loops header: blinking record dot + loop arrows that spin on their event frame. */
export const LoopIcon: React.FC<{ rot: number; dot: number }> = ({ rot, dot }) => (
  <>
    <span style={{ width: 12, height: 12, borderRadius: 6, background: C.accent, opacity: dot ? 1 : 0.18 }} />
    <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke={C.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" style={{ transform: `rotate(${rot.toFixed(2)}deg)` }}>
      <path d="M17 2l3 3-3 3" />
      <path d="M3 11V9a4 4 0 0 1 4-4h13" />
      <path d="M7 22l-3-3 3-3" />
      <path d="M21 13v2a4 4 0 0 1-4 4H4" />
    </svg>
  </>
);

/** FX header: a knob whose pointer nudges. */
export const Knob: React.FC<{ angle: number }> = ({ angle }) => (
  <svg width={32} height={32} viewBox="0 0 32 32">
    <circle cx={16} cy={16} r={13} fill="rgba(255,255,255,.22)" stroke={C.white} strokeWidth={3} />
    <g transform={`rotate(${angle.toFixed(2)} 16 16)`}>
      <line x1={16} y1={16} x2={16} y2={6} stroke={C.white} strokeWidth={3.5} strokeLinecap="round" />
    </g>
  </svg>
);

// ── badges ────────────────────────────────────────────────────────────────────

export const LockIcon: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ width: size, height: size, borderRadius: size / 2, background: C.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
    <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none" stroke={C.white} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
      <rect x={5} y={10.5} width={14} height={10} rx={2.5} fill={C.white} />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  </div>
);

/** Animated EQ wave (deterministic sum of sines, phase from frame). */
export const EqWave: React.FC<{ f: number; amp: number; w: number; h: number; color: string; fill: string }> = ({ f, amp, w, h, color, fill }) => {
  const N = 48;
  const ph = f * 0.16;
  const pts: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const x = (i / N) * w;
    const u = i / N;
    // bell-ish EQ envelope × travelling ripple: low shelf bump, mid dip, high bump
    const env = 0.55 * Math.sin(u * Math.PI * 2.2 + ph) + 0.35 * Math.sin(u * Math.PI * 5.1 - ph * 1.35) + 0.1 * Math.sin(u * Math.PI * 9 + ph * 0.7);
    const taper = Math.sin(Math.PI * Math.min(1, Math.max(0, u * 1.0)));
    pts.push([x, h / 2 - env * amp * (0.35 + 0.65 * taper)]);
  }
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ overflow: 'visible' }}>
      <line x1={0} y1={h / 2} x2={w} y2={h / 2} stroke={fill} strokeWidth={5} strokeLinecap="round" strokeDasharray="2 12" />
      <path d={line} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

// ── caption (blur-slide in a sticker pill) ────────────────────────────────────

type Word = { text: string; start: number; dur: number };

/** blur-slide words: ONE progress p (EASE.out) drives opacity, translateY and blur. Filter cleared at p ≥ 0.999. */
export const Words: React.FC<{ f: number; words: Word[]; dy: number; blur: number; gap: string; style: React.CSSProperties }> = ({ f, words, dy, blur, gap, style }) => (
  <div style={{ display: 'flex', alignItems: 'baseline', gap, whiteSpace: 'nowrap', ...style }}>
    {words.map((w, i) => {
      const p = ramp(f, w.start, w.dur, EASE.out);
      return (
        <span
          key={i}
          style={{
            display: 'inline-block',
            opacity: p,
            transform: `translateY(${((1 - p) * dy).toFixed(2)}px)`,
            filter: p >= 0.999 ? undefined : `blur(${((1 - p) * blur).toFixed(2)}px)`,
          }}
        >
          {w.text}
        </span>
      );
    })}
  </div>
);

export { PILL_SHADOW };
