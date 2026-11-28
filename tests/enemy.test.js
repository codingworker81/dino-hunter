import assert from 'node:assert/strict';
import { createEnemy, updateEnemy } from '../public/js/logic/enemy.js';
import { parseLevel } from '../public/js/logic/level.js';
import { CONFIG } from '../public/js/config.js';

const test = globalThis.__dinoTest;
const T = CONFIG.tile;
const dt = CONFIG.step;

function run(e, level, frames) {
  for (let i = 0; i < frames; i++) updateEnemy(e, level, dt);
}

// 2~9열에 땅이 있는 발판. 0~1열과 10열 이후는 구덩이
const LEDGE = parseLevel([
  'P.............G',
  '...............',
  '..########.....',
  '..########.....',
]);

// 사방이 막힌 방: 1열과 8열이 벽
const ROOM = parseLevel([
  'P.........G',
  '.#......#..',
  '###########',
]);

test('걷는 공룡: 처음에는 왼쪽으로 걷는다', () => {
  const e = createEnemy('walker', { tx: 5, ty: 1 });
  const x0 = e.x;
  run(e, LEDGE, 10);
  assert.ok(e.x < x0);
  assert.equal(e.dir, -1);
});

test('걷는 공룡: 절벽 끝에서 방향을 바꾸고 떨어지지 않는다', () => {
  const e = createEnemy('walker', { tx: 3, ty: 1 });
  let turned = false;
  for (let i = 0; i < 600; i++) {
    updateEnemy(e, LEDGE, dt);
    if (e.dir === 1) turned = true;
    assert.ok(e.x >= 2 * T - 0.001 && e.x + e.w <= 10 * T + 0.001, `발판 밖 x=${e.x}`);
  }
  assert.ok(turned, '방향을 바꿔야 한다');
  assert.equal(e.y + e.h, 2 * T, '발판 위에 있어야 한다');
});

test('걷는 공룡: 벽에 부딪히면 방향을 바꾼다', () => {
  const e = createEnemy('walker', { tx: 3, ty: 1 });
  let left = Infinity;
  let right = -Infinity;
  let turns = 0;
  let dir = e.dir;
  for (let i = 0; i < 900; i++) {
    updateEnemy(e, ROOM, dt);
    left = Math.min(left, e.x);
    right = Math.max(right, e.x + e.w);
    if (e.dir !== dir) {
      turns++;
      dir = e.dir;
    }
  }
  assert.ok(turns >= 2, `방향 전환 ${turns}번`);
  assert.equal(left, 2 * T, '왼쪽 벽에 닿는다');
  assert.equal(right, 8 * T, '오른쪽 벽에 닿는다');
});

test('익룡: 처음 위치를 기준으로 좌우 범위 안에서 왕복한다', () => {
  const s = CONFIG.enemies.pterodactyl;
  const e = createEnemy('pterodactyl', { tx: 10, ty: 0 });
  let minX = Infinity;
  let maxX = -Infinity;
  for (let i = 0; i < 60 * 10; i++) {
    updateEnemy(e, LEDGE, dt);
    minX = Math.min(minX, e.x);
    maxX = Math.max(maxX, e.x);
  }
  assert.ok(Math.abs(minX - (e.originX - s.range)) < 1);
  assert.ok(Math.abs(maxX - (e.originX + s.range)) < 1);
});

test('익룡: 위아래로 사인파를 그리며 진폭을 넘지 않는다', () => {
  const s = CONFIG.enemies.pterodactyl;
  const e = createEnemy('pterodactyl', { tx: 10, ty: 0 });
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < 60 * 4; i++) {
    updateEnemy(e, LEDGE, dt);
    minY = Math.min(minY, e.y);
    maxY = Math.max(maxY, e.y);
  }
  assert.ok(maxY - minY > s.amp * 1.5, `높이 변화 ${maxY - minY}`);
  assert.ok(maxY <= e.baseY + s.amp + 0.001 && minY >= e.baseY - s.amp - 0.001);
});

test('처치된 적은 움직이지 않는다', () => {
  const e = createEnemy('walker', { tx: 5, ty: 1 });
  e.alive = false;
  const x0 = e.x;
  run(e, LEDGE, 30);
  assert.equal(e.x, x0);
});
