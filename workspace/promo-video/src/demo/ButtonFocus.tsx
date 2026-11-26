// The "obvious button" layer + cursor for every click of a demo shot.
// Cards: cursor-flyover (the hand leads: SVG cursor flies in, presses, ripple on the logged frame) and
// scanline-annotate-focus (annotate half only: corner-bracket snap with one overshoot, focus flash, typed label).
// Plus the design's custom parts: a paper-wash dim of the panel sticker with a cut-out, and a 2.2x loupe
// cut from the same capture video, placed over the dimmed panel (never over the player).
//
// Timeline per click, C = click.demoF (the frame the button lights up), C2 = demoF2 ?? C:
//   full:  C-22 cursor fades in at its rest spot · C-16..C-4 cursor leg (12 f, swift, light bow)
//          C-14..C-6 dim in · C-10 bracket spring (peak ≈1.08 at ≈C-2) · C-8 loupe slaps in · C-5 label types
//          C-2..C+1 press (scale 0.9) · C ripple (and C2 ripple) · hold to C2+20 · release C2+20..C2+28
//   quick: cursor + bracket only, bracket C-5..C+6 (≈0.37 s), no dim / loupe / label
// Between highlights the layer is empty: the cursor drifts off and fades with the release, unless the next
// click's leg starts within a few frames (karaoke tab -> remove vocals), then it flies station to station.
import React from 'react';
import { Sequence, spring, useCurrentFrame } from 'remotion';
import type { Click } from '../capture-data';
import { DEMO_EDL } from '../demo-edl';
import { C, EASE, FONT, mix, ramp } from '../tokens';
import { VideoCrop } from './Desk';
import { DEST, SRC, type Rect, type ShotKey, clicksOf, clipAt, demoFrame, panelToDesk } from './layout';

type LabelText = { head: string; detail?: string };

export const BUTTON_FOCUS_DEFAULTS = {
  accent: C.accent as string,
  ink: C.ink as string,
  white: C.white as string,
  /** Paper wash over the panel sticker (35% presence), not a dark dim. */
  wash: 'rgba(247,247,245,0.66)',
  // bracket ring
  ringStroke: 4,
  ringRim: 4, // white under-rim each side of the blue stroke
  ringPad: 14, // margin around the logged bbox (desk px)
  ringOutset: 76, // bracket starts this far outside and springs in
  ringSpring: { damping: 20, stiffness: 260, mass: 1 }, // one visible overshoot ≈1.08
  quickSpring: { damping: 25, stiffness: 420, mass: 1 },
  cutRadius: 18,
  // label tag
  labelSize: 34,
  labelH: 58,
  labelTilt: -1,
  typeRate: 2.2, // chars per frame
  labels: {
    '+1': { head: 'transpose', detail: '+1' },
    '1.25×': { head: 'speed', detail: '1.25×' },
    Nightcore: { head: 'nightcore' },
    'Slowed + Reverb': { head: 'slowed + reverb' },
    'Lo-fi': { head: 'lo-fi' },
    'Bass Boosted': { head: 'bass boosted' },
    'Remove vocals': { head: 'remove vocals' },
    'Karaoke tab': { head: 'karaoke' },
  } as Record<string, LabelText>,
  /** Short label on 'quick' clicks (the karaoke tab). Off: the 0.35 s window is too short to read a typed tag. */
  quickLabel: false,
  // loupe
  loupeZoom: 2.2, // relative to the panel sticker on the desk
  loupeMaxW: 440,
  loupeMaxH: 150, // ≈15 capture px above/below a 44 px button: the neighbour rows show as pill edges, never as sliced glyphs
  loupeMargin: { x: 56, y: 34 }, // capture px around the bbox
  loupeRadius: 24,
  loupeTilt: -1,
  // cursor
  cursorSize: 44,
  pressScale: 0.9,
  // timing (frames, relative to the click frame C or the last click C2)
  t: {
    cursorFadeIn: 22,
    cursorLeg: 16,
    cursorFly: 12,
    dimIn: 14,
    dimDur: 8,
    ring: 10,
    loupe: 8,
    label: 5,
    hold: 20,
    release: 8,
    quickRing: 5,
    quickHold: 2,
    quickRelease: 4, // quick bracket C-5..C+6 = 11 f ≈ 0.37 s (design: ≈0.35 s)
    ripple: 18,
  },
};
export type ButtonFocusProps = { shot: ShotKey } & Partial<typeof BUTTON_FOCUS_DEFAULTS>;
type P = typeof BUTTON_FOCUS_DEFAULTS;

