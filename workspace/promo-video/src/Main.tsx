import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { BGM_SEGMENTS, SHOTS } from './timing';
import { useFonts } from './Fonts';
import { C } from './tokens';
import { Hook } from './scenes/Hook';
import { Brand } from './scenes/Brand';
import { Establish } from './scenes/Establish';
import { Steps } from './scenes/Steps';
import { Presets } from './scenes/Presets';
import { Karaoke } from './scenes/Karaoke';
import { Montage } from './scenes/Montage';
import { Styles } from './scenes/Styles';
import { Outro } from './scenes/Outro';

export const SCENES: Record<keyof typeof SHOTS, React.FC> = {
  s0_hook: Hook, s1_brand: Brand, s2_establish: Establish, s3_steps: Steps, s4_presets: Presets,
  s5_karaoke: Karaoke, s6_montage: Montage, s7_styles: Styles, s8_outro: Outro,
};

export const Main: React.FC<{ bgm: boolean }> = ({ bgm }) => {
  useFonts();
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      {(Object.keys(SHOTS) as (keyof typeof SHOTS)[]).map((id) => {
        const S = SCENES[id];
        return (
          <Sequence key={id} name={id} from={SHOTS[id].from} durationInFrames={SHOTS[id].duration}>
            <S />
          </Sequence>
        );
      })}
      {bgm && BGM_SEGMENTS.map((s) => (
        <Sequence key={s.id} name={'bgm-' + s.id} from={s.from} durationInFrames={s.duration}>
          <Audio src={staticFile(s.src)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
