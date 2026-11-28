import assert from 'node:assert/strict';
import { createPlayer, updatePlayer } from '../public/js/logic/player.js';
import { CONFIG } from '../public/js/config.js';
import { makeLevel, GROUND_TOP } from './_helpers.js';

const test = globalThis.__dinoTest;
const dt = CONFIG.step;
const NONE = { left: false, right: false, jump: false };
const HOLD = { left: false, right: false, jump: true };
const H = CONFIG.player.h;

const standing = (x = 48) => createPlayer(x, GROUND_TOP - H);

function run(p, input, frames, level) {
  for (let i = 0; i < frames; i++) updatePlayer(p, input, dt, level);
}

// 점프 입력을 holdFrames 동안 넣고 가장 높이 올라간 높이(px)를 잰다
function jumpHeight(holdFrames) {
  const level = makeLevel();
  const p = standing();
  const startY = p.y;
  let minY = p.y;
  for (let i = 0; i < 120; i++) {
    updatePlayer(p, i < holdFrames ? HOLD : NONE, dt, level);
    minY = Math.min(minY, p.y);
  }
  return startY - minY;
}

test('점프: 키를 계속 누르면 설계 높이(약 57px)까지 올라간다', () => {
  const h = jumpHeight(120);
  assert.ok(h > 50 && h < 62, `높이 ${h}`);
});

test('가변 점프: 짧게 누르면 낮게 뛴다', () => {
  const full = jumpHeight(120);
  const tap = jumpHeight(1);
  assert.ok(tap > 0, '탭도 점프는 한다');
  assert.ok(tap < full * 0.5, `탭 ${tap} / 풀 ${full}`);
});

test('점프: 키를 누르고 있어도 착지 후 자동으로 다시 뛰지 않는다', () => {
  const level = makeLevel();
  const p = standing();
  run(p, HOLD, 120, level);
  assert.equal(p.onGround, true);
  assert.equal(p.vy, 0);
});

// 발판 끝에서 걸어 나가 공중이 된 뒤 frames 프레임 지나서 점프를 눌렀을 때 vy를 돌려준다
function ledgeJump(framesAfterLeaving) {
  const level = makeLevel({ groundCols: [0, 9] }); // 땅은 x < 160까지
  const p = standing(140);
  let guard = 0;
  while (p.onGround && guard++ < 200) updatePlayer(p, { ...NONE, right: true }, dt, level);
  assert.equal(p.onGround, false, '발판을 벗어나야 한다');
  for (let i = 0; i < framesAfterLeaving; i++) updatePlayer(p, { ...NONE, right: true }, dt, level);
  updatePlayer(p, { ...HOLD, right: true }, dt, level);
  return p.vy;
}

test('코요테 타임: 발판을 벗어난 직후 0.1초 안에는 점프할 수 있다', () => {
  assert.ok(ledgeJump(3) < 0);
});

test('코요테 타임: 0.1초가 지나면 점프할 수 없다', () => {
  assert.ok(ledgeJump(9) > 0);
});

test('점프 버퍼: 착지 직전(0.1초 안)에 누른 점프가 착지 즉시 실행된다', () => {
  const level = makeLevel();
  const p = standing();
  p.onGround = false;
  p.y = GROUND_TOP - H - 3;
  p.vy = 100;
  updatePlayer(p, HOLD, dt, level); // 공중에서 점프 입력
  assert.equal(p.onGround, false);
  let jumped = false;
  for (let i = 0; i < 5; i++) {
    updatePlayer(p, NONE, dt, level);
    if (p.vy < 0) jumped = true;
  }
  assert.ok(jumped, '착지 후 점프해야 한다');
});

test('점프 버퍼: 0.1초보다 일찍 누른 점프는 무시된다', () => {
  const level = makeLevel();
  const p = standing();
  p.onGround = false;
  p.y = GROUND_TOP - H - 60; // 바닥 60px 위(낙하 약 0.29초)
  p.vy = 0;
  updatePlayer(p, HOLD, dt, level);
  run(p, NONE, 60, level);
  assert.equal(p.onGround, true);
  assert.equal(p.vy, 0);
});

test('이동: 가속해서 최대 속도에 도달하고, 키를 떼면 멈춘다', () => {
  const level = makeLevel();
  const p = standing(100);
  run(p, { ...NONE, right: true }, 30, level);
  assert.equal(p.vx, CONFIG.player.maxSpeed);
  assert.ok(p.x > 100);
  run(p, NONE, 30, level);
  assert.equal(p.vx, 0);
});

test('이동: 맵 양쪽 끝은 벽이라 나가지 못한다', () => {
  const level = makeLevel();
  const p = standing(5);
  run(p, { ...NONE, left: true }, 60, level);
  assert.equal(p.x, 0);
  run(p, { ...NONE, right: true }, 600, level);
  assert.equal(p.x + p.w, level.pixelW);
});

test('낙하 속도 상한: 한 프레임 이동량이 타일 크기를 넘지 않는다', () => {
  const level = makeLevel();
  const p = standing();
  p.onGround = false;
  p.y = -2000;
  p.vy = 0;
  let maxStep = 0;
  for (let i = 0; i < 400; i++) {
    const before = p.y;
    updatePlayer(p, NONE, dt, level);
    maxStep = Math.max(maxStep, Math.abs(p.y - before));
  }
  assert.ok(maxStep < CONFIG.tile, `프레임당 최대 ${maxStep}px`);
  assert.equal(p.onGround, true);
});
