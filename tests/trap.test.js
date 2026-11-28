import assert from 'node:assert/strict';
import { createGame, updateGame } from '../public/js/logic/game.js';
import { parseLevel, isSolid } from '../public/js/logic/level.js';
import {
  stepOnCrumble,
  updateCrumble,
  touchingSpike,
  touchingLava,
  createRockSpawner,
  updateRocks,
} from '../public/js/logic/trap.js';
import { CONFIG } from '../public/js/config.js';

const test = globalThis.__dinoTest;
const T = CONFIG.tile;
const dt = CONFIG.step;
const TR = CONFIG.traps;
const NONE = { left: false, right: false, jump: false, attack: false };

function step(g, input = NONE, frames = 1) {
  for (let i = 0; i < frames; i++) updateGame(g, input, dt);
}

// ---- 무너지는 바닥 ----
// 5~7열이 무너지는 다리, 그 아래는 구덩이
const BRIDGE = [
  '...............',
  '...............',
  '.P...........G.',
  '#####===#######',
  '#####...#######',
];

test('무너지는 바닥: 밟기 전에는 고체다', () => {
  const lv = parseLevel(BRIDGE);
  assert.equal(isSolid(lv, 6, 3), true);
});

test('무너지는 바닥: 밟고 0.5초 뒤에 떨어지고, 3초 뒤 복구된다', () => {
  const lv = parseLevel(BRIDGE);
  const body = { x: 6 * T + 2, y: 3 * T - 20, w: 12, h: 20 };
  stepOnCrumble(lv, body);
  const frames = (s) => Math.round(s / dt);
  for (let i = 0; i < frames(TR.crumbleDelay) - 2; i++) updateCrumble(lv, dt);
  assert.equal(isSolid(lv, 6, 3), true, '0.5초 전에는 아직 고체');
  for (let i = 0; i < 3; i++) updateCrumble(lv, dt);
  assert.equal(isSolid(lv, 6, 3), false, '0.5초 뒤 떨어진다');
  assert.equal(isSolid(lv, 5, 3), true, '밟지 않은 칸은 그대로');
  for (let i = 0; i < frames(TR.crumbleRestore) - 2; i++) updateCrumble(lv, dt);
  assert.equal(isSolid(lv, 6, 3), false, '3초 전에는 비어 있다');
  for (let i = 0; i < 3; i++) updateCrumble(lv, dt);
  assert.equal(isSolid(lv, 6, 3), true, '3초 뒤 복구');
});

test('무너지는 바닥: 복구될 자리에 몸이 겹쳐 있으면 비켜날 때까지 기다린다', () => {
  const lv = parseLevel(BRIDGE);
  stepOnCrumble(lv, { x: 6 * T + 2, y: 3 * T - 20, w: 12, h: 20 });
  for (let i = 0; i < Math.round(TR.crumbleDelay / dt) + 1; i++) updateCrumble(lv, dt);
  const inside = { x: 6 * T + 2, y: 3 * T + 2, w: 12, h: 12 };
  for (let i = 0; i < Math.round(TR.crumbleRestore / dt) + 10; i++) updateCrumble(lv, dt, [inside]);
  assert.equal(isSolid(lv, 6, 3), false);
  updateCrumble(lv, dt, []);
  assert.equal(isSolid(lv, 6, 3), true);
});

test('무너지는 바닥: 게임에서 다리 위에 서 있으면 떨어져 낙사한다', () => {
  const g = createGame(BRIDGE);
  g.player.x = 6 * T + 2;
  g.player.y = 3 * T - g.player.h;
  step(g, NONE, 120);
  assert.equal(g.lives, CONFIG.lives - 1);
});

// ---- 가시 ----
const SPIKES = [
  '..........',
  '.P...^^.G.',
  '##########',
];