const rgba = (hex: string, a: number) => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
};
const springAt = (d: number, start: number, config: { damping: number; stiffness: number; mass: number }) =>
  d < start ? 0 : spring({ frame: d - start, fps: 30, config });

// ───────── per-click geometry and schedule ─────────
type Plan = {
  click: Click;
  quick: boolean;
  c: number; // click frame (demo)
  c2: number; // last click frame (demo)
  btn: Rect; // button on the desk
  ring: Rect; // bbox + pad
  tip: { x: number; y: number }; // cursor tip / ripple centre
  rest: { x: number; y: number };
  relStart: number;
  relEnd: number;
  chainedFromPrev: boolean;
  chainedToNext: boolean;
  label: LabelText & { twice: boolean };
  labelSide: 'below' | 'above';
  loupe: { src: Rect; dest: Rect };
};

const PANEL_R = SRC.panelRadius * DEST.panelScale;
const panelCx = DEST.panel.x + DEST.panel.w / 2;

const labelFor = (p: P, k: Click): LabelText => {
  if (p.labels[k.label]) return p.labels[k.label];
  return { head: k.label.toLowerCase() };
};

const planClicks = (shot: ShotKey, p: P): Plan[] => {
  const list = clicksOf(shot);
  const plans: Plan[] = list.map((click) => {
    const quick = click.focus === 'quick';
    const c = click.demoF;
    const c2 = click.demoF2 ?? c;
    const btn = panelToDesk(click.bbox);
    const ring = { x: btn.x - p.ringPad, y: btn.y - p.ringPad, w: btn.w + p.ringPad * 2, h: btn.h + p.ringPad * 2 };
    const tip = { x: btn.x + btn.w / 2 + Math.min(22, btn.w * 0.18), y: btn.y + btn.h / 2 + 3 };
    const rest = {
      x: Math.max(DEST.panel.x + 34, Math.min(DEST.panel.x + DEST.panel.w - 60, tip.x - 150)),
      y: Math.min(DEST.panel.y + DEST.panel.h - 70, tip.y + 150),
    };
    const relStart = quick ? c + p.t.quickHold : c2 + p.t.hold;
    const relEnd = relStart + (quick ? p.t.quickRelease : p.t.release);
    // label goes below (right-aligned to the ring) unless it would leave the panel
    const below = ring.y + ring.h + 18 + p.labelH + 12 < DEST.panel.y + DEST.panel.h;
    // loupe: same capture region around the button, magnified, in the other half of the panel
    const sc = p.loupeZoom * DEST.panelScale;
    const sw = Math.min(click.bbox.w + p.loupeMargin.x * 2, p.loupeMaxW / sc);
    const sh = Math.min(click.bbox.h + p.loupeMargin.y * 2, p.loupeMaxH / sc);
    const ccx = Math.max(SRC.panel.x + sw / 2, Math.min(SRC.panel.x + SRC.panel.w - sw / 2, click.bbox.x + click.bbox.w / 2));
    const ccy = click.bbox.y + click.bbox.h / 2;
    const src = { x: ccx - sw / 2, y: ccy - sh / 2, w: sw, h: sh };
    const upper = btn.y + btn.h / 2 < DEST.panel.y + DEST.panel.h / 2;
    const dcy = upper ? 722 : 300;
    const dest = { x: panelCx - (sw * sc) / 2, y: dcy - (sh * sc) / 2, w: sw * sc, h: sh * sc };
    return {
      click, quick, c, c2, btn, ring, tip, rest, relStart, relEnd,
      chainedFromPrev: false, chainedToNext: false,
      label: { ...labelFor(p, click), twice: click.twice && click.demoF2 != null },
      labelSide: below ? 'below' : 'above',
      loupe: { src, dest },
    };
  });
  // station-to-station: keep the cursor when the next leg starts right after this release
  for (let i = 0; i + 1 < plans.length; i++) {
    const nextLeg = plans[i + 1].c - p.t.cursorLeg;
    if (nextLeg - plans[i].relEnd < 12) {
      plans[i].chainedToNext = true;
      plans[i + 1].chainedFromPrev = true;
    }
  }
  return plans;
};

