import assert from 'node:assert/strict';
import { aabbOverlap, moveAndCollide } from '../public/js/logic/collision.js';
import { parseLevel } from '../public/js/logic/level.js';
import { CONFIG } from '../public/js/config.js';

const test = globalThis.__dinoTest;
const T = CONFIG.tile;
const dt = CONFIG.step;
const body = (x, y, vx = 0, vy = 0) => ({ x, y, w: 12, h: 20, vx, vy });

// 바닥(아래 2줄), 오른쪽 벽(10열, 3줄 높이), 천장(0행 6~9열)이 있는 방
const ROOM = [
  '######....G',
  '..........#',
  '.P........#',
  '..........#',
  '...........',
  '###########',
  '###########',
];
const lv = parseLevel(ROOM);
const FLOOR = 5 * T;

test('AABB: 겹침 판정', () => {
  const a = { x: 0, y: 0, w: 10, h: 10 };
  assert.equal(aabbOverlap(a, { x: 5, y: 5, w: 10, h: 10 }), true);
  assert.equal(aabbOverlap(a, { x: 10, y: 0, w: 10, h: 10 }), false); // 닿기만 함
  assert.equal(aabbOverlap(a, { x: 0, y: 11, w: 5, h: 5 }), false);
});

test('바닥: 떨어지면 윗면에 정확히 멈추고 onGround가 된다', () => {
  const b = body(40, FLOOR - 20 - 5, 0, 300);
  let r;
  for (let i = 0; i < 10; i++) r = moveAndCollide(b, lv, dt);
  assert.equal(b.y, FLOOR - b.h);
  assert.equal(b.vy, 0);
  assert.equal(r.onGround, true, '서 있는 동안에도 onGround가 유지된다');
});

test('벽: 오른쪽으로 가다 벽에 딱 붙어 멈춘다', () => {
  const b = body(10 * T - 12 - 4, FLOOR - 20, 100, 0);
  let hit = false;
  for (let i = 0; i < 10; i++) hit = moveAndCollide(b, lv, dt).hitWall || hit;
  assert.equal(b.x, 10 * T - b.w);
  assert.equal(b.vx, 0);
  assert.equal(hit, true);
});

test('벽: 왼쪽 맵 경계도 벽이다', () => {
  const b = body(3, FLOOR - 20, -200, 0);
  for (let i = 0; i < 10; i++) moveAndCollide(b, lv, dt);
  assert.equal(b.x, 0);
});

test('천장: 위로 뛰다 천장에 부딪히면 속도가 0이 된다', () => {
  const b = body(2 * T, T + 2, 0, -300);
  let hit = false;
  for (let i = 0; i < 3; i++) hit = moveAndCollide(b, lv, dt).hitCeiling || hit;
  assert.equal(b.y, T); // 천장(0행) 아랫면
  assert.equal(b.vy, 0);
  assert.equal(hit, true);
});

test('터널링 방지: 속도가 아주 커도 한 칸 두께 벽을 뚫지 못한다', () => {
  const b = body(10 * T - 12 - 2, FLOOR - 20, 100000, 0);
  for (let i = 0; i < 5; i++) {
    b.vx = 100000;
    moveAndCollide(b, lv, dt);
  }
  assert.ok(b.x + b.w <= 10 * T, `x ${b.x}`);
});

test('터널링 방지: 아주 빠르게 떨어져도 바닥을 뚫지 못한다', () => {
  const b = body(40, 10, 0, 100000);
  for (let i = 0; i < 40; i++) {
    b.vy = 100000;
    moveAndCollide(b, lv, dt);
  }
  assert.equal(b.y, FLOOR - b.h);
});

test('축별 분리: 벽에 붙어서도 바닥을 따라 y축 이동이 유지된다', () => {
  const b = body(10 * T - 12, 3 * T, 100, 200);
  for (let i = 0; i < 30; i++) moveAndCollide(b, lv, dt);
  assert.equal(b.x, 10 * T - b.w);
  assert.equal(b.y, FLOOR - b.h);
});
