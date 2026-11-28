// 픽셀 스프라이트를 오프스크린 캔버스로 한 번 구워 두고 그린다. 상태를 바꾸지 않는다.
import { PALETTE } from './sprite-data.js?v=0.1.10';

const cache = new Map(); // frame → { right, left }

function bake(frame, flip) {
  const c = document.createElement('canvas');
  c.width = frame.w;
  c.height = frame.h;
  const g = c.getContext('2d');
  frame.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      g.fillStyle = PALETTE[ch];
      g.fillRect(flip ? frame.w - 1 - x : x, y, 1, 1);
    }
  });
  return c;
}

function images(frame) {
  let v = cache.get(frame);
  if (!v) {
    v = { right: bake(frame, false), left: bake(frame, true) };
    cache.set(frame, v);
  }
  return v;
}

// cx: 몸 가운데 x(월드), bottom: 발바닥 y(월드), facing: 1 오른쪽 / -1 왼쪽
export function drawSprite(ctx, frame, cx, bottom, facing = 1) {
  const img = images(frame);
  const left = facing >= 0 ? cx - frame.ax : cx - (frame.w - 1 - frame.ax);
  ctx.drawImage(facing >= 0 ? img.right : img.left, Math.round(left), Math.round(bottom - frame.h));
}
