// 충돌 판정. DOM과 Canvas를 쓰지 않는다.
import { CONFIG } from '../config.js?v=0.1.10';
import { isSolid } from './level.js?v=0.1.10';

const T = CONFIG.tile;
const EPS = 1e-6;
// 한 번에 움직이는 거리를 타일 크기보다 작게 제한해 벽을 뚫지 못하게 한다(터널링 방지)
const MAX_MOVE = T - 1;

export function aabbOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

const clampMove = (d) => Math.max(-MAX_MOVE, Math.min(MAX_MOVE, d));

function anySolidInColumn(level, tx, y0, y1) {
  const a = Math.floor(y0 / T);
  const b = Math.floor((y1 - EPS) / T);
  for (let ty = a; ty <= b; ty++) if (isSolid(level, tx, ty)) return true;
  return false;
}

function anySolidInRow(level, ty, x0, x1) {
  const a = Math.floor(x0 / T);
  const b = Math.floor((x1 - EPS) / T);
  for (let tx = a; tx <= b; tx++) if (isSolid(level, tx, ty)) return true;
  return false;
}

// body: { x, y, w, h, vx, vy }. x축을 먼저, 그다음 y축을 따로 이동하고 충돌을 푼다.
// 반환: { onGround, hitCeiling, hitWall }
export function moveAndCollide(body, level, dt) {
  const result = { onGround: false, hitCeiling: false, hitWall: false };

  // x축
  const dx = clampMove(body.vx * dt);
  body.x += dx;
  if (dx > 0) {
    const tx = Math.floor((body.x + body.w - EPS) / T);
    if (anySolidInColumn(level, tx, body.y, body.y + body.h)) {
      body.x = tx * T - body.w;
      body.vx = 0;
      result.hitWall = true;
    }
  } else if (dx < 0) {
    const tx = Math.floor(body.x / T);
    if (anySolidInColumn(level, tx, body.y, body.y + body.h)) {
      body.x = (tx + 1) * T;
      body.vx = 0;
      result.hitWall = true;
    }
  }

  // y축
  const dy = clampMove(body.vy * dt);
  body.y += dy;
  if (dy > 0) {
    const ty = Math.floor((body.y + body.h - EPS) / T);
    if (anySolidInRow(level, ty, body.x, body.x + body.w)) {
      body.y = ty * T - body.h;
      body.vy = 0;
      result.onGround = true;
    }
  } else if (dy < 0) {
    const ty = Math.floor(body.y / T);
    if (anySolidInRow(level, ty, body.x, body.x + body.w)) {
      body.y = (ty + 1) * T;
      body.vy = 0;
      result.hitCeiling = true;
    }
  }

  // 바닥 위에 서 있는 경우: 이번 프레임에 y 이동이 없어도(속도 0) 발 아래가 땅이면 onGround
  if (!result.onGround && body.vy >= 0) {
    const ty = Math.floor((body.y + body.h + 0.01) / T);
    if (anySolidInRow(level, ty, body.x, body.x + body.w)) result.onGround = true;
  }

  return result;
}
