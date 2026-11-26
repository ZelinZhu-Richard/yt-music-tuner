import { AbsoluteFill } from 'remotion';
import { C, DOT_GRID } from './tokens';

// The dot-grid sticker paper (#f7f7f5, 14 px grid), optionally tinted with a vibe colour.
export const Paper: React.FC<{ tint?: string; tintOpacity?: number; style?: React.CSSProperties }> = ({ tint, tintOpacity = 0, style }) => (
  <AbsoluteFill style={{ background: C.paper, ...style }}>
    {tint && tintOpacity > 0 ? <AbsoluteFill style={{ background: tint, opacity: tintOpacity }} /> : null}
    <AbsoluteFill style={{ backgroundImage: DOT_GRID, backgroundSize: '14px 14px' }} />
  </AbsoluteFill>
);
