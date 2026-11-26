import { useEffect, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';

// Funnel Display 500–800 (variable), the font of the Sticker Sheet panel theme.
const FACE = new FontFace('Funnel Display', `url(${staticFile('fonts/FunnelDisplay-normal-500_800.woff2')}) format('woff2')`, {
  weight: '500 800',
});
let loaded: Promise<unknown> | null = null;

export const useFonts = () => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    if (!loaded) loaded = FACE.load().then((f) => document.fonts.add(f)).then(() => document.fonts.ready);
    loaded.then(() => continueRender(handle)).catch((e) => { console.error(e); continueRender(handle); });
  }, [handle]);
};
