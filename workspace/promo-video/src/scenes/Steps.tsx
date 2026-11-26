import { AbsoluteFill } from 'remotion';
import { Desk } from '../demo/Desk';
import { ButtonFocusTrack } from '../demo/ButtonFocus';
import { Recipe } from '../demo/Recipe';
import { CaptionTrack } from '../demo/DemoCaption';
import { SoundOn } from '../demo/SoundOn';
import { SeamTrack } from '../demo/Seams';

export const Steps: React.FC = () => (
  <AbsoluteFill>
    <Desk shot="steps" />
    <Recipe shot="steps" />
    <CaptionTrack shot="steps" />
    <SoundOn shot="steps" />
    <ButtonFocusTrack shot="steps" />
    <SeamTrack shot="steps" />
  </AbsoluteFill>
);