// ───────── dim: paper wash over the panel sticker with a rounded cut-out ─────────
const Dim: React.FC<{ pl: Plan; d: number; p: P; id: string }> = ({ pl, d, p, id }) => {
  const a = ramp(d, pl.c - p.t.dimIn, p.t.dimDur, EASE.out) * (1 - ramp(d, pl.relStart, p.t.release, EASE.smooth));
  if (a <= 0.001) return null;
  const P0 = DEST.panel;
  const r = pl.ring;
  return (
    <svg width={P0.w} height={P0.h} style={{ position: 'absolute', left: P0.x, top: P0.y, opacity: a }}>
      <defs>
        <mask id={id}>
          <rect x={0} y={0} width={P0.w} height={P0.h} rx={PANEL_R} fill="#fff" />
          <rect x={r.x - P0.x} y={r.y - P0.y} width={r.w} height={r.h} rx={p.cutRadius} fill="#000" />
        </mask>
      </defs>
      <rect x={0} y={0} width={P0.w} height={P0.h} fill={p.wash} mask={`url(#${id})`} />
    </svg>
  );
};

// ───────── bracket ring (corner L's, white sticker under-rim) + focus flash ─────────
const Bracket: React.FC<{ pl: Plan; d: number; p: P }> = ({ pl, d, p }) => {
  const ft = pl.c - (pl.quick ? p.t.quickRing : p.t.ring);
  if (d < ft || d >= pl.relEnd) return null;
  const s = springAt(d, ft, pl.quick ? p.quickSpring : p.ringSpring);
  const rel = ramp(d, pl.relStart, pl.relEnd - pl.relStart, EASE.smooth);
  const pad = p.ringOutset * (1 - s) + 24 * rel;
  const op = Math.min(1, (d - ft + 1) / 3) * (1 - rel);
  const short = Math.min(pl.ring.w, pl.ring.h);
  const armEnd = Math.min(26, short / 3);
  const arm = (armEnd * 40) / 26 - ((armEnd * 14) / 26) * ramp(d, ft + 3, 12, EASE.out);
  const flash = ramp(d, ft + 3, 3, EASE.out) * (1 - ramp(d, ft + 6, 12, EASE.out));
  const x = pl.ring.x - pad, y = pl.ring.y - pad, w = pl.ring.w + pad * 2, h = pl.ring.h + pad * 2;
  const path = [
    `M${x} ${y + arm}V${y}H${x + arm}`,
    `M${x + w - arm} ${y}H${x + w}V${y + arm}`,
    `M${x + w} ${y + h - arm}V${y + h}H${x + w - arm}`,
    `M${x + arm} ${y + h}H${x}V${y + h - arm}`,
  ].join('');
  return (
    <>
      <div style={{
        position: 'absolute', left: pl.ring.x, top: pl.ring.y, width: pl.ring.w, height: pl.ring.h, borderRadius: p.cutRadius,
        background: rgba(p.accent, 0.075 * flash), boxShadow: `inset 0 0 0 2px ${rgba(p.accent, 0.4 * flash)}`,
      }} />
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: op, filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.18))' }}>
        <path d={path} fill="none" stroke={p.white} strokeWidth={p.ringStroke + p.ringRim * 2} strokeLinecap="round" strokeLinejoin="round" />
        <path d={path} fill="none" stroke={p.accent} strokeWidth={p.ringStroke} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </>
  );
};

