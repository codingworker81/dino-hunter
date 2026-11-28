import assert from 'node:assert/strict';
import { createGame, updateGame, restartGame } from '../public/js/logic/game.js';
import { createCamera, updateCamera, cameraBounds } from '../public/js/core/camera.js';
import { parseLevel, spawnPoint } from '../public/js/logic/level.js';
import { CONFIG } from '../public/js/config.js';

const test = globalThis.__dinoTest;
const T = CONFIG.tile;
const dt = CONFIG.step;
const NONE = { left: false, right: false, jump: false };

// 땅은 0~9열과 14~19열, 사이(10~13열)는 구덩이. P=1열, C=6열, C=16열, G=19열
const ROWS = [
  '....................',
  '....................',
  '..................G.',
  '.P....C.........C.G.',
  '##########....######',
  '##########....######',
];

function step(g, input = NONE, frames = 1) {
  for (let i = 0; i < frames; i++) updateGame(g, input, dt);
}

function place(g, cell) {
  const s = spawnPoint(cell, g.player.w, g.player.h);
  g.player.x = s.x;
  g.player.y = s.y;
  g.player.vx = 0;
  g.player.vy = 0;
}

test('시작: 플레이어는 P 칸에서 시작하고 체크포인트는 시작 지점이다', () => {
  const g = createGame(ROWS);
  const s = spawnPoint({ tx: 1, ty: 3 }, g.player.w, g.player.h);
  assert.equal(g.player.x, s.x);
  assert.equal(g.player.y, s.y);
  assert.deepEqual(g.checkpoint, s);
  assert.equal(g.status, 'playing');
});

test('낙사: 구덩이에 빠지면 체크포인트에서 다시 시작한다', () => {
  const g = createGame(ROWS);
  place(g, { tx: 6, ty: 3 });
  step(g); // 체크포인트 통과
  const cp = { ...g.checkpoint };
  place(g, { tx: 11, ty: 3 }); // 구덩이 위
  step(g, NONE, 200);
  assert.equal(g.deaths, 1);
  assert.equal(g.player.x, cp.x);
  assert.equal(g.player.y, cp.y);
  assert.equal(g.player.vy >= 0, true);
});

test('체크포인트: 지나가면 갱신되고 뒤로는 돌아가지 않는다', () => {
  const g = createGame(ROWS);
  const start = { ...g.checkpoint };
  place(g, { tx: 6, ty: 3 });
  step(g);
  assert.ok(g.checkpoint.x > start.x);
  const first = { ...g.checkpoint };
  place(g, { tx: 16, ty: 3 });
  step(g);
  assert.ok(g.checkpoint.x > first.x);
  place(g, { tx: 6, ty: 3 }); // 앞쪽 체크포인트를 지난 뒤 이전 것을 다시 밟음
  step(g);
  assert.ok(g.checkpoint.x > first.x, '뒤로 돌아가면 안 된다');
});

test('클리어: 골에 닿으면 status가 clear가 되고 플레이어가 멈춘다', () => {
  const g = createGame(ROWS);
  place(g, { tx: 18, ty: 3 });
  step(g);
  assert.equal(g.status, 'clear');
  const x = g.player.x;
  step(g, { ...NONE, right: true }, 10);
  assert.equal(g.player.x, x);
});

test('클리어 후: 스테이지가 하나뿐이면 점프로 전체 클리어, 다시 점프하면 처음부터', () => {
  const g = createGame(ROWS);
  place(g, { tx: 18, ty: 3 });
  step(g);
  assert.equal(g.status, 'clear');
  step(g, { ...NONE, jump: true });
  assert.equal(g.status, 'allclear');
  const e = g.epoch;
  step(g, NONE);
  step(g, { ...NONE, jump: true });
  assert.equal(g.status, 'playing');
  assert.ok(g.epoch > e);
  assert.equal(g.deaths, 0);
  assert.equal(g.score.value, 0);
});

test('클리어 후: 점프를 누른 채로 도착했다면 키를 뗐다 다시 눌러야 한다', () => {
  const g = createGame(ROWS);
  place(g, { tx: 18, ty: 3 });
  step(g, { ...NONE, jump: true });
  assert.equal(g.status, 'clear');
  step(g, { ...NONE, jump: true }, 5);
  assert.equal(g.status, 'clear');
  step(g, NONE);
  step(g, { ...NONE, jump: true });
  assert.equal(g.status, 'allclear');
});

test('다시 시작: 시작 지점으로 돌아가고 체크포인트가 초기화된다', () => {
  const g = createGame(ROWS);
  place(g, { tx: 16, ty: 3 });
  step(g);
  restartGame(g);
  const s = spawnPoint({ tx: 1, ty: 3 }, g.player.w, g.player.h);
  assert.equal(g.player.x, s.x);
  assert.deepEqual(g.checkpoint, s);
});

// ---- 카메라 ----
const cl = parseLevel(['P' + '.'.repeat(58) + 'G', '#'.repeat(60)]); // 960px 폭, 2줄

test('카메라: 데드존 안에서는 움직이지 않는다', () => {
  const cam = createCamera();
  cam.x = 200;
  const cx = 200 + CONFIG.view.w / 2;
  updateCamera(cam, { x: cx - 6 + 20, w: 12 }, cl);
  assert.equal(cam.x, 200);
});

test('카메라: 데드존 밖으로 나가면 따라간다', () => {
  const cam = createCamera();
  cam.x = 200;
  const half = CONFIG.camera.deadZoneW / 2;
  const cx = 200 + CONFIG.view.w / 2 + half + 30;
  updateCamera(cam, { x: cx - 6, w: 12 }, cl);
  assert.equal(cam.x, 230);
});

test('카메라: 맵 경계를 벗어나지 않는다', () => {
  const cam = createCamera();
  updateCamera(cam, { x: 0, w: 12 }, cl, true);
  assert.equal(cam.x, 0);
  updateCamera(cam, { x: cl.pixelW, w: 12 }, cl, true);
  assert.equal(cam.x, cameraBounds(cl).maxX);
  assert.equal(cam.x, cl.pixelW - CONFIG.view.w);
});

test('카메라: snap은 대상을 화면 가운데에 둔다', () => {
  const cam = createCamera();
  updateCamera(cam, { x: 400 - 6, w: 12 }, cl, true);
  assert.equal(cam.x, 400 - CONFIG.view.w / 2);
});

test('카메라: 세로는 맵 아래쪽에 맞추고, 맵이 낮으면 0이다', () => {
  const cam = createCamera();
  updateCamera(cam, { x: 0, w: 12 }, cl, true);
  assert.equal(cam.y, 0);
  const tall = parseLevel(['P.G', ...Array(19).fill('###')]);
  updateCamera(cam, { x: 0, w: 12 }, tall, true);
  assert.equal(cam.y, tall.pixelH - CONFIG.view.h);
});
