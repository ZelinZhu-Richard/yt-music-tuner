import { AbsoluteFill, OffthreadVideo, Sequence, interpolateColors, staticFile, useCurrentFrame } from 'remotion';
import { Paper } from '../Paper';
import { C, VIBE, type Vibe, ramp, EASE } from '../tokens';
import { DEMO_EDL } from '../demo-edl';
import { DEST, SRC, PLAYER_S, type Rect, type ShotKey, clipsOf, demoFrame, stateAt } from './layout';
import { CLICKS } from '../capture-data';

/** A rectangle of the capture video, scaled into a destination rectangle (clipped, rounded). */
export const VideoCrop: React.FC<{ take: string; startFrom: number; src: Rect; dest: Rect; radius?: number; style?: React.CSSProperties; filter?: string }> = ({
  take, startFrom, src, dest, radius = 0, style, filter,
}) => {
  const s = dest.w / src.w;
  return (
    <div style={{ position: 'absolute', left: dest.x, top: dest.y, width: dest.w, height: dest.h, overflow: 'hidden', borderRadius: radius, ...style }}>
      <OffthreadVideo
        src={staticFile(`capture/${take}.mp4`)}
        startFrom={Math.max(0, startFrom)}
        muted
        style={{ position: 'absolute', left: -src.x * s, top: -src.y * s, width: 1920 * s, height: 1200 * s, maxWidth: 'none', filter }}
      />
    </div>
  );
};

export const vibeOf = (shot: ShotKey, demoF: number): Vibe => {
  if (shot === 'karaoke') {
    const tab = CLICKS.find((c) => c.take === 'C' && c.label === 'Karaoke tab');
    return tab && demoF >= tab.demoF ? 'karaoke' : 'tune';
  }
  const p = stateAt(demoF).state.preset;
  return p === 'nightcore' || p === 'slowed' || p === 'lofi' || p === 'bass' ? p : 'tune';
};

/** Desk margin tint: snaps (12 f ease) to the active mode's pastel. */
export const useVibeColor = (shot: ShotKey) => {
  const f = useCurrentFrame();
  const d = demoFrame(shot, f);
  const now = vibeOf(shot, d);
  // find when the current vibe started (last change at or before d)
  let start = DEMO_EDL[shot].from, prev: Vibe = vibeOf(shot, DEMO_EDL[shot].from);
  for (let x = DEMO_EDL[shot].from; x <= d; x++) {
    const v = vibeOf(shot, x);
    if (v !== prev) { start = x; }
    prev = v;
  }
  const before = start > DEMO_EDL[shot].from ? vibeOf(shot, start - 1) : now;
  const t = ramp(d, start, 12, EASE.smooth);
  return { color: interpolateColors(t, [0, 1], [VIBE[before], VIBE[now]]), vibe: now };
};

export const CARD_STYLE: React.CSSProperties = {
  boxShadow: '0 0 0 5px #fff, 0 10px 28px 6px rgba(0,0,0,.16)',
  background: '#000',
};

/**
 * The desk for one demo shot: tinted paper, the player card and the panel sticker, cut from the
 * shot's clips. `playerFx` renders inside/over the player card per clip (preset treatments);
 * `behindPlayer` renders on the desk behind the card (bass rings).
 */
export const Desk: React.FC<{
  shot: ShotKey;
  playerFx?: (args: { take: string; startFrom: number; clipFrom: number }) => React.ReactNode;
  behindPlayer?: React.ReactNode;
  playerTransform?: string;
  children?: React.ReactNode;
}> = ({ shot, playerFx, behindPlayer, playerTransform, children }) => {
  const { color } = useVibeColor(shot);
  const base = DEMO_EDL[shot].from;
  return (
    <AbsoluteFill>
      <Paper tint={color} tintOpacity={0.55} />
      {behindPlayer}
      {clipsOf(shot).map((c) => (
        <Sequence key={c.take} from={c.from - base} durationInFrames={c.to - c.from} name={`clip-${c.take}`}>
          <div style={{ position: 'absolute', inset: 0, transform: playerTransform, transformOrigin: `${DEST.player.x + DEST.player.w / 2}px ${DEST.player.y + DEST.player.h / 2}px` }}>
            <div style={{ position: 'absolute', left: DEST.player.x, top: DEST.player.y, width: DEST.player.w, height: DEST.player.h, borderRadius: 24, ...CARD_STYLE }} />
            <VideoCrop take={c.take} startFrom={c.srcFrom} src={SRC.player} dest={DEST.player} radius={24} />
            {playerFx?.({ take: c.take, startFrom: c.srcFrom, clipFrom: c.from - base })}
          </div>
          <PanelSticker take={c.take} startFrom={c.srcFrom} clipFrom={c.from} />
        </Sequence>
      ))}
      {children}
    </AbsoluteFill>
  );
};

export { PLAYER_S };

// The karaoke page is shorter than the tune page: once take C's karaoke tab lights up, the real panel ends
// at capture y ≈ 998 (measured on public/capture/C.mp4), so the sticker follows it instead of showing an
// empty band (final review). The panel repaints in one frame, so the sticker switches on that frame too.
const KARAOKE_PANEL_BOTTOM = 998;
const PanelSticker: React.FC<{ take: string; startFrom: number; clipFrom: number }> = ({ take, startFrom, clipFrom }) => {
  const f = useCurrentFrame();
  const tab = CLICKS.find((k) => k.take === 'C' && k.label === 'Karaoke tab');
  const short = take === 'C' && tab != null && clipFrom + f >= tab.demoF;
  const srcRect = short ? { ...SRC.panel, h: KARAOKE_PANEL_BOTTOM - SRC.panel.y } : SRC.panel;
  const dest = { ...DEST.panel, h: srcRect.h * DEST.panelScale };
  const r = SRC.panelRadius * DEST.panelScale;
  return (
    <>
      <div style={{ position: 'absolute', left: dest.x, top: dest.y, width: dest.w, height: dest.h, borderRadius: r, ...CARD_STYLE, background: C.paper }} />
      <VideoCrop take={take} startFrom={startFrom} src={srcRect} dest={dest} radius={r} />
    </>
  );
};
