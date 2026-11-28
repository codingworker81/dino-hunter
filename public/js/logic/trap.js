// 함정: 가시, 무너지는 바닥, 굴러오는 바위, 용암. DOM과 Canvas를 쓰지 않는다.
import { CONFIG } from '../config.js?v=1.0.0';
import { tileAt, cellKey, isFallen, spawnPoint } from './level.js?v=1.0.0';
import { moveAndCollide, aabbOverlap } from './collision.js?v=1.0.0';

const T = CONFIG.tile;
const TR = CONFIG.traps;
const EPS = 1e-6;

// body가 걸친 칸들을 돌며 fn(tx, ty, tile)을 부른다
function forCells(level, body, fn) {
  const x0 = Math.floor(body.x / T);
  const x1 = Math.floor((body.x + body.w - EPS) / T);
  const y0 = Math.floor(body.y / T);
  const y1 = Math.floor((body.y + body.h - EPS) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) fn(tx, ty, tileAt(level, tx, ty));
}

// ---- 가시 ----
export function spikeRect(tx, ty) {
  return { x: tx * T + TR.spikeInset, y: (ty + 1) * T - TR.spikeH, w: T - TR.spikeInset * 2, h: TR.spikeH };
}

// 닿은 가시의 가운데 x를 돌려준다(없으면 null)
export function touchingSpike(level, body) {
  let hit = null;
  forCells(level, body, (tx, ty, t) => {
    if (hit === null && t === '^' && aabbOverlap(body, spikeRect(tx, ty))) hit = tx * T + T / 2;
  });
  return hit;
}

// ---- 용암 ----
export function touchingLava(level, body) {
  let hit = false;
  forCells(level, body, (tx, ty, t) => {
    if (t !== '~') return;
    const top = tileAt(level, tx, ty - 1) === '~' ? ty * T : ty * T + TR.lavaInset;
    if (aabbOverlap(body, { x: tx * T, y: top, w: T, h: (ty + 1) * T - top })) hit = true;
  });
  return hit;
}

// ---- 무너지는 바닥 ----
// 서 있는 발밑의 '=' 칸을 밟은 것으로 표시한다
export function stepOnCrumble(level, body) {
  const ty = Math.floor((body.y + body.h + 0.01) / T);
  const x0 = Math.floor(body.x / T);
  const x1 = Math.floor((body.x + body.w - EPS) / T);
  for (let tx = x0; tx <= x1; tx++) {
    if (tileAt(level, tx, ty) !== '=') continue;
    const k = cellKey(tx, ty);
    if (!level.crumble.has(k)) level.crumble.set(k, { tx, ty, timer: TR.crumbleDelay, fallen: false });
  }
}

// 타이머를 진행한다. 복구할 칸이 blockers(몸들)와 겹치면 비켜날 때까지 기다린다.
export function updateCrumble(level, dt, blockers = []) {
  for (const [k, s] of level.crumble) {
    s.timer -= dt;
    if (s.timer > 0) continue;
    if (!s.fallen) {
      s.fallen = true;
      s.timer = TR.crumbleRestore;
      continue;
    }
    const cell = { x: s.tx * T, y: s.ty * T, w: T, h: T };
    if (blockers.some((b) => aabbOverlap(b, cell))) continue;
    level.crumble.delete(k);
  }
}

export function resetCrumble(level) {
  level.crumble.clear();
}

// ---- 굴러오는 바위 ----
export function createRockSpawner(cell) {
  return { cell, timer: 0, rocks: [] };
}

function spawnRock(spawner, dir) {
  const s = TR.rock.size;
  const p = spawnPoint(spawner.cell, s, s);
  spawner.rocks.push({ x: p.x, y: p.y, w: s, h: s, vx: dir * TR.rock.speed, vy: 0, dir, roll: 0, alive: true });
}

// target: 플레이어. 범위 안에 들어오면 interval마다 플레이어 쪽으로 바위를 굴린다.
export function updateRocks(spawner, level, dt, target) {
  const R = TR.rock;
  const sx = spawner.cell.tx * T + T / 2;
  const tx = target.x + target.w / 2;
  const near = Math.abs(tx - sx) <= R.range;
  spawner.timer = Math.max(0, spawner.timer - dt);
  if (near && spawner.timer === 0 && spawner.rocks.length < R.maxAlive) {
    spawnRock(spawner, tx < sx ? -1 : 1);
    spawner.timer = R.interval;
  }
  for (const r of spawner.rocks) {
    r.vx = r.dir * R.speed;
    r.vy = Math.min(r.vy + CONFIG.enemies.gravity * dt, CONFIG.enemies.maxFall);
    const hit = moveAndCollide(r, level, dt);
    r.roll += (r.vx * dt) / (r.w / 2); // 굴러간 각도(라디안)
    if (hit.hitWall || isFallen(level, r) || touchingLava(level, r)) r.alive = false;
  }
  spawner.rocks = spawner.rocks.filter((r) => r.alive);
}

export function resetRocks(spawner) {
  spawner.rocks = [];
  spawner.timer = 0;
}
