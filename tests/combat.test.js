import assert from 'node:assert/strict';
import { createGame, updateGame, hurtPlayer, loseLife } from '../public/js/logic/game.js';
import { createPlayer, updatePlayer, attackBox } from '../public/js/logic/player.js';
import { CONFIG } from '../public/js/config.js';
import { makeLevel, GROUND_TOP } from './_helpers.js';

const test = globalThis.__dinoTest;
const dt = CONFIG.step;
const NONE = { left: false, right: false, jump: false, attack: false };
const ATK = { ...NONE, attack: true };
const A = CONFIG.attack;
const W0 = CONFIG.weapons[0]; // 처음 무기(나무 몽둥이)
const H = CONFIG.health;

function step(g, input = NONE, frames = 1) {
  for (let i = 0; i < frames; i++) updateGame(g, input, dt);
}

// 바닥 위 평지. P=2열, d=6열(공룡 하나), G=38열
const ARENA = [
  '........................................',
  '........................................',
  '..P...d...............................G.',
  '########################################',
];
const EMPTY = ARENA.map((r) => r.replace('d', '.'));

// 플레이어와 적을 원하는 간격으로 붙여 놓는다. gap: 플레이어 오른쪽과 적 왼쪽 사이 px
function faceEnemy(g, gap, facing = 1) {
  const p = g.player;
  const e = g.enemies[0];
  e.dir = 1;
  if (facing > 0) e.x = p.x + p.w + gap;
  else e.x = p.x - gap - e.w;
  p.facing = facing;
  return e;
}

// ---- 공격 ----
test('공격: 누른 순간 0.15초 동안만 히트박스가 생긴다', () => {
  const level = makeLevel();
  const p = createPlayer(48, GROUND_TOP - CONFIG.player.h);
  assert.equal(attackBox(p), null);
  updatePlayer(p, ATK, dt, level);
  assert.ok(attackBox(p));
  let frames = 1;
  while (attackBox(p) && frames < 100) {
    updatePlayer(p, ATK, dt, level);
    frames++;
  }
  assert.ok(Math.abs(frames * dt - A.duration) <= dt + 1e-9, `${frames}프레임`);
});

test('공격: 히트박스는 바라보는 방향 앞쪽에 있다', () => {
  const level = makeLevel();
  const p = createPlayer(100, GROUND_TOP - CONFIG.player.h);
  p.facing = 1;
  updatePlayer(p, ATK, dt, level);
  const r = attackBox(p);
  assert.ok(r.x >= p.x + p.w - 0.001);
  const q = createPlayer(100, GROUND_TOP - CONFIG.player.h);
  q.facing = -1;
  updatePlayer(q, ATK, dt, level);
  const l = attackBox(q);
  assert.ok(l.x + l.w <= q.x + 0.001);
});

test('공격 쿨다운: 0.4초 안에는 다시 공격할 수 없다', () => {
  const level = makeLevel();
  const p = createPlayer(48, GROUND_TOP - CONFIG.player.h);
  updatePlayer(p, ATK, dt, level);
  // 키를 뗐다가 쿨다운 중에 다시 누름
  const tapAt = (frame) => {
    for (let i = 1; i < frame; i++) updatePlayer(p, NONE, dt, level);
    updatePlayer(p, ATK, dt, level);
    return attackBox(p);
  };
  assert.equal(tapAt(Math.floor(W0.cooldown / dt) - 6), null, '쿨다운 중');
  updatePlayer(p, NONE, dt, level);
  for (let i = 0; i < 10; i++) updatePlayer(p, NONE, dt, level);
  updatePlayer(p, ATK, dt, level);
  assert.ok(attackBox(p), '쿨다운이 끝나면 다시 공격된다');
});

test('공격: 키를 누르고 있어도 한 번만 휘두른다', () => {
  const level = makeLevel();
  const p = createPlayer(48, GROUND_TOP - CONFIG.player.h);
  let swings = 0;
  let was = false;
  for (let i = 0; i < 120; i++) {
    updatePlayer(p, ATK, dt, level);
    const now = !!attackBox(p);
    if (now && !was) swings++;
    was = now;
  }
  assert.equal(swings, 1);
});

test('공격 판정: 앞에 있는 적은 처치되고 점수가 오른다', () => {
  const g = createGame(ARENA);
  const e = faceEnemy(g, 4, 1);
  step(g, ATK);
  assert.equal(e.alive, false);
  assert.equal(g.score.value, CONFIG.enemies.walker.score);
  assert.equal(g.hitstop, CONFIG.feel.hitstopFrames);
  assert.ok(g.shake > 0);
  assert.ok(g.particles.length > 0);
});

