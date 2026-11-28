// 스프라이트 데이터를 확대한 PNG 시트로 그려 확인한다.
// 실행: node tools/preview-sprites.js [배율]  → tools/out/sprites.png
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { encodePng } from './png.js';
import { PALETTE, allFrames } from '../public/js/render/sprite-data.js';

const scale = Number(process.argv[2]) || 6;
const out = join(dirname(fileURLToPath(import.meta.url)), 'out');
const frames = allFrames();
const PAD = 4;
const cols = 6;
const cellW = Math.max(...frames.map(([, f]) => f.w)) + PAD * 2;
const cellH = Math.max(...frames.map(([, f]) => f.h)) + PAD * 2;
const rowsN = Math.ceil(frames.length / cols);
const W = cols * cellW * scale;
const H = rowsN * cellH * scale;
const buf = Buffer.alloc(W * H * 4);

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function px(x, y, [r, g, b]) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const k = (y * W + x) * 4;
  buf[k] = r;
  buf[k + 1] = g;
  buf[k + 2] = b;
  buf[k + 3] = 255;
}
function rect(x, y, w, h, c) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c);
}

rect(0, 0, W, H, [126, 200, 227]); // 하늘색 배경
frames.forEach(([, f], n) => {
  const cx = (n % cols) * cellW + PAD;
  const cy = Math.floor(n / cols) * cellH + PAD + (cellH - PAD * 2 - f.h);
  // 기준선(발 위치)과 기준 열
  rect((cx - 2) * scale, (cy + f.h) * scale, (f.w + 4) * scale, 1, [255, 0, 0]);
  rect((cx + f.ax) * scale, (cy + f.h) * scale, scale, scale, [255, 0, 0]);
  f.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      rect((cx + x) * scale, (cy + y) * scale, scale, scale, hex(PALETTE[ch]));
    }
  });
});

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'sprites.png'), encodePng(W, H, buf));
console.log(frames.map(([name]) => name).join(', '));
console.log('wrote tools/out/sprites.png');
