// Per-preset visual treatments for the Presets shot (DESIGN.md storyboard shot 4).
// Crisp, flat Sticker Sheet graphics only: no dark vignettes, no blur. Everything is a pure function
// of the frame (and of the capture's audio features), so renders are deterministic.
//
//   nightcore  white + pink manga speed lines around the video border, spinning "1.25×" vinyl sticker
//   slowed     lilac wash + two stepped, lilac-tinted ghost frames trailing 3 f and 6 f (riso echo)
//   lofi       warm butter/peach cream grade, static halftone paper grain, "● lo-fi" sticker stamp
//   bass       mint + accent-blue sticker rings radiating from behind the card on low-band peaks,
//              plus a 1.025x element-level card pump
//
// Each treatment fades in from its click frame (the frame the preset button lights up) and fades out
// when the next preset starts (or the clip cuts).
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C, EASE, FONT, mulberry32, ramp, mix, clamp01 } from '../tokens';
import { CLICKS } from '../capture-data';
import { DEMO_CLIPS, DEMO_EDL } from '../demo-edl';
import { DEST, SRC, demoFrame, featureAt, type Rect } from './layout';
import { VideoCrop } from './Desk';

export const PRESET_FX_DEFAULTS = {
  fadeIn: 8, // f, from the click frame
  fadeOut: 6, // f, from the next preset's click frame
  cardRadius: 24,
  nightcore: {
    lineColors: [C.white, C.pink] as string[],
    lines: 72,
    innerMin: 0.7, // inner tip of a line, as a fraction of the card half-size (centre stays clear)
    innerMax: 0.9,
    widthMin: 5, // px at the card edge
    widthMax: 15,
    reseedEvery: 3, // f between speed-line redraws (the manga flicker)
    vinylText: '1.25×',
    vinylSize: 190,
    vinylLabel: C.pink,
    vinylInset: 30, // px from the card's top-right corner
    vinylDegPerFrame: 8.3, // 33 1/3 rpm x 1.25
    textSize: 34,
  },
  slowed: {
    wash: C.lilac,
    washCentre: 0.08, // wash alpha at the centre and at the edges
    washEdge: 0.34,
    ghostTint: '#b3afff', // a deeper lilac so the multiply tint registers on the footage
    ghostBlend: 'lighten' as React.CSSProperties['mixBlendMode'], // echoes add light only: no grey murk over the darks
    ghosts: [
      { lag: 3, dx: -10, dy: 6, opacity: 0.6 },
      { lag: 6, dx: -20, dy: 12, opacity: 0.4 },
    ],
  },
  lofi: {
    grade: 'sepia(.38) saturate(.82) contrast(.93) brightness(1.05)',
    warmA: C.butter,
    warmB: C.peach,
    warmMultiply: 0.75,
    creamLift: 0.23, // screen-blended butter: lifts the blacks to a faded cream
    grainColor: '#6b4a2b',
    grainOpacity: 0.16,
    grainPitch: 7,
    grainDot: 1.25,
    stampText: 'lo-fi',
    stampBg: C.butter,
    stampDot: C.accent,
    stampInset: 32,
    textSize: 40,
  },
  bass: {
    ringColors: [C.mint, C.accent] as string[],
    ringWidths: [20, 10],
    ringStagger: 4, // f between the mint ring and the blue ring of one peak
    ringLife: 36, // f
    ringReach: 150, // px the ring travels out from the card edge
    rim: 4,
    peakThreshold: 0.8, // low-band onset threshold (features are normalised, p95 = 1)
    peakRefractory: 8, // f
    pump: 0.025,
    pumpAttack: 2,
    pumpDecay: 5, // f, exponential decay constant
  },
};
export type PresetFxParams = typeof PRESET_FX_DEFAULTS;
const P = PRESET_FX_DEFAULTS;

type PresetKey = 'nightcore' | 'slowed' | 'lofi' | 'bass';
type Window = { take: string; preset: PresetKey; start: number; end: number };

// Preset windows in demo-section frames, from the click log.
const WINDOWS: Window[] = (() => {
  const out: Window[] = [];
  for (const clip of DEMO_CLIPS.filter((c) => c.shot === 'presets')) {
    const cl = CLICKS.filter((c) => c.take === clip.take && c.label !== 'Karaoke tab').sort((a, b) => a.demoF - b.demoF);
    cl.forEach((c, i) => {
      const p = c.state.preset;
      if (p !== 'nightcore' && p !== 'slowed' && p !== 'lofi' && p !== 'bass') return;
      out.push({ take: clip.take, preset: p, start: c.demoF, end: cl[i + 1]?.demoF ?? clip.to });
    });
  }
  return out;
})();

