import { AbsoluteFill } from 'remotion';
import { Paper } from '../Paper';
import { FONT } from '../tokens';

// Placeholder: replaced by the real scene implementation.
export const Establish: React.FC = () => (
  <AbsoluteFill>
    <Paper />
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 80 }}>establish</AbsoluteFill>
  </AbsoluteFill>
);