test('공격 판정: 등 뒤의 적이나 사거리 밖의 적은 맞지 않는다', () => {
  const g = createGame(ARENA);
  const e = faceEnemy(g, 4, -1);
  g.player.facing = 1; // 적은 왼쪽, 플레이어는 오른쪽을 본다
  step(g, ATK);
  assert.equal(e.alive, true);
  const g2 = createGame(ARENA);
  const e2 = faceEnemy(g2, W0.reach + 20, 1);
  step(g2, ATK);
  assert.equal(e2.alive, true);
});

test('히트스톱: 처치 후 3프레임 동안 적과 플레이어가 멈춘다', () => {
  const g = createGame(ARENA);
  faceEnemy(g, 4, 1);
  step(g, ATK);
  const x = g.player.x;
  const t = g.time;
  step(g, { ...NONE, right: true }, CONFIG.feel.hitstopFrames);
  assert.equal(g.player.x, x);
  assert.equal(g.time, t);
  step(g, { ...NONE, right: true }, 3);
  assert.ok(g.player.x > x);
});

// ---- 피격과 무적 ----
test('피격: 적에 닿으면 하트 1칸 감소, 넉백, 무적이 된다', () => {
  const g = createGame(ARENA);
  const e = faceEnemy(g, -2, 1); // 겹쳐 놓기
  step(g);
  assert.equal(g.hp, H.max - 1);
  assert.ok(g.invuln > 0);
  assert.ok(g.player.vx < 0, '적 반대쪽으로 밀려난다');
  assert.ok(g.player.vy < 0);
  assert.equal(e.alive, true);
});

test('무적 시간: 1.5초 동안은 다시 맞지 않는다', () => {
  const g = createGame(EMPTY);
  assert.equal(hurtPlayer(g, 0), true);
  assert.equal(g.hp, H.max - 1);
  step(g, NONE, Math.floor(H.invuln / dt) - 2);
  assert.equal(hurtPlayer(g, 0), false);
  assert.equal(g.hp, H.max - 1);
  step(g, NONE, 3);
  assert.equal(hurtPlayer(g, 0), true);
  assert.equal(g.hp, H.max - 2);
});

// ---- 목숨 ----
test('목숨: 하트가 0이 되면 목숨 1개가 줄고 체력이 회복된 채 체크포인트에서 시작', () => {
  const g = createGame(EMPTY);
  const cp = { ...g.checkpoint };
  g.player.x += 100;
  for (let i = 0; i < H.max; i++) {
    g.invuln = 0;
    hurtPlayer(g, 0);
  }
  assert.equal(g.lives, CONFIG.lives - 1);
  assert.equal(g.hp, H.max);
  assert.equal(g.player.x, cp.x);
  assert.ok(g.invuln > 0, '리스폰 직후 잠깐 무적');
});

test('목숨: 낙사해도 1개 줄어든다', () => {
  const g = createGame(EMPTY);
  g.player.y = g.level.pixelH + 100;
  step(g);
  assert.equal(g.lives, CONFIG.lives - 1);
});

test('목숨: 시간이 0이 되면 1개 줄고 시간이 다시 채워진다', () => {
  const g = createGame(EMPTY);
  assert.equal(g.time, CONFIG.stageTime[0]);
  g.time = dt / 2;
  step(g);
  assert.equal(g.lives, CONFIG.lives - 1);
  assert.equal(g.time, CONFIG.stageTime[0]);
});

test('게임오버: 목숨이 0이 되면 GAME OVER, 점프로 처음부터 다시 시작', () => {
  const g = createGame(ARENA);
  for (let i = 0; i < CONFIG.lives; i++) loseLife(g);
  assert.equal(g.status, 'gameover');
  assert.equal(g.lives, 0);
  const x = g.player.x;
  step(g, { ...NONE, right: true }, 10);
  assert.equal(g.player.x, x, '게임오버 중에는 움직이지 않는다');
  g.enemies[0].alive = false;
  step(g, NONE);
  step(g, { ...NONE, jump: true });
  assert.equal(g.status, 'playing');
  assert.equal(g.lives, CONFIG.lives);
  assert.equal(g.hp, H.max);
  assert.equal(g.score.value, 0);
  assert.equal(g.enemies[0].alive, true, '적도 다시 나온다');
});

test('제한 시간: 스테이지 번호에 맞는 시간으로 시작한다', () => {
  assert.equal(createGame(EMPTY, 0).time, 150);
  assert.equal(createGame(EMPTY, 1).time, 180);
  assert.equal(createGame(EMPTY, 2).time, 210);
});
