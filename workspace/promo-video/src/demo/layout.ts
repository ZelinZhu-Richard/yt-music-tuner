// Sticker-desk layout: the real capture (1920x1200 px, YouTube page + docked panel) is shown as two
// stickers cut from the same frames: the player card (left) and the panel sticker (right). YouTube's
// nav, title, channel and like buttons are never in frame.
import { CAPTURE, CLICKS, type Click, type PanelState } from '../capture-data';
import { DEMO_CLIPS, DEMO_EDL, type DemoClip } from '../demo-edl';

export type Rect = { x: number; y: number; w: number; h: number };

// Source rectangles in capture pixels
export const SRC = {
  player: { x: 24, y: 102, w: 1320, h: 742 } as Rect,
  panel: { x: CAPTURE.panel.x, y: CAPTURE.panel.y, w: CAPTURE.panel.w, h: CAPTURE.panel.h } as Rect,
  playerRadius: 18,
  panelRadius: 39, // Sticker Sheet panel-r 26px x 1.5
};

// Destination rectangles on the 1920x1080 desk
const PANEL_H = 984;
const PANEL_S = PANEL_H / SRC.panel.h; // ~0.911
export const DEST = {
  panel: { x: 1920 - 48 - SRC.panel.w * PANEL_S, y: 48, w: SRC.panel.w * PANEL_S, h: PANEL_H } as Rect,
  panelScale: PANEL_S,
  player: { x: 52, y: 168, w: 1290, h: 1290 * (SRC.player.h / SRC.player.w) } as Rect,
};
export const PLAYER_S = DEST.player.w / SRC.player.w;

/** Capture-pixel rect inside the panel → desk rect. */
export const panelToDesk = (r: Rect): Rect => ({
  x: DEST.panel.x + (r.x - SRC.panel.x) * PANEL_S,
  y: DEST.panel.y + (r.y - SRC.panel.y) * PANEL_S,
  w: r.w * PANEL_S,
  h: r.h * PANEL_S,
});

export type ShotKey = keyof typeof DEMO_EDL;
export const clipsOf = (shot: ShotKey) => DEMO_CLIPS.filter((c) => c.shot === shot);
export const clicksOf = (shot: ShotKey) => {
  const { from, to } = DEMO_EDL[shot];
  return CLICKS.filter((c) => c.demoF >= from && c.demoF < to);
};

/** Demo-section frame for a shot-local frame. */
export const demoFrame = (shot: ShotKey, local: number) => DEMO_EDL[shot].from + local;
export const clipAt = (demoF: number): DemoClip => DEMO_CLIPS.find((c) => demoF >= c.from && demoF < c.to) ?? DEMO_CLIPS[DEMO_CLIPS.length - 1];

// Panel state as the viewer sees it at a demo frame: the state after the last click that has lit up,
// within the same take (each take starts from the reset state).
export const ORIGINAL: PanelState = { key: 0, cents: 0, speed: 1, vinyl: false, preset: null, vocals: 'on', tab: 'tune', theme: 'sticker', fx: {} };
export const stateAt = (demoF: number): { state: PanelState; since: number; click: Click | null } => {
  const clip = clipAt(demoF);
  const prior = CLICKS.filter((c) => c.take === clip.take && c.demoF <= demoF && c.label !== 'Karaoke tab');
  const last = prior[prior.length - 1];
  return last ? { state: last.state, since: last.demoF, click: last } : { state: ORIGINAL, since: clip.from, click: null };
};

export const PRESET_NAMES: Record<string, string> = {
  nightcore: 'nightcore', slowed: 'slowed + reverb', lofi: 'lo-fi', bass: 'bass boosted', spedup: 'sped up', daycore: 'daycore',
};

/** The pitch the listener hears (the panel's own "heard" readout): semitones + vinyl speed shift. */
export const heardSemis = (s: PanelState) => s.key + s.cents / 100 + (s.vinyl ? 12 * Math.log2(s.speed) : 0);
const signed = (v: number, d = 0) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(d);
export const fmt = {
  key: (s: PanelState) => (s.vinyl ? `${signed(heardSemis(s), 1)} st` : `${signed(s.key)} st`),
  keyNote: (s: PanelState) => (s.vinyl ? 'vinyl' : ''),
  speed: (s: PanelState) => `${Number(s.speed.toFixed(2))}×`,
  preset: (s: PanelState) => (s.preset && PRESET_NAMES[s.preset]) || '—',
  vocals: (s: PanelState) => s.vocals,
};

// Audio features of the takes (capture/audio_features.py): per take-frame, normalised ~0..1.
import FEATURES from '../audio-features.json';
type Feat = 'level' | 'low' | 'vocal' | 'music';
/** Take-local frame for a demo frame. */
export const takeFrameAt = (demoF: number) => {
  const c = clipAt(demoF);
  return { take: c.take, f: c.srcFrom + (demoF - c.from) };
};
/** Audio feature at a demo frame (what the viewer hears on that frame). */
export const featureAt = (demoF: number, key: Feat): number => {
  const { take, f } = takeFrameAt(demoF);
  const arr = (FEATURES as Record<string, Record<Feat, number[]>>)[take][key];
  return arr[Math.max(0, Math.min(arr.length - 1, Math.round(f)))] ?? 0;
};
