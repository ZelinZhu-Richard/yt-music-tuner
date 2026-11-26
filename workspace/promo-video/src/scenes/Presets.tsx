import { AbsoluteFill } from 'remotion';
import { Desk } from '../demo/Desk';
import { ButtonFocusTrack } from '../demo/ButtonFocus';
import { Recipe } from '../demo/Recipe';
import { NowPlaying } from '../demo/NowPlaying';
import { PresetFX, BassRings, usePlayerPump } from '../demo/PresetFX';
import { SeamTrack } from '../demo/Seams';

export const Presets: React.FC = () => {
  const pump = usePlayerPump();
  return (
    <AbsoluteFill>
      <Desk shot="presets" playerFx={(a) => <PresetFX {...a} />} behindPlayer={<BassRings />} playerTransform={pump} />
      <Recipe shot="presets" />
      <NowPlaying shot="presets" />
      <ButtonFocusTrack shot="presets" />
      <SeamTrack shot="presets" />
    </AbsoluteFill>
  );
};
