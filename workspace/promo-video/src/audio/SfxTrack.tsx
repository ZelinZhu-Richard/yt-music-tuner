import { Audio, Sequence, staticFile } from 'remotion';
import { SFX } from './sfx';

export const SfxTrack: React.FC = () => (
  <>
    {SFX.map((c) => (
      <Sequence key={c.id} name={`sfx-${c.id}`} from={c.from} durationInFrames={c.durationInFrames ?? 150}>
        <Audio src={staticFile(c.src)} volume={c.volume} startFrom={c.startFrom} playbackRate={c.playbackRate} />
      </Sequence>
    ))}
  </>
);
