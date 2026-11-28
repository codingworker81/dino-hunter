// 필드 적: 걷는 공룡(왕복), 익룡(사인파 비행). DOM과 Canvas를 쓰지 않는다.
import { CONFIG } from '../config.js?v=0.1.10';
import { moveAndCollide } from './collision.js?v=0.1.10';
import { isSolid } from './level.js?v=0.1.10';

const T = CONFIG.tile;
const E = CONFIG.enemies;

export const ENEMY_TYPES = ['walker', 'pterodactyl'];

// cell: { tx, ty }. 칸 아래쪽 가운데에 발이 닿게 놓는다. 처음에는 왼쪽(플레이어 쪽)으로 움직인다.
export function createEnemy(type, cell) {
  const s = E[type];
  const x = cell.tx * T + (T - s.w) / 2;
  const y = (cell.ty + 1) * T - s.h;
  return {
    type,
    x,
    y,
    w: s.w,
    h: s.h,
    vx: -s.speed,
    vy: 0,
    dir: -1,
    alive: true,
    originX: x,
    baseY: y,
    t: 0,
  };
}

// 걷는 공룡: 벽에 부딪히거나 앞쪽 발밑이 비어 있으면(절벽) 방향을 바꾼다
function updateWalker(e, level, dt) {
  e.vx = e.dir * E.walker.speed;
  e.vy = Math.min(e.vy + E.gravity * dt, E.maxFall);
  const hit = moveAndCollide(e, level, dt);
  if (hit.hitWall) {
    e.dir = -e.dir;
    return;
  }
  if (hit.onGround) {
    const aheadX = e.dir > 0 ? e.x + e.w + 1 : e.x - 1;
    const tx = Math.floor(aheadX / T);
    const ty = Math.floor((e.y + e.h + 1) / T);
    if (!isSolid(level, tx, ty)) e.dir = -e.dir;
  }
}

// 익룡: 처음 위치 기준으로 좌우 range만큼 왕복하고, 위아래로 사인파를 그린다
function updatePterodactyl(e, level, dt) {
  const s = E.pterodactyl;
  e.t += dt;
  e.x += e.dir * s.speed * dt;
  if (e.x < e.originX - s.range) {
    e.x = e.originX - s.range;
    e.dir = 1;
  } else if (e.x > e.originX + s.range) {
    e.x = e.originX + s.range;
    e.dir = -1;
  }
  e.vx = e.dir * s.speed;
  e.y = e.baseY + Math.sin(e.t * s.freq * Math.PI * 2) * s.amp;
}

export function updateEnemy(e, level, dt) {
  if (!e.alive) return;
  if (e.type === 'walker') updateWalker(e, level, dt);
  else if (e.type === 'pterodactyl') updatePterodactyl(e, level, dt);
}