const alphaOf = (w: Window, d: number, fadeIn = P.fadeIn, fadeOut = P.fadeOut) =>
  d < w.start ? 0 : ramp(d, w.start, fadeIn, EASE.out) * (1 - ramp(d, w.end, fadeOut, EASE.swift));

const merge = <T extends object>(base: T, over?: Partial<T>): T => ({ ...base, ...(over ?? {}) });

/** Clip to the player card's rounded rectangle (desk coordinates). */
const CardClip: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ position: 'absolute', left: DEST.player.x, top: DEST.player.y, width: DEST.player.w, height: DEST.player.h, borderRadius: P.cardRadius, overflow: 'hidden', ...style }}>
    {children}
  </div>
);
const LOCAL: Rect = { x: 0, y: 0, w: DEST.player.w, h: DEST.player.h };

// ---------------------------------------------------------------- nightcore
const SpeedLines: React.FC<{ d: number; a: number; o: PresetFxParams['nightcore'] }> = ({ d, a, o }) => {
  const { w, h } = DEST.player;
  const cx = w / 2, cy = h / 2;
  const rand = mulberry32(9001 + Math.floor(d / o.reseedEvery) * 131);
  const shoot = EASE.snappy(clamp01(a)); // lines shoot in from the edge as the treatment fades in
  const polys: React.ReactNode[] = [];
  for (let i = 0; i < o.lines; i++) {
    const ang = ((i + rand() * 0.8) / o.lines) * Math.PI * 2;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    // distance (in card half-size units) to the card edge along this ray
    const edge = 1 / Math.max(Math.abs(ca), Math.abs(sa));
    const k = mix(o.innerMin, o.innerMax, rand()) * edge;
    const tipK = mix(edge * 1.02, k, shoot);
    const outK = edge * 1.25;
    const tip = [cx + ca * tipK * cx, cy + sa * tipK * cy];
    const halfW = mix(o.widthMin, o.widthMax, rand()) / 2;
    const ox = cx + ca * outK * cx, oy = cy + sa * outK * cy;
    // perpendicular in screen space
    const px = -sa, py = ca;
    const pts = `${tip[0]},${tip[1]} ${ox + px * halfW * 1.25},${oy + py * halfW * 1.25} ${ox - px * halfW * 1.25},${oy - py * halfW * 1.25}`;
    polys.push(<polygon key={i} points={pts} fill={o.lineColors[i % o.lineColors.length]} opacity={i % 2 ? 1 : 0.95} />);
  }
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp01(a * 1.4) }}>
      {polys}
    </svg>
  );
};

const Vinyl: React.FC<{ d: number; start: number; a: number; o: PresetFxParams['nightcore'] }> = ({ d, start, a, o }) => {
  const S = o.vinylSize, r = S / 2;
  const land = ramp(d, start, 14, EASE.slap);
  const scale = mix(0.35, 1, land) * mix(0.6, 1, clamp01(a));
  const spin = (d - start) * o.vinylDegPerFrame;
  const x = DEST.player.x + DEST.player.w - o.vinylInset - S;
  const y = DEST.player.y + o.vinylInset;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: S, height: S, transform: `rotate(-1deg) scale(${scale})`, opacity: clamp01(a * 2), borderRadius: '50%', boxShadow: '0 0 0 5px #fff, 0 6px 14px 5px rgba(0,0,0,.14)' }}>
      <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} style={{ position: 'absolute', inset: 0 }}>
        <g transform={`rotate(${spin} ${r} ${r})`}>
          <circle cx={r} cy={r} r={r} fill="#121212" />
          {[0.93, 0.85, 0.77, 0.69, 0.61].map((k) => (
            <circle key={k} cx={r} cy={r} r={r * k} fill="none" stroke="#2e2e2e" strokeWidth={1.6} />
          ))}
          {/* flat sheen wedges, they turn with the disc so the spin reads */}
          <path d={`M${r},${r} L${r + r * Math.cos(-0.35)},${r + r * Math.sin(-0.35)} A${r},${r} 0 0 1 ${r + r * Math.cos(0.15)},${r + r * Math.sin(0.15)} Z`} fill="rgba(255,255,255,.16)" />
          <path d={`M${r},${r} L${r + r * Math.cos(Math.PI - 0.35)},${r + r * Math.sin(Math.PI - 0.35)} A${r},${r} 0 0 1 ${r + r * Math.cos(Math.PI + 0.15)},${r + r * Math.sin(Math.PI + 0.15)} Z`} fill="rgba(255,255,255,.1)" />
          <circle cx={r} cy={r * 0.16} r={4.5} fill="#fff" />
        </g>
        <circle cx={r} cy={r} r={r * 0.53} fill={o.vinylLabel} stroke="#fff" strokeWidth={3} />
      </svg>
      {/* the label text stays upright so "1.25×" reads */}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 800, fontSize: o.textSize, color: C.ink, letterSpacing: '-0.02em', textTransform: 'lowercase' }}>
        {o.vinylText}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- slowed + reverb
