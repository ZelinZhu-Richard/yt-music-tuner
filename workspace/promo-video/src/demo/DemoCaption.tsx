// Demo captions: one sentence per step in a white sticker pill, lower-left, straddling the player
// card's bottom edge. blur-slide grammar: per word ONE progress p (EASE.out) drives opacity,
// translateY (0.38em) and blur (≈0.106em); words are spans in a flex row spaced by gap. The pill is
// sticker material and slaps on with the playful curve (scale 0.92 → 1, -1° tilt); the words float,
// they never bounce. Exit: short fade + slide up. Only one caption is ever on screen: a caption that
// follows another starts after the previous exit has finished.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE, FONT, clamp01, mix, ramp } from '../tokens';
import { DEMO_CAPTIONS, type CaptionCue } from './captions';
import { type ShotKey, clicksOf, demoFrame } from './layout';

export const CAPTION_DEFAULTS = {
  x: 84,
  top: 866, // pill top; the player card's bottom edge is y 893
  fontSize: 56, // aesthetic rule Q11: narrative captions >= 56 px effective height
  tilt: -1,
  heroWords: ['key.', 'up.', 'yourself.'],
  heroColor: C.accent,
  ink: C.ink,
  fill: C.white,
  exitDur: 7,
  pillDur: 12,
  settleBeforeClick: 4, // words settle this many frames before the step's click lights up
};
export type CaptionProps = { shot: ShotKey } & Partial<typeof CAPTION_DEFAULTS>;

type Word = { text: string; start: number; dur: number; hero: boolean; track: boolean };

// stagger / window / hero window options, most generous first (card: stagger 3-4 f sweet spot,
// word window 10-30 f); the first that fits the caption's budget is used.
const FITS: [number, number, number][] = [
  [4, 22, 30], [4, 22, 22], [3, 20, 20], [3, 18, 18], [2, 16, 16], [2, 14, 14], [2, 12, 12],
];

type Planned = { cue: CaptionCue; start: number; exitStart: number; end: number; words: Word[] };

const plan = (shot: ShotKey, o: typeof CAPTION_DEFAULTS): Planned[] => {
  const cues = DEMO_CAPTIONS.filter((c) => c.shot === shot).sort((a, b) => a.from - b.from);
  const clicks = clicksOf(shot).filter((c) => c.focus === 'full'); // a quick focus (tab switch) does not compete
  let prevEnd = -Infinity;
  return cues.map((cue) => {
    const start = Math.max(cue.from, prevEnd); // never two captions at once
    const end = cue.to;
    const exitStart = end - o.exitDur;
    prevEnd = end;
    const firstClick = clicks.find((c) => c.demoF > start && c.demoF < end);
    const settleBy = firstClick ? firstClick.demoF - o.settleBeforeClick : exitStart - 7;
    const budget = settleBy - start;
    const tokens = cue.text.split(' ');
    const n = tokens.length;
    const lead = 2;
    const fit = FITS.find(([st, , hero]) => lead + st * (n - 1) + hero <= budget) ?? FITS[FITS.length - 1];
    const [st, du, heroDur] = fit;
    const words = tokens.map((text, i) => {
      const hero = o.heroWords.includes(text);
      return { text, start: lead + i * st, dur: hero ? heroDur : du, hero, track: hero && heroDur > du };
    });
    return { cue, start, exitStart, end, words };
  });
};

const HeroText: React.FC<{ text: string; color: string; ink: string }> = ({ text, color, ink }) => {
  const m = text.match(/^(.*?)([.,!?]*)$/);
  const body = m ? m[1] : text;
  const punct = m ? m[2] : '';
  return (
    <>
      <span style={{ color }}>{body}</span>
      {punct ? <span style={{ color: ink }}>{punct}</span> : null}
    </>
  );
};

export const CaptionTrack: React.FC<CaptionProps> = ({ shot, ...props }) => {
  const o = { ...CAPTION_DEFAULTS, ...props };
  const f = useCurrentFrame();
  const d = demoFrame(shot, f);
  const active = plan(shot, o).find((p) => d >= p.start && d < p.end);
  if (!active) return null;

  const t = d - active.start; // caption-local frame
  const life = active.end - active.start;
  const pill = ramp(t, 0, o.pillDur, EASE.slap);
  const exit = ramp(d, active.exitStart, o.exitDur, EASE.exit);
  const push = 1 + 0.02 * ramp(t, 0, life, EASE.smooth);
  const fs = o.fontSize;
  const dy = 0.38 * fs;
  const blur = 0.106 * fs;

  return (
    <div
      style={{
        position: 'absolute', left: o.x, top: o.top,
        transformOrigin: '0% 50%',
        transform: `translateY(${(-10 * exit).toFixed(2)}px) rotate(${o.tilt}deg) scale(${(mix(0.92, 1, pill) * push * mix(1, 0.97, exit)).toFixed(4)})`,
        opacity: clamp01(t / 3) * (1 - exit),
      }}
    >
      <div
        style={{
          display: 'inline-flex', alignItems: 'baseline', gap: '0.24em', whiteSpace: 'nowrap',
          padding: `${(0.3 * fs).toFixed(1)}px ${(0.62 * fs).toFixed(1)}px ${(0.38 * fs).toFixed(1)}px`,
          borderRadius: 999, background: o.fill,
          boxShadow: '0 0 0 5px #fff, 0 6px 14px 5px rgba(0,0,0,.14)',
          fontFamily: FONT, fontWeight: 800, fontSize: fs, lineHeight: 1, letterSpacing: '-0.01em',
          textTransform: 'lowercase', color: o.ink,
        }}
      >
        {active.words.map((w, i) => {
          const p = ramp(t, w.start, w.dur, EASE.out);
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                opacity: p,
                transform: `translateY(${((1 - p) * dy).toFixed(2)}px)`,
                filter: p >= 0.999 ? undefined : `blur(${((1 - p) * blur).toFixed(2)}px)`,
                letterSpacing: w.track ? `${(0.03 + (-0.025 - 0.03) * p).toFixed(4)}em` : undefined,
              }}
            >
              {w.hero ? <HeroText text={w.text} color={o.heroColor} ink={o.ink} /> : w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
