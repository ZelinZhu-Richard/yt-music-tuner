// Renders the extension icons (a gradient vinyl record) to PNG with no dependencies.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, rgba) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const lerp = (a, b, t) => a + (b - a) * t;
const pink = [255, 62, 165], cyan = [45, 226, 230], ink = [15, 16, 21];

function render(size) {
  const ss = 4; // supersampling
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
        const u = (x + (sx + 0.5) / ss) / size * 2 - 1;
        const v = (y + (sy + 0.5) / ss) / size * 2 - 1;
        const d = Math.hypot(u, v);
        if (d > 0.96) continue;
        const t = (u + v + 2) / 4;
        let c = [lerp(pink[0], cyan[0], t), lerp(pink[1], cyan[1], t), lerp(pink[2], cyan[2], t)];
        // grooves (skip on tiny icons)
        if (size >= 48 && d > 0.42 && d < 0.88 && Math.abs(((d * (size >= 128 ? 22 : 11)) % 1) - 0.5) < 0.12) c = c.map((ch, i) => lerp(ch, ink[i], 0.35));
        if (d < 0.36 && d > 0.3) c = c.map((ch, i) => lerp(ch, ink[i], 0.55));
        if (d < 0.11) c = ink;
        r += c[0]; g += c[1]; b += c[2]; a += 255;
      }
      const n = ss * ss, i = (y * size + x) * 4;
      const cov = a / 255;
      out[i] = cov ? r / cov : 0; out[i + 1] = cov ? g / cov : 0; out[i + 2] = cov ? b / cov : 0; out[i + 3] = a / n;
    }
  }
  return png(size, out);
}

for (const s of [16, 48, 128]) {
  const file = new URL(`../extension/icons/icon${s}.png`, import.meta.url);
  writeFileSync(file, render(s));
  console.log('wrote', file.pathname);
}