const SlowedFX: React.FC<{ take: string; startFrom: number; a: number; o: PresetFxParams['slowed'] }> = ({ take, startFrom, a, o }) => (
  <>
    <CardClip>
      {o.ghosts.map((g, i) => (
        <div key={i} style={{ position: 'absolute', inset: 0, opacity: g.opacity * a, mixBlendMode: o.ghostBlend, transform: `translate(${g.dx}px, ${g.dy}px)` }}>
          <VideoCrop take={take} startFrom={startFrom - g.lag} src={SRC.player} dest={LOCAL} filter="saturate(.6) brightness(1.12)" />
          <div style={{ position: 'absolute', inset: 0, background: o.ghostTint, mixBlendMode: 'multiply' }} />
        </div>
      ))}
      <div
        style={{
          position: 'absolute', inset: 0, opacity: a,
          background: `radial-gradient(ellipse 62% 62% at 50% 50%, ${hexA(o.wash, o.washCentre)} 0%, ${hexA(o.wash, o.washCentre)} 45%, ${hexA(o.wash, o.washEdge)} 100%)`,
        }}
      />
    </CardClip>
  </>
);

// ---------------------------------------------------------------- lo-fi
const HALFTONE_ID = 'mt-lofi-halftone';
const LofiFX: React.FC<{ d: number; start: number; a: number; o: PresetFxParams['lofi'] }> = ({ d, start, a, o }) => {
  const land = ramp(d, start + 2, 14, EASE.slap);
  return (
    <>
      <CardClip>
        <div style={{ position: 'absolute', inset: 0, opacity: a, backdropFilter: o.grade, WebkitBackdropFilter: o.grade }} />
        <div style={{ position: 'absolute', inset: 0, opacity: a * o.warmMultiply, background: `linear-gradient(135deg, ${o.warmA} 0%, ${o.warmB} 100%)`, mixBlendMode: 'multiply' }} />
        <div style={{ position: 'absolute', inset: 0, opacity: a * o.creamLift, background: o.warmA, mixBlendMode: 'screen' }} />
        <svg width={DEST.player.w} height={DEST.player.h} style={{ position: 'absolute', inset: 0, opacity: a * o.grainOpacity, mixBlendMode: 'multiply' }}>
          <defs>
            <pattern id={HALFTONE_ID} width={o.grainPitch} height={o.grainPitch} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <circle cx={o.grainPitch / 2} cy={o.grainPitch / 2} r={o.grainDot} fill={o.grainColor} />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${HALFTONE_ID})`} />
        </svg>
      </CardClip>
      <div
        style={{
          position: 'absolute', right: 1920 - (DEST.player.x + DEST.player.w) + o.stampInset, top: DEST.player.y + o.stampInset,
          transform: `rotate(-1deg) scale(${mix(0.4, 1, land)})`, transformOrigin: '100% 0%', opacity: clamp01(a * 2),
          background: o.stampBg, borderRadius: 999, padding: '12px 28px 14px 24px', boxShadow: '0 0 0 5px #fff, 0 6px 14px 5px rgba(0,0,0,.14)',
          fontFamily: FONT, fontWeight: 800, fontSize: o.textSize, color: C.ink, lineHeight: 1, display: 'flex', alignItems: 'center', gap: 14, textTransform: 'lowercase',
        }}
      >
        <span style={{ width: o.textSize * 0.42, height: o.textSize * 0.42, borderRadius: '50%', background: o.stampDot, display: 'inline-block' }} />
        {o.stampText}
      </div>
    </>
  );
};

const hexA = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
};

/** Rendered inside the player card per clip (via Desk playerFx). */
export const PresetFX: React.FC<{ take: string; startFrom: number; clipFrom: number; params?: { [K in keyof PresetFxParams]?: Partial<PresetFxParams[K]> } }> = ({ take, startFrom, clipFrom, params }) => {
  const local = useCurrentFrame(); // clip-local (Desk mounts us inside the clip's Sequence)
  const d = DEMO_EDL.presets.from + clipFrom + local;
  const fadeIn = (params?.fadeIn as number | undefined) ?? P.fadeIn;
  const fadeOut = (params?.fadeOut as number | undefined) ?? P.fadeOut;
  const nc = merge(P.nightcore, params?.nightcore);
  const sl = merge(P.slowed, params?.slowed);
  const lf = merge(P.lofi, params?.lofi);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {WINDOWS.filter((w) => w.take === take).map((w) => {
        const a = alphaOf(w, d, fadeIn, fadeOut);
        if (a <= 0.002) return null;
        if (w.preset === 'nightcore')
          return (
            <div key={w.preset}>
              <CardClip>
                <SpeedLines d={d} a={a} o={nc} />
              </CardClip>
              <Vinyl d={d} start={w.start} a={a} o={nc} />
            </div>
          );
        if (w.preset === 'slowed') return <SlowedFX key={w.preset} take={take} startFrom={startFrom} a={a} o={sl} />;
        if (w.preset === 'lofi') return <LofiFX key={w.preset} d={d} start={w.start} a={a} o={lf} />;
        return null; // bass: rings behind the card + pump (below)
      })}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- bass boosted
const BASS = WINDOWS.find((w) => w.preset === 'bass');

/** Low-band onsets (demo frames) while bass boosted is active. */
const bassOnsets = (o: PresetFxParams['bass']): number[] => {
  if (!BASS) return [];
  const out: number[] = [];
  for (let d = BASS.start; d < BASS.end; d++) {
    const v = featureAt(d, 'low');
    const prev = d > BASS.start ? featureAt(d - 1, 'low') : 0;
    if (v >= o.peakThreshold && prev < o.peakThreshold && (out.length === 0 || d - out[out.length - 1] >= o.peakRefractory)) out.push(d);
  }
  return out;
};
const ONSETS = bassOnsets(P.bass);

/** Rendered on the desk behind the player card (bass rings). */
export const BassRings: React.FC<{ params?: Partial<PresetFxParams['bass']> }> = ({ params }) => {
  const o = merge(P.bass, params);
  const onsets = params ? bassOnsets(o) : ONSETS;
  const d = demoFrame('presets', useCurrentFrame());
  if (!BASS) return null;
  const fade = 1 - ramp(d, BASS.end, P.fadeOut, EASE.swift);
  const rings: React.ReactNode[] = [];
  onsets.forEach((on, i) => {
    o.ringColors.forEach((col, j) => {
      const t0 = on + j * o.ringStagger;
      const t = (d - t0) / o.ringLife;
      if (t < 0 || t >= 1) return;
      const grow = EASE.out(t);
      const m = grow * o.ringReach; // px beyond the card edge (outer edge of the band)
      const bw = o.ringWidths[j % o.ringWidths.length] * mix(1, 0.6, grow);
      const alpha = (t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45) * fade;
      const { x, y, w, h } = DEST.player;
      rings.push(
        <div
          key={`${i}-${j}`}
          style={{
            position: 'absolute', left: x - m, top: y - m, width: w + 2 * m, height: h + 2 * m,
            borderRadius: P.cardRadius + m, border: `${bw}px solid ${col}`, opacity: alpha,
            boxShadow: `0 0 0 ${o.rim}px #fff, inset 0 0 0 ${o.rim}px #fff, 0 4px 10px rgba(0,0,0,.08)`,
          }}
        />,
      );
    });
  });
  return <AbsoluteFill style={{ pointerEvents: 'none' }}>{rings}</AbsoluteFill>;
};

/** Element-level card pump (CSS transform string) for the current shot-local frame. */
export const usePlayerPump = (params?: Partial<PresetFxParams['bass']>): string | undefined => {
  const o = merge(P.bass, params);
  const d = demoFrame('presets', useCurrentFrame());
  if (!BASS || d < BASS.start || d >= BASS.end + 12) return undefined;
  let env = 0;
  for (const on of params ? bassOnsets(o) : ONSETS) {
    if (d < on) continue;
    const dt = d - on;
    const e = dt <= o.pumpAttack ? EASE.out(dt / o.pumpAttack) : Math.exp(-(dt - o.pumpAttack) / o.pumpDecay);
    env = Math.max(env, e);
  }
  const s = 1 + o.pump * env;
  return s > 1.0005 ? `scale(${s.toFixed(4)})` : undefined;
};
