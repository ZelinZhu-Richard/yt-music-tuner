// Display fonts of the cycled panel themes (copied from workspace/extension/fonts, SIL OFL), registered
// under "MT …" names so the pill lens can set each theme name in its own theme's font.
import { useEffect, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import anybody from './fonts/Anybody-normal-500_900-50150.woff2';
import bricolage from './fonts/BricolageGrotesque-normal-500_800-100.woff2';
import fraunces from './fonts/Fraunces-normal-600_900.woff2';
import gabarito from './fonts/Gabarito-normal-500_900.woff2';
import pixelify from './fonts/PixelifySans-normal-500_700.woff2';
import sora from './fonts/Sora-normal-300_700.woff2';

const FACES: [string, string, FontFaceDescriptors][] = [
  ['MT Bricolage', bricolage, { weight: '500 800' }],
  ['MT Gabarito', gabarito, { weight: '500 900' }],
  ['MT Anybody', anybody, { weight: '500 900', stretch: '50% 150%' }],
  ['MT Pixelify', pixelify, { weight: '500 700' }],
  ['MT Fraunces', fraunces, { weight: '600 900' }],
  ['MT Sora', sora, { weight: '300 700' }],
];

let loaded: Promise<unknown> | null = null;

export const useThemeFonts = () => {
  const [handle] = useState(() => delayRender('styles theme fonts'));
  useEffect(() => {
    if (!loaded) {
      loaded = Promise.all(
        FACES.map(([fam, url, desc]) => new FontFace(fam, `url(${url}) format('woff2')`, desc).load().then((f) => document.fonts.add(f))),
      ).then(() => document.fonts.ready);
    }
    loaded.then(() => continueRender(handle)).catch((e) => { console.error(e); continueRender(handle); });
  }, [handle]);
};
