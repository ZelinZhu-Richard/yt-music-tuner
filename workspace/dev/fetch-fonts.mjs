// Downloads the Latin woff2 files for the panel themes' fonts from Google Fonts
// (all SIL Open Font License) into extension/fonts/, and writes
// extension/fonts/fonts.json: { "<Family>": [{ file, weight, style, stretch }] }.
// Run: node dev/fetch-fonts.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const FAMILIES = [
  'Funnel Display:wght@500..800',
  'Unbounded:wght@500..800',
  'IBM Plex Mono:wght@400;600',
  'Sora:wght@300..700',
  'Space Mono:wght@400;700',
  'Barlow Condensed:wght@500;700',
  'JetBrains Mono:wght@400..800',
  'Instrument Serif:ital@0;1',
  'Inter Tight:wght@400..600',
  'Manrope:wght@400..800',
  'DM Mono:wght@400;500',
  'Bricolage Grotesque:opsz,wght@12..96,500..800',
  'Gabarito:wght@500..900',
  'Anybody:wdth,wght@50..150,500..900',
  'Silkscreen:wght@400;700',
  'Pixelify Sans:wght@500..700',
  'Fraunces:opsz,wght,SOFT@9..144,600..900,0..100',
  'DM Sans:wght@500..700',
  'Nunito:wght@600..900',
  'Syne:wght@600..800',
  'Martian Mono:wght@400..600',
  'Besley:ital,wght@0,700..900;1,700..900',
  'Outfit:wght@400..700',
];

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const out = new URL('../extension/fonts/', import.meta.url);
mkdirSync(out, { recursive: true });
const index = {};

for (const spec of FAMILIES) {
  const url = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(spec).replace(/%20/g, '+') + '&display=swap';
  const css = await (await fetch(url, { headers: { 'User-Agent': UA } })).text();
  // keep only the "latin" subset blocks
  const blocks = css.split('/* ').filter((b) => b.startsWith('latin */'));
  const family = spec.split(':')[0];
  index[family] = [];
  for (const b of blocks) {
    const m = b.match(/url\((https:[^)]+?)\)\s*format/);
    if (!m) { console.warn('  skipped a block for', family); continue; }
    const src = m[1];
    const weight = (b.match(/font-weight:\s*([^;]+);/) || [, '400'])[1].trim();
    const style = (b.match(/font-style:\s*([^;]+);/) || [, 'normal'])[1].trim();
    const stretch = (b.match(/font-stretch:\s*([^;]+);/) || [, ''])[1].trim();
    const file = `${family.replace(/\s+/g, '')}-${style}-${weight.replace(/\s+/g, '_')}${stretch ? '-' + stretch.replace(/[\s%]+/g, '') : ''}.woff2`;
    const buf = Buffer.from(await (await fetch(src)).arrayBuffer());
    writeFileSync(new URL(file, out), buf);
    index[family].push({ file, weight, style, ...(stretch ? { stretch } : {}) });
  }
  console.log(family, index[family].length, 'file(s)');
}
writeFileSync(new URL('fonts.json', out), JSON.stringify(index, null, 1));
