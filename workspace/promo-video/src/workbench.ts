// Workbench manifest — how the film decomposes into editable clips (video-shotcraft workbench,
// `node workbench/scripts/open.mjs <this project>`). Every table is imported from the same sources
// Main.tsx renders from (SHOTS / SCENES / SFX / mix), so there is no second copy of the timing.
//
// Editable properties come from each scene's *_DEFAULTS (copy, colours, sizes); motion timing is
// deliberately not exposed. Audio that needs trims, pitch or volume curves (demo takes, BGM segments,
// trimmed/pitched SFX) is carried by full-length audio units so an untouched import sounds like the film.
import { createElement, type FC } from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { Main, SCENES } from './Main';
import { SHOTS, TOTAL } from './timing';
import { C } from './tokens';
import { SFX } from './audio/sfx';
import { BgmAudio, DemoAudio } from './audio/Mix';
import { useFonts } from './Fonts';
import { HOOK_DEFAULTS } from './scenes/Hook';
import { BRAND_DEFAULTS } from './scenes/Brand';
import { OUTRO_DEFAULTS } from './scenes/Outro';
import { MONTAGE_DEFAULTS } from './scenes/Montage';

type Field = { type: string; key: string; label: string; default: unknown; [k: string]: unknown };

/** Schema from a DEFAULTS object: strings → text, #hex strings → colour, numbers → number. */
const schemaOf = (d: Record<string, unknown>): Field[] =>
  Object.entries(d).flatMap(([key, v]): Field[] => {
    if (typeof v === 'string') return [{ type: /^#[0-9a-f]{3,8}$/i.test(v) ? 'color' : 'text', key, label: key, default: v }];
    if (typeof v === 'number') return [{ type: 'number', key, label: key, default: v }];
    return [];
  });

const LABELS: Record<keyof typeof SHOTS, string> = {
  s0_hook: 'S0 hook: search pill',
  s1_brand: 'S1 brand open',
  s2_establish: 'S2 sticker desk',
  s3_steps: 'S3 step-ups (real capture)',
  s4_presets: 'S4 presets (real capture)',
  s5_karaoke: 'S5 karaoke (real capture)',
  s6_montage: 'S6 montage collage',
  s7_styles: 'S7 15 styles',
  s8_outro: 'S8 outro lockup',
};
const DEFAULTS: Partial<Record<keyof typeof SHOTS, Record<string, unknown>>> = {
  s0_hook: HOOK_DEFAULTS,
  s1_brand: BRAND_DEFAULTS,
  s6_montage: MONTAGE_DEFAULTS,
  s8_outro: OUTRO_DEFAULTS,
};

// SFX that a plain { from, src, volume } clip reproduces exactly go to the sfx track; the rest ride
// in one audio unit with their trim / playback rate intact.
const plain = SFX.filter((c) => c.startFrom == null && c.playbackRate == null);
const special = SFX.filter((c) => c.startFrom != null || c.playbackRate != null);

export const SpecialSfxUnit: FC = () =>
  createElement(AbsoluteFill, null, ...special.map((c) =>
    createElement(Sequence, { key: c.id, from: c.from, durationInFrames: c.durationInFrames ?? 150 },
      createElement(Audio, { src: staticFile(c.src), volume: c.volume, startFrom: c.startFrom, playbackRate: c.playbackRate }))));
SpecialSfxUnit.displayName = 'SpecialSfx';
export const DemoAudioUnit: FC = () => createElement(DemoAudio);
DemoAudioUnit.displayName = 'DemoTakeAudio';
export const BgmUnit: FC = () => createElement(BgmAudio);
BgmUnit.displayName = 'BgmSegments';

// Main loads Funnel Display once for the whole film; imported units are mounted on their own, so each
// one loads it too (otherwise the workbench renders a fallback font and parity fails).
const withFonts = (C: FC<Record<string, unknown>>, name: string): FC<Record<string, unknown>> => {
  const W: FC<Record<string, unknown>> = (props) => { useFonts(); return createElement(C, props); };
  W.displayName = name;
  return W;
};
const UNIT: Partial<Record<keyof typeof SHOTS, FC<Record<string, unknown>>>> = {};
const unitOf = (id: keyof typeof SHOTS) => (UNIT[id] ??= withFonts(SCENES[id] as FC<Record<string, unknown>>, id));

export const WORKBENCH = {
  name: 'Music Tuner promo',
  fps: 30,
  width: 1920,
  height: 1080,
  total: TOTAL,
  background: C.paper,
  shots: (Object.keys(SHOTS) as (keyof typeof SHOTS)[]).map((id) => {
    const d = DEFAULTS[id];
    return {
      id,
      label: LABELS[id],
      from: SHOTS[id].from,
      duration: SHOTS[id].duration,
      component: unitOf(id),
      ...(d ? { props: { ...d }, schema: schemaOf(d) } : {}),
    };
  }),
  overlays: [
    { id: 'demo-audio', label: 'demo take audio (crossfaded)', from: 0, duration: TOTAL, component: DemoAudioUnit as FC<Record<string, unknown>> },
    { id: 'bgm', label: 'BGM: Cat Walk segments', from: 0, duration: TOTAL, component: BgmUnit as FC<Record<string, unknown>> },
    { id: 'sfx-special', label: 'SFX with trims/pitch', from: 0, duration: TOTAL, component: SpecialSfxUnit as FC<Record<string, unknown>> },
  ],
  sfx: plain.map((c) => ({ from: c.from, duration: c.durationInFrames ?? 150, src: c.src, volume: c.volume, label: c.id })),
  original: (() => createElement(Main, { bgm: true })) as FC<Record<string, unknown>>,
};
