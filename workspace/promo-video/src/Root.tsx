import { Composition } from 'remotion';
import { Main } from './Main';
import { FPS, SHOTS, TOTAL } from './timing';
import { Hook } from './scenes/Hook';
import { Brand } from './scenes/Brand';
import { Establish } from './scenes/Establish';
import { Steps } from './scenes/Steps';
import { Presets } from './scenes/Presets';
import { Karaoke } from './scenes/Karaoke';
import { Montage } from './scenes/Montage';
import { Styles } from './scenes/Styles';
import { Outro } from './scenes/Outro';
import { useFonts } from './Fonts';

const withFonts = (C: React.FC) => {
  const W: React.FC = () => { useFonts(); return <C />; };
  return W;
};

// One preview composition per shot (for still QA), plus the film.
const PREVIEWS: [string, React.FC, number][] = [
  ['Shot0-Hook', Hook, SHOTS.s0_hook.duration],
  ['Shot1-Brand', Brand, SHOTS.s1_brand.duration],
  ['Shot2-Establish', Establish, SHOTS.s2_establish.duration],
  ['Shot3-Steps', Steps, SHOTS.s3_steps.duration],
  ['Shot4-Presets', Presets, SHOTS.s4_presets.duration],
  ['Shot5-Karaoke', Karaoke, SHOTS.s5_karaoke.duration],
  ['Shot6-Montage', Montage, SHOTS.s6_montage.duration],
  ['Shot7-Styles', Styles, SHOTS.s7_styles.duration],
  ['Shot8-Outro', Outro, SHOTS.s8_outro.duration],
];

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="MusicTunerPromo" component={Main} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} defaultProps={{ bgm: true }} />
    {PREVIEWS.map(([id, C, d]) => (
      <Composition key={id} id={id} component={withFonts(C)} durationInFrames={d} fps={FPS} width={1920} height={1080} />
    ))}
  </>
);
