import assert from 'node:assert/strict';
import { createPlayer, updatePlayer } from '../public/js/logic/player.js';
import { CONFIG } from '../public/js/config.js';

const test = globalThis.__dinoTest;
const dt = CONFIG.step;
const G = CONFIG.groundY;
const NONE = { left: false, right: false, jump: false };
const HOLD = { left: false, right: false, jump: true };

function run(p, input, frames, groundY = G) {
  for (let i = 0; i < frames; i++) updatePlayer(p, input, dt, groundY);
}

// 점프 입력을 넣고 가장 높이 올라간 높이(px)를 잰다
function jumpHeight(holdFrames) {
  const p = createPlayer();
  const startY = p.y;
  let minY = p.y;
  for (let i = 0; i < 120; i++) {
    updatePlayer(p, i < holdFrames ? HOLD : NONE, dt);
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
  const p = createPlayer();
  run(p, HOLD, 120);
  assert.equal(p.onGround, true);
  assert.equal(p.vy, 0);
});

test('코요테 타임: 바닥을 떠난 직후 0.1초 안에는 점프할 수 있다', () => {
  const p = createPlayer();
  run(p, NONE, 2); // 바닥에 서 있음
  run(p, NONE, 4, 1000); // 바닥이 사라져 떨어지기 시작(약 0.067초)
  assert.equal(p.onGround, false);
  updatePlayer(p, HOLD, dt, 1000);
  assert.ok(p.vy < 0, `vy ${p.vy}`);
});

test('코요테 타임: 0.1초가 지나면 점프할 수 없다', () => {
  const p = createPlayer();
  run(p, NONE, 2);
  run(p, NONE, 9, 1000); // 약 0.15초
  updatePlayer(p, HOLD, dt, 1000);
  assert.ok(p.vy > 0, `vy ${p.vy}`);
});

test('점프 버퍼: 착지 직전(0.1초 안)에 누른 점프가 착지 즉시 실행된다', () => {
  const p = createPlayer();
  p.onGround = false;
  p.y = G - p.h - 3; // 바닥 3px 위
  p.vy = 100;
  updatePlayer(p, HOLD, dt); // 공중에서 점프 입력
  assert.equal(p.onGround, false);
  let jumped = false;
  for (let i = 0; i < 5; i++) {
    updatePlayer(p, NONE, dt);
    if (p.vy < 0) jumped = true;
  }
  assert.ok(jumped, '착지 후 점프해야 한다');
});

test('점프 버퍼: 0.1초보다 일찍 누른 점프는 무시된다', () => {
  const p = createPlayer();
  p.onGround = false;
  p.y = G - p.h - 60; // 바닥 60px 위(낙하 약 0.29초)
  p.vy = 0;
  updatePlayer(p, HOLD, dt);
  run(p, NONE, 60); // 충분히 착지하고 남는 시간
  assert.equal(p.onGround, true);
  assert.equal(p.vy, 0);
});

test('이동: 가속해서 최대 속도에 도달하고, 키를 떼면 멈춘다', () => {
  const p = createPlayer(100);
  run(p, { ...NONE, right: true }, 30);
  assert.equal(p.vx, CONFIG.player.maxSpeed);
  assert.ok(p.x > 100);
  run(p, NONE, 30);
  assert.equal(p.vx, 0);
});

test('이동: 화면 가장자리를 넘지 않는다', () => {
  const p = createPlayer(5);
  run(p, { ...NONE, left: true }, 60);
  assert.equal(p.x, 0);
  run(p, { ...NONE, right: true }, 600);
  assert.equal(p.x + p.w, CONFIG.view.w);
});

test('낙하 속도 상한: 한 프레임 이동량이 타일 크기를 넘지 않는다', () => {
  const p = createPlayer();
  p.onGround = false;
  p.y = -5000;
  p.vy = 0;
  run(p, NONE, 200, 1e9);
  assert.ok(p.vy * dt <= CONFIG.tile, `프레임당 ${p.vy * dt}px`);
});
