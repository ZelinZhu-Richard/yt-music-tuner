import { AbsoluteFill } from 'remotion';
import { Desk } from '../demo/Desk';
import { ButtonFocusTrack } from '../demo/ButtonFocus';
import { Recipe } from '../demo/Recipe';
import { CaptionTrack } from '../demo/DemoCaption';
import { KaraokeMeter } from '../demo/KaraokeMeter';
import { SeamTrack } from '../demo/Seams';

export const Karaoke: React.FC = () => (
  <AbsoluteFill>
    <Desk shot="karaoke" />
    <Recipe shot="karaoke" />
    <KaraokeMeter shot="karaoke" />
    <CaptionTrack shot="karaoke" />
    <ButtonFocusTrack shot="karaoke" />
    <SeamTrack shot="karaoke" />
  </AbsoluteFill>
);