test('가시: 닿으면 하트 1칸 감소, 가시 판정은 타일 아래쪽만', () => {
  const lv = parseLevel(SPIKES);
  assert.equal(isSolid(lv, 5, 1), false, '가시는 통과할 수 있다');
  assert.equal(touchingSpike(lv, { x: 5 * T + 2, y: T - 20, w: 12, h: 20 }), null, '가시 위 공중');
  assert.notEqual(touchingSpike(lv, { x: 5 * T + 2, y: 2 * T - 20, w: 12, h: 20 }), null);
  const g = createGame(SPIKES);
  g.player.x = 5 * T + 2;
  g.player.y = 2 * T - g.player.h;
  step(g);
  assert.equal(g.hp, CONFIG.health.max - 1);
  assert.ok(g.player.vy < 0, '위로 튕겨 오른다');
});

// ---- 용암 ----
const LAVA = [
  '..........',
  '.P......G.',
  '####~~####',
  '####~~####',
];

test('용암: 빠지면 바로 목숨 1개가 줄어든다', () => {
  const lv = parseLevel(LAVA);
  assert.equal(touchingLava(lv, { x: 4 * T, y: 2 * T - 20, w: 12, h: 20 }), false, '표면 위에 서 있으면 안전');
  assert.equal(touchingLava(lv, { x: 4 * T, y: 2 * T - 10, w: 12, h: 20 }), true);
  const g = createGame(LAVA);
  g.player.x = 4 * T + 2;
  g.player.y = 2 * T - g.player.h;
  step(g, NONE, 20);
  assert.equal(g.lives, CONFIG.lives - 1);
  assert.equal(g.hp, CONFIG.health.max);
});

// ---- 굴러오는 바위 ----
const ROLL = [
  '..............................',
  '.P......................r...G.',
  '##############################',
];

test('바위: 플레이어가 범위 안에 오면 플레이어 쪽으로 굴린다', () => {
  const lv = parseLevel(ROLL);
  const sp = createRockSpawner(lv.entities.find((e) => e.type === 'rock'));
  const far = { x: 24 * T + TR.rock.range + 50, y: 0, w: 12, h: 20 };
  updateRocks(sp, lv, dt, far);
  assert.equal(sp.rocks.length, 0, '범위 밖이면 굴리지 않는다');
  const near = { x: 10 * T, y: 0, w: 12, h: 20 };
  updateRocks(sp, lv, dt, near);
  assert.equal(sp.rocks.length, 1);
  const r = sp.rocks[0];
  const x0 = r.x;
  for (let i = 0; i < 30; i++) updateRocks(sp, lv, dt, near);
  assert.ok(r.x < x0, '왼쪽(플레이어 쪽)으로 구른다');
  assert.ok(r.roll < 0);
});

test('바위: 간격을 두고 굴리며 동시에 maxAlive개까지만 있다', () => {
  const lv = parseLevel(ROLL);
  const sp = createRockSpawner(lv.entities.find((e) => e.type === 'rock'));
  const near = { x: 10 * T, y: 0, w: 12, h: 20 };
  updateRocks(sp, lv, dt, near);
  updateRocks(sp, lv, dt, near);
  assert.equal(sp.rocks.length, 1, 'interval 전에는 하나');
  for (let i = 0; i < Math.round((TR.rock.interval * 5) / dt); i++) updateRocks(sp, lv, dt, near);
  assert.ok(sp.rocks.length <= TR.rock.maxAlive);
});

test('바위: 벽에 부딪히면 사라지고, 닿으면 피해를 준다', () => {
  const lv = parseLevel(ROLL);
  const sp = createRockSpawner(lv.entities.find((e) => e.type === 'rock'));
  const near = { x: 10 * T, y: 0, w: 12, h: 20 };
  updateRocks(sp, lv, dt, near);
  const r = sp.rocks[0];
  for (let i = 0; i < 600 && r.alive; i++) updateRocks(sp, lv, dt, { x: 9999, y: 0, w: 1, h: 1 });
  assert.equal(r.alive, false, '맵 왼쪽 끝 벽에 부딪혀 사라진다');

  const g = createGame(ROLL);
  g.player.x = 20 * T;
  g.player.y = 2 * T - g.player.h;
  step(g);
  const rock = g.spawners[0].rocks[0];
  rock.x = g.player.x;
  rock.y = g.player.y + g.player.h - rock.h;
  step(g);
  assert.equal(g.hp, CONFIG.health.max - 1);
});
