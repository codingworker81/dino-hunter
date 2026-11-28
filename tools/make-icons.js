// 공룡 실루엣 PWA 아이콘(PNG)을 외부 라이브러리 없이 생성한다.
// 실행: node tools/make-icons.js  → public/icons/ 에 3개 파일 생성
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');

const BG = [0x3b, 0x2a, 0x1a];
const FG = [0x8b, 0xc3, 0x4a];

const inEllipse = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const inRect = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
function inTri(x, y, a, b, c) {
  const s = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
  const p = [x, y];
  const d1 = s(p, a, b);
  const d2 = s(p, b, c);
  const d3 = s(p, c, a);
  const neg = d1 < 0 || d2 < 0 || d3 < 0;
  const pos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(neg && pos);
}

// 단위 좌표(0~1)에서 오른쪽을 보는 공룡. 'fg' 몸, 'eye' 눈, null 바깥
function dino(x, y) {
  if (inEllipse(x, y, 0.76, 0.35, 0.02, 0.02)) return 'eye';
  const body =
    inEllipse(x, y, 0.45, 0.58, 0.22, 0.16) ||
    inEllipse(x, y, 0.62, 0.45, 0.08, 0.13) ||
    inEllipse(x, y, 0.72, 0.38, 0.13, 0.09) ||
    inTri(x, y, [0.27, 0.5], [0.05, 0.68], [0.28, 0.66]) ||
    inRect(x, y, 0.35, 0.65, 0.42, 0.82) ||
    inRect(x, y, 0.5, 0.65, 0.57, 0.82);
  return body ? 'fg' : null;
}

function render(size, scale) {
  const px = Buffer.alloc(size * size * 4);
  const N = 3;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      let r = 0, g = 0, b = 0;
      for (let sj = 0; sj < N; sj++) {
        for (let si = 0; si < N; si++) {
          const u = ((i + (si + 0.5) / N) / size - 0.5) / scale + 0.5;
          const v = ((j + (sj + 0.5) / N) / size - 0.5) / scale + 0.5;
          const hit = dino(u, v);
          const c = hit === 'fg' ? FG : BG;
          r += c[0]; g += c[1]; b += c[2];
        }
      }
      const k = (j * size + i) * 4;
      px[k] = Math.round(r / (N * N));
      px[k + 1] = Math.round(g / (N * N));
      px[k + 2] = Math.round(b / (N * N));
      px[k + 3] = 255;
    }
  }
  return px;
}

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(OUT, { recursive: true });
const targets = [
  ['icon-192.png', 192, 0.85],
  ['icon-512.png', 512, 0.85],
  ['icon-maskable-512.png', 512, 0.6], // 안전 영역(중앙 80%) 안에 들어가게 작게
];
for (const [name, size, scale] of targets) {
  writeFileSync(join(OUT, name), png(size, render(size, scale)));
  console.log('wrote', name);
}
