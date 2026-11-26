// Caption sentences for the demo shots (demo-section frames). One sentence per step; each lands
// ~1 s before its click so the viewer reads it, then the button lights up.
import { CLICKS } from '../capture-data';
import { DEMO_EDL } from '../demo-edl';

const at = (take: string, label: string) => CLICKS.find((c) => c.take === take && c.label === label)!.demoF;

export type CaptionCue = { from: number; to: number; text: string; shot: 'steps' | 'presets' | 'karaoke' };
export const DEMO_CAPTIONS: CaptionCue[] = [
  { shot: 'steps', from: DEMO_EDL.steps.from + 4, to: at('A', '+1') - 30, text: 'play it as it is.' },
  { shot: 'steps', from: at('A', '+1') - 30, to: at('A', '1.25×') - 30, text: 'change the key.' },
  { shot: 'steps', from: at('A', '1.25×') - 30, to: DEMO_EDL.steps.to - 4, text: 'speed it up.' },
  { shot: 'karaoke', from: DEMO_EDL.karaoke.from + 4, to: DEMO_EDL.karaoke.to - 4, text: 'or sing it yourself.' },
];
