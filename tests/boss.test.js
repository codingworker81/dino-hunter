import assert from 'node:assert/strict';
import { createBoss, updateBoss, hitBoss, bossSpeed, PATTERNS } from '../public/js/logic/boss.js';
import { createGame, updateGame } from '../public/js/logic/game.js';
import { parseLevel } from '../public/js/logic/level.js';
import { STAGES } from '../public/js/levels/index.js';
import { CONFIG } from '../public/js/config.js';

const test = globalThis.__dinoTest;
const T = CONFIG.tile;
const dt = CONFIG.step;
const B = CONFIG.boss;
const NONE = { left: false, right: false, jump: false, attack: false };

// 30칸 폭 아레나: T는 0열, 바닥은 14행
const ARENA_ROWS = (() => {
  const rows = Array.from({ length: 17 }, () => '.'.repeat(30));
  for (let r = 14; r < 17; r++) rows[r] = '#'.repeat(30);
  rows[13] = 'T' + '.'.repeat(29);
  rows[12] = '.P' + '.'.repeat(28);
  return rows;
})();
const level = parseLevel(ARENA_ROWS);
const arena = { x: 0, w: level.pixelW, floorY: 14 * T };
const player = { x: 60, y: 14 * T - 20, w: 12, h: 20 };

function run(b, seconds, target = player) {
  const evs = [];
  for (let i = 0; i < Math.round(seconds / dt); i++) evs.push(...updateBoss(b, dt, level, target));
  return evs;
}

// 다음 상태로 바뀔 때까지 진행하고 걸린 시간을 돌려준다
function untilChange(b, max = 10, target = player) {
  const from = b.state;
  let t = 0;
  while (b.state === from && t < max) {
    updateBoss(b, dt, level, target);
    t += dt;
  }
  return t;
}

function landed() {
  const b = createBoss(arena);
  untilChange(b); // intro → idle
  return b;
}

test('보스: 하늘에서 떨어져 착지하면 대기 상태가 되고, 착지 순간 화면이 흔들린다(land)', () => {
  const b = createBoss(arena);
  assert.equal(b.state, 'intro');
  const evs = run(b, 2);
  assert.ok(evs.includes('land'));
  assert.equal(b.y + b.h, arena.floorY);
  assert.notEqual(b.state, 'intro');
});

test('보스 상태 전이: 대기 → 돌진 → 꼬리치기 → 포효+낙석 순서로 반복한다', () => {
  const b = landed();
  const seen = [b.state];
  for (let i = 0; i < 14; i++) {
    untilChange(b);
    seen.push(b.state);
  }
  assert.deepEqual(seen.slice(0, 11), [
    'idle', 'chargeWarn', 'charge', 'recover',
    'idle', 'tailWarn', 'tail',
    'idle', 'roarWarn', 'roar',
    'idle',
  ]);
  assert.equal(seen[11], 'chargeWarn', '다시 돌진부터');
  assert.deepEqual(PATTERNS, ['charge', 'tail', 'roar']);
});

test('보스 예고 동작: 모든 패턴 앞에 0.5초 예고가 있다', () => {
  const b = landed();
  for (let k = 0; k < 3; k++) {
    while (!b.state.endsWith('Warn')) updateBoss(b, dt, level, player);
    const t = untilChange(b);
    assert.ok(Math.abs(t - B.telegraph) <= dt * 1.5, `${b.state} 예고 ${t.toFixed(3)}초`);
  }
});

test('보스 돌진: 플레이어 쪽으로 달려가 아레나 끝에서 멈춘다(wall)', () => {
  const b = landed();
  while (b.state !== 'charge') updateBoss(b, dt, level, player);
  assert.equal(b.facing, -1, '왼쪽의 플레이어를 본다');
  const evs = [];
  while (b.state === 'charge') evs.push(...updateBoss(b, dt, level, player));
  assert.ok(evs.includes('wall'));
  assert.ok(b.x <= arena.x + 3);
});