// ───────── label tag: accent sticker pill with a pointer, typed in, grows from the anchored right edge ─────────
const Label: React.FC<{ pl: Plan; d: number; p: P }> = ({ pl, d, p }) => {
  if (pl.quick && !p.quickLabel) return null;
  const s0 = pl.c - (pl.quick ? 2 : p.t.label);
  if (d < s0 || d >= pl.relEnd) return null;
  const head = pl.label.head;
  const base = pl.label.detail ? `${head} ${pl.label.detail}` : head;
  const suffix = pl.label.twice ? ' ×2' : '';
  // the "×2" types in on the second click, so the tag counts the presses
  const typedBase = Math.min(base.length, Math.floor((d - s0) * p.typeRate + 1));
  const typedSuf = suffix && d >= pl.c2 ? Math.min(suffix.length, Math.floor((d - pl.c2) * p.typeRate + 1)) : 0;
  const shown = base.slice(0, typedBase) + suffix.slice(0, typedSuf);
  const typing = typedBase < base.length || (suffix !== '' && typedSuf < suffix.length && d >= pl.c2);
  const headShown = shown.slice(0, Math.min(shown.length, head.length));
  const restShown = shown.slice(head.length);
  const pop = ramp(d, s0, 4, EASE.out);
  const rise = ramp(d, s0, 12, EASE.out);
  const rel = ramp(d, pl.relStart, pl.relEnd - pl.relStart, EASE.smooth);
  const below = pl.labelSide === 'below';
  const right = Math.min(DEST.panel.x + DEST.panel.w - 14, pl.ring.x + pl.ring.w);
  const top = below ? pl.ring.y + pl.ring.h + 22 : pl.ring.y - 22 - p.labelH;
  const dy = (below ? 1 : -1) * ((1 - rise) * 8 + rel * 6);
  const tailX = Math.max(30, Math.min(90, right - (pl.btn.x + pl.btn.w / 2))); // pointer under the button centre
  return (
    <div style={{
      position: 'absolute', right: 1920 - right, top, height: p.labelH, opacity: pop * (1 - rel),
      transform: `translateY(${dy.toFixed(2)}px) rotate(${p.labelTilt}deg)`, transformOrigin: '100% 50%',
    }}>
      {/* pointer (behind the pill so its base merges with the rim) */}
      <svg width={36} height={22} viewBox="0 0 36 22" style={{
        position: 'absolute', right: tailX - 18, top: below ? -17 : p.labelH - 5, overflow: 'visible',
        transform: below ? undefined : 'scaleY(-1)',
      }}>
        <path d="M2 22 L18 3 L34 22 Z" fill={p.accent} stroke={p.white} strokeWidth={5} strokeLinejoin="round" paintOrder="stroke" />
      </svg>
      <div style={{
        position: 'relative', height: p.labelH, borderRadius: 999, background: p.accent, color: p.white,
        boxShadow: `0 0 0 5px ${p.white}, 0 6px 14px 4px rgba(0,0,0,.16)`,
        display: 'flex', alignItems: 'center', padding: '0 24px', boxSizing: 'border-box', whiteSpace: 'pre',
        fontFamily: FONT, fontWeight: 800, fontSize: p.labelSize, lineHeight: 1, letterSpacing: '-0.01em', textTransform: 'lowercase',
      }}>
        <span>{headShown}</span>
        <span style={{ color: 'rgba(255,255,255,0.82)' }}>{restShown}</span>
        {typing && <span style={{ display: 'inline-block', width: 13, height: p.labelSize * 0.86, marginLeft: 3, borderRadius: 3, background: 'rgba(255,255,255,0.88)' }} />}
      </div>
    </div>
  );
};

