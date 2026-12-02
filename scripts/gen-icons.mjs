import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'ascii');
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, tail]);
}

function encodePng(size, rgba) {
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const mix = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

function sdRoundRect(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
  );
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function insideTriangle(px, py, a, b, c) {
  const d1 = (px - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (py - b[1]);
  const d2 = (px - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (py - c[1]);
  const d3 = (px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1]);
  const negative = d1 < 0 || d2 < 0 || d3 < 0;
  const positive = d1 > 0 || d2 > 0 || d3 > 0;
  return !(negative && positive);
}

const BG_TOP = [20, 33, 43];
const BG_BOTTOM = [7, 10, 14];
const TERRACOTTA = [255, 106, 61];
const TEAL = [47, 205, 187];
const CREAM = [244, 236, 226];
const SCREEN = [9, 14, 19];

function sample(x, y, options) {
  if (!options.bleed) {
    if (sdRoundRect(x, y, 0.5, 0.5, 0.5, 0.5, 0.225) > 0) return [0, 0, 0, 0];
  }

  let color = mix(BG_TOP, BG_BOTTOM, clamp((x + y) / 2, 0, 1));

  const glow = Math.pow(clamp(1 - Math.hypot(x - 0.5, y - 0.52) / 0.62, 0, 1), 2);
  color = mix(color, TEAL, glow * 0.22);

  const cx = 0.5 + (x - 0.5) / options.scale;
  const cy = 0.5 + (y - 0.5) / options.scale;

  if (
    sdSegment(cx, cy, 0.415, 0.315, 0.34, 0.225) < 0.014 ||
    sdSegment(cx, cy, 0.585, 0.315, 0.66, 0.225) < 0.014
  ) {
    color = CREAM;
  }

  if (sdRoundRect(cx, cy, 0.5, 0.49, 0.258, 0.188, 0.062) < 0) color = TERRACOTTA;
  if (sdRoundRect(cx, cy, 0.5, 0.485, 0.208, 0.138, 0.036) < 0) color = SCREEN;
  if (insideTriangle(cx, cy, [0.465, 0.425], [0.465, 0.548], [0.583, 0.4865])) color = TEAL;
  if (sdRoundRect(cx, cy, 0.5, 0.7, 0.082, 0.028, 0.028) < 0) color = TERRACOTTA;

  return [color[0], color[1], color[2], 255];
}

function render(size, options) {
  const buffer = Buffer.alloc(size * size * 4);
  const steps = 4;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < steps; sy += 1) {
        for (let sx = 0; sx < steps; sx += 1) {
          const samplePoint = sample(
            (x + (sx + 0.5) / steps) / size,
            (y + (sy + 0.5) / steps) / size,
            options,
          );
          const alpha = samplePoint[3] / 255;
          r += samplePoint[0] * alpha;
          g += samplePoint[1] * alpha;
          b += samplePoint[2] * alpha;
          a += alpha;
        }
      }
      const index = (y * size + x) * 4;
      const samples = steps * steps;
      if (a > 0) {
        buffer[index] = Math.round(r / a);
        buffer[index + 1] = Math.round(g / a);
        buffer[index + 2] = Math.round(b / a);
      }
      buffer[index + 3] = Math.round((a / samples) * 255);
    }
  }
  return encodePng(size, buffer);
}

mkdirSync('public/icons', { recursive: true });

const targets = [
  ['public/icons/icon-192.png', 192, { bleed: false, scale: 0.86 }],
  ['public/icons/icon-512.png', 512, { bleed: false, scale: 0.86 }],
  ['public/icons/maskable-512.png', 512, { bleed: true, scale: 0.74 }],
  ['public/apple-touch-icon.png', 180, { bleed: true, scale: 0.82 }],
];

for (const [path, size, options] of targets) {
  writeFileSync(path, render(size, options));
  console.log(`wrote ${path}`);
}
