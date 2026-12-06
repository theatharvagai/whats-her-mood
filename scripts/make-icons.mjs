// Generates PNG app icons (pink background, white heart) with no dependencies.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};

function icon(size, file) {
  const SS = 4;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const top = [255, 209, 220], bot = [195, 177, 225]; // pink -> lavender
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let cover = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        // heart in [-1.4,1.4], y up
        const u = ((x + (sx + 0.5) / SS) / size - 0.5) * 2.6;
        const v = -((y + (sy + 0.5) / SS) / size - 0.53) * 2.6;
        const f = (u * u + v * v - 1) ** 3 - u * u * v ** 3;
        if (f <= 0) cover++;
      }
      const a = cover / (SS * SS);
      const t = y / size;
      const o = y * (size * 4 + 1) + 1 + x * 4;
      for (let i = 0; i < 3; i++) {
        const bg = top[i] * (1 - t) + bot[i] * t;
        raw[o + i] = Math.round(bg * (1 - a) + 255 * a);
      }
      raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(file, png);
}

icon(180, 'public/apple-touch-icon.png');
icon(192, 'public/icon-192.png');
icon(512, 'public/icon-512.png');
console.log('icons written');