// ───────── loupe: the button region of the same capture frame, 2.2x, a white-rimmed sticker over the dimmed panel ─────────
// One wrapper carries the rim, the tilt, the slap-in and the release; the video inside it is mounted only while the
// loupe is up, in a Sequence aligned to the clip, so it shows the same capture frame as the panel sticker.
const Loupe: React.FC<{ pl: Plan; d: number; p: P; shot: ShotKey }> = ({ pl, d, p, shot }) => {
  const s0 = pl.c - p.t.loupe;
  if (d < s0 || d >= pl.relEnd) return null;
  const slap = ramp(d, s0, 10, EASE.slap); // ≈1.08 overshoot
  const rel = ramp(d, pl.relStart, pl.relEnd - pl.relStart, EASE.smooth);
  const sc = mix(0.6, 1, slap) * mix(1, 0.8, rel);
  const op = ramp(d, s0, 4, EASE.out) * (1 - rel);
  const { dest, src } = pl.loupe;
  const clip = clipAt(pl.c);
  const base = DEMO_EDL[shot].from;
  const vs = Math.max(clip.from, s0);
  const ve = Math.min(clip.to, pl.relEnd);
  return (
    <div style={{
      position: 'absolute', left: dest.x, top: dest.y, width: dest.w, height: dest.h, borderRadius: p.loupeRadius,
      background: p.white, boxShadow: `0 0 0 5px ${p.white}, 0 10px 24px 6px rgba(0,0,0,.18)`,
      opacity: op, transform: `rotate(${p.loupeTilt}deg) scale(${sc.toFixed(4)})`, transformOrigin: '50% 50%',
    }}>
      {ve > vs && (
        // Sequence frames are shot-local; the wrapper is positioned, so the crop sits at (0,0) inside it
        <Sequence from={vs - base} durationInFrames={ve - vs} name={`loupe-${pl.click.label}`} layout="none">
          <VideoCrop take={clip.take} startFrom={clip.srcFrom + (vs - clip.from)} src={src} dest={{ x: 0, y: 0, w: dest.w, h: dest.h }} radius={p.loupeRadius} />
        </Sequence>
      )}
    </div>
  );
};

// ───────── ripple: accent ring from the click point, 18 f, starts exactly on the logged frame ─────────
const Ripple: React.FC<{ at: number; d: number; x: number; y: number; p: P }> = ({ at, d, x, y, p }) => {
  const pf = d - at;
  if (pf < 0 || pf >= p.t.ripple) return null;
  const r = pf / p.t.ripple;
  return (
    <div style={{
      position: 'absolute', left: x - 40, top: y - 40, width: 80, height: 80, borderRadius: 40,
      border: `4px solid ${rgba(p.accent, (1 - r) * 0.95)}`, background: rgba(p.accent, (1 - r) * 0.12),
      boxShadow: `0 0 0 3px ${rgba('#ffffff', (1 - r) * 0.85)}`,
      transform: `scale(${(0.3 + EASE.out(r) * 1.2).toFixed(4)})`,
    }} />
  );
};

// ───────── cursor: white arrow, black outline, sticker shadow ─────────
const CURSOR_PATH = 'M4.5 2.5 L4.5 19.2 L8.9 15 L11.9 21.6 L14.9 20.3 L11.9 13.8 L18.2 13.4 Z';
const Cursor: React.FC<{ x: number; y: number; press: number; opacity: number; p: P }> = ({ x, y, press, opacity, p }) => {
  if (opacity <= 0.001) return null;
  const k = p.cursorSize / 24;
  const tipX = 4.5 * k, tipY = 2.5 * k;
  const sc = 1 - (1 - p.pressScale) * press;
  return (
    <svg viewBox="0 0 24 24" width={p.cursorSize} height={p.cursorSize} style={{
      position: 'absolute', left: x - tipX, top: y - tipY, overflow: 'visible', opacity,
      filter: 'drop-shadow(0 2px 2px rgba(0,0,0,.24)) drop-shadow(0 7px 10px rgba(0,0,0,.16))',
      transform: `scale(${sc.toFixed(4)})`, transformOrigin: `${tipX}px ${tipY}px`,
    }}>
      <path d={CURSOR_PATH} fill={p.white} stroke={p.ink} strokeWidth={1.7} strokeLinejoin="round" />
    </svg>
  );
};