test('보스 꼬리치기: tail 상태에서만 몸 양옆 낮은 곳에 판정이 생긴다', () => {
  const b = landed();
  while (b.state !== 'tailWarn') updateBoss(b, dt, level, player);
  assert.equal(b.tailBox, null, '예고 중에는 판정 없음');
  while (b.state !== 'tail') updateBoss(b, dt, level, player);
  const t = b.tailBox;
  assert.ok(t);
  assert.ok(t.x < b.x && t.x + t.w > b.x + b.w, '양옆으로 뻗는다');
  assert.equal(t.y + t.h, b.y + b.h, '바닥 높이');
  assert.equal(t.h, B.tailH);
  untilChange(b);
  assert.equal(b.tailBox, null);
});

test('보스 포효: 낙석을 rockCount개 떨어뜨리고, 돌은 땅에 닿으면 사라진다', () => {
  const b = landed();
  while (b.state !== 'roar') updateBoss(b, dt, level, player);
  assert.equal(b.rocks.length, B.rockCount);
  const cx = player.x + player.w / 2;
  assert.ok(b.rocks.some((r) => Math.abs(r.x + r.w / 2 - cx) < 2), '하나는 플레이어 머리 위');
  for (const r of b.rocks) assert.ok(r.x >= arena.x && r.x + r.w <= arena.x + arena.w);
  const evs = run(b, 3);
  assert.ok(evs.includes('rock'));
  assert.ok(b.rocks.length < B.rockCount);
});

test('보스 피해: 맞을 때마다 1씩 줄고, 맞은 직후에는 다시 맞지 않는다', () => {
  const b = landed();
  assert.equal(hitBoss(b), true);
  assert.equal(b.hp, B.hp - 1);
  assert.equal(hitBoss(b), false, '무적 시간');
  run(b, B.hitInvuln + dt * 2);
  assert.equal(hitBoss(b), true);
  assert.equal(b.hp, B.hp - 2);
});

test('보스 피해: 등장(낙하) 중에는 맞지 않는다', () => {
  const b = createBoss(arena);
  assert.equal(hitBoss(b), false);
  assert.equal(b.hp, B.hp);
});

test('보스 페이즈: 체력 50% 이하에서 2페이즈, 돌진과 대기가 1.3배 빨라진다', () => {
  const slow = landed();
  const fast = landed();
  for (let i = 0; i < B.hp * B.phase2At; i++) {
    fast.invuln = 0;
    hitBoss(fast);
    if (i < B.hp * B.phase2At - 1) assert.equal(fast.phase, 1, `hp ${fast.hp}`);
  }
  assert.equal(fast.hp, B.hp * B.phase2At);
  assert.equal(fast.phase, 2);
  assert.equal(bossSpeed(fast), B.speedMul);
  const idleSlow = untilChange(slow);
  const idleFast = untilChange(fast);
  assert.ok(idleFast < idleSlow * 0.85, `대기 ${idleFast.toFixed(2)} < ${idleSlow.toFixed(2)}`);
  untilChange(slow); // 예고
  untilChange(fast);
  updateBoss(slow, dt, level, player);
  updateBoss(fast, dt, level, player);
  assert.equal(Math.abs(fast.vx), B.chargeSpeed * B.speedMul);
  assert.equal(Math.abs(slow.vx), B.chargeSpeed);
});

test('보스 처치: 피해가 체력만큼 쌓이면 쓰러지고, 연출이 끝나면 사라진다(dead)', () => {
  const b = landed();
  for (let i = 0; i < B.hp; i++) {
    b.invuln = 0;
    hitBoss(b);
  }
  assert.equal(b.hp, 0);
  assert.equal(b.state, 'dead');
  assert.equal(hitBoss(b), false);
  const evs = run(b, B.deathTime + 0.1);
  assert.ok(evs.includes('dead'));
  assert.equal(b.alive, false);
});

