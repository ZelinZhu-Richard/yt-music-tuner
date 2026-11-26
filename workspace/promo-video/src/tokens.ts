// Sticker Sheet design tokens, taken from workspace/extension/content/panel-styles.js (theme "sticker").
import { Easing } from 'remotion';

export const C = {
  accent: '#0F6BDB',
  ink: '#000000',
  dim: '#3d3d3d',
  mute: '#5c5c5c',
  paper: '#f7f7f5',
  white: '#ffffff',
  pink: '#ffd6e7',
  sky: '#cfe8ff',
  mint: '#d9f7c8',
  butter: '#fff1b8',
  peach: '#ffe0cc',
  lilac: '#e5e5ff',
  line: 'rgba(0,0,0,.1)',
} as const;

export const FONT = "'Funnel Display', 'Helvetica Neue', Arial, sans-serif";

// Sticker material
export const RIM = '0 0 0 5px #fff';
export const CARD_SHADOW = '0 0 0 5px #fff, 0 6px 14px 5px rgba(0,0,0,.14)';
export const PILL_SHADOW = '0 0 0 4px #fff, 0 4px 10px rgba(0,0,0,.15)';
export const DOT_GRID = 'radial-gradient(circle, rgba(0,0,0,.07) 1px, transparent 1.2px)';

// Vibe colour per mode (desk margin + recipe header)
export const VIBE = {
  tune: C.sky,
  nightcore: C.pink,
  slowed: C.lilac,
  lofi: C.butter,
  bass: C.mint,
  karaoke: C.pink,
} as const;
export type Vibe = keyof typeof VIBE;

// Easing (same curves as video-shotcraft demos/_fixtures/Polish.tsx)
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const EASE = {
  snappy: Easing.bezier(0.16, 1, 0.3, 1),
  out: Easing.bezier(0.22, 1, 0.36, 1),
  smooth: Easing.bezier(0.65, 0, 0.35, 1),
  swift: Easing.bezier(0.4, 0, 0.2, 1),
  exit: Easing.bezier(0.7, 0, 0.84, 0),
  anticip: Easing.bezier(0.5, -0.32, 0.25, 1),
  overshoot: Easing.bezier(0.34, 1.45, 0.64, 1),
  // Sticker Sheet "playful" landing: cubic-bezier(.34,1.56,.64,1)
  slap: Easing.bezier(0.34, 1.56, 0.64, 1),
  linear: (t: number) => clamp01(t),
};
export const ramp = (frame: number, start: number, dur: number, ease: (t: number) => number = EASE.snappy) =>
  ease(clamp01((frame - start) / Math.max(1e-6, dur)));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export { clamp01 };

export const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