const cursorState = (plans: Plan[], d: number, p: P) => {
  // the plan that owns the cursor: the last one whose appearance has started
  let i = -1;
  for (let k = 0; k < plans.length; k++) {
    const pl = plans[k];
    const start = pl.chainedFromPrev ? pl.c - p.t.cursorLeg : pl.c - p.t.cursorFadeIn;
    if (d >= start) i = k;
  }
  if (i < 0) return null;
  const pl = plans[i];
  if (!pl.chainedToNext && d >= pl.relEnd) return null;
  const from = pl.chainedFromPrev ? plans[i - 1].tip : pl.rest;
  const legStart = pl.c - p.t.cursorLeg;
  const u = ramp(d, legStart, p.t.cursorFly, EASE.swift);
  const dx = pl.tip.x - from.x, dy = pl.tip.y - from.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const bow = Math.sin(Math.PI * u) * Math.min(60, len * 0.12);
  let x = mix(from.x, pl.tip.x, u) + (-dy / len) * bow;
  let y = mix(from.y, pl.tip.y, u) + (dx / len) * bow;
  let opacity = pl.chainedFromPrev ? 1 : ramp(d, pl.c - p.t.cursorFadeIn, 6, EASE.out);
  if (!pl.chainedToNext) {
    const out = ramp(d, pl.relStart, pl.relEnd - pl.relStart, EASE.smooth);
    x += 46 * out;
    y += 58 * out;
    opacity *= 1 - out;
  }
  let press = 0;
  for (const at of pl.c2 !== pl.c ? [pl.c, pl.c2] : [pl.c]) {
    const pf = d - at;
    if (pf > -2 && pf < 8) press = Math.max(press, pf < 1 ? ramp(pf, -2, 3, EASE.swift) : 1 - ramp(pf, 1, 6, EASE.overshoot));
  }
  return { x, y, opacity, press };
};

export const ButtonFocusTrack: React.FC<ButtonFocusProps> = ({ shot, ...over }) => {
  const p: P = { ...BUTTON_FOCUS_DEFAULTS, ...over, t: { ...BUTTON_FOCUS_DEFAULTS.t, ...(over.t ?? {}) } };
  const local = useCurrentFrame();
  const d = demoFrame(shot, local);
  const plans = planClicks(shot, p);
  const cur = cursorState(plans, d, p);
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {plans.filter((pl) => !pl.quick).map((pl, i) => <Dim key={`dim${i}`} pl={pl} d={d} p={p} id={`bf-${shot}-${i}`} />)}
      {plans.map((pl, i) => <Bracket key={`br${i}`} pl={pl} d={d} p={p} />)}
      {plans.filter((pl) => !pl.quick).map((pl, i) => (
        <Loupe key={`lp${i}`} pl={pl} d={d} p={p} shot={shot} />
      ))}
      {plans.map((pl, i) => <Label key={`lb${i}`} pl={pl} d={d} p={p} />)}
      {plans.flatMap((pl, i) => (pl.c2 !== pl.c ? [pl.c, pl.c2] : [pl.c]).map((at, j) => (
        <Ripple key={`rp${i}-${j}`} at={at} d={d} x={pl.tip.x} y={pl.tip.y} p={p} />
      )))}
      {cur && <Cursor x={cur.x} y={cur.y} press={cur.press} opacity={cur.opacity} p={p} />}
    </div>
  );
};