// ---- 게임 통합 ----
function enterArena(g) {
  const a = g.arena;
  g.player.x = a.x + B.activateDepth + 4;
  g.player.y = a.floorY - g.player.h;
  updateGame(g, NONE, dt);
}

test('보스전: 아레나에 들어가면 시작되고 입구가 닫힌다', () => {
  const g = createGame(STAGES, 2);
  assert.ok(g.arena);
  assert.equal(g.arenaLocked, false);
  assert.equal(g.boss, null);
  enterArena(g);
  assert.equal(g.arenaLocked, true);
  assert.ok(g.boss);
  g.player.x = g.arena.x - 50;
  updateGame(g, NONE, dt);
  assert.ok(g.player.x >= g.arena.x, '왼쪽으로 나갈 수 없다');
});

test('보스전: 몽둥이로 때리면 체력이 줄고, 보스에 닿으면 플레이어가 다친다', () => {
  const g = createGame(STAGES, 2);
  enterArena(g);
  const b = g.boss;
  for (let i = 0; i < 200 && b.state === 'intro'; i++) updateGame(g, NONE, dt);
  const p = g.player;
  p.facing = 1;
  p.x = b.x - p.w - 4;
  p.y = b.y + b.h - p.h;
  g.invuln = 10; // 이번 확인에서는 플레이어가 맞지 않게
  updateGame(g, { ...NONE, attack: true }, dt);
  assert.equal(b.hp, B.hp - 1);
  assert.ok(g.hitstop > 0);

  g.invuln = 0;
  b.invuln = 10;
  p.x = b.x + 4;
  for (let i = 0; i < 5; i++) updateGame(g, NONE, dt);
  assert.ok(g.hp < CONFIG.health.max);
});

test('보스전: 보스를 쓰러뜨리면 보스 점수와 시간 보너스를 받고 엔딩이 된다', () => {
  const g = createGame(STAGES, 2);
  enterArena(g);
  const b = g.boss;
  for (let i = 0; i < B.hp; i++) {
    b.invuln = 0;
    b.state = b.state === 'intro' ? 'idle' : b.state;
    hitBoss(b);
  }
  g.time = 30.5;
  g.invuln = 100;
  for (let i = 0; i < Math.round((B.deathTime + 0.2) / dt) && g.status === 'playing'; i++) updateGame(g, NONE, dt);
  assert.equal(g.status, 'ending');
  assert.equal(g.timeBonus, Math.ceil(g.time) * CONFIG.timeBonusPerSec);
  assert.equal(g.score.value, B.score + g.timeBonus);
  updateGame(g, NONE, dt);
  updateGame(g, { ...NONE, jump: true }, dt);
  assert.equal(g.status, 'playing');
  assert.equal(g.stageIndex, 0, '엔딩 후 점프는 처음부터');
});

test('보스전: 보스전 중 목숨을 잃으면 보스와 아레나가 처음 상태로 돌아간다', () => {
  const g = createGame(STAGES, 2);
  enterArena(g);
  g.boss.state = 'idle';
  hitBoss(g.boss);
  g.player.y = 9999;
  updateGame(g, NONE, dt);
  assert.equal(g.lives, CONFIG.lives - 1);
  assert.equal(g.arenaLocked, false);
  assert.equal(g.boss, null);
});

test('보스전: 아레나 안의 일반 적은 사라지고, 밖의 적은 들어오지 못한다', () => {
  const g = createGame(STAGES, 2);
  const a = g.arena;
  const walkers = g.enemies.filter((e) => e.type === 'walker');
  const inside = walkers[0];
  const outside = walkers[1];
  inside.x = a.x + 100;
  outside.x = a.x - outside.w - 1;
  outside.dir = 1;
  enterArena(g);
  assert.equal(inside.alive, false);
  for (let i = 0; i < 120; i++) updateGame(g, NONE, dt);
  assert.ok(outside.x + outside.w <= a.x, `x=${outside.x}`);
});