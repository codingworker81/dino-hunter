import assert from 'node:assert/strict';
import { createAccumulator } from '../public/js/core/loop.js';
import { computeScale } from '../public/js/core/screen.js';

const test = globalThis.__dinoTest;

// loop.js는 import 시점에 document를 쓰지 않는다(createLoop 호출 때만 사용).
test('고정 스텝: 1초 동안 60 스텝', () => {
  const acc = createAccumulator(1 / 60, 0.1);
  let steps = 0;
  for (let i = 0; i < 60; i++) steps += acc.advance(1 / 60);
  assert.equal(steps, 60);
});

test('고정 스텝: 프레임 간격이 달라도 스텝 합계는 시간에 비례한다', () => {
  const acc = createAccumulator(1 / 60, 0.1);
  let steps = 0;
  for (let i = 0; i < 100; i++) steps += acc.advance(0.01); // 총 1초
  assert.ok(steps >= 59 && steps <= 60, `steps ${steps}`);
});

test('고정 스텝: 큰 dt는 잘라낸다(탭 전환 후)', () => {
  const acc = createAccumulator(1 / 60, 0.1);
  const n = acc.advance(5);
  assert.ok(n <= 6, `steps ${n}`);
  assert.equal(acc.advance(-1), 0);
});

test('배율: 2 이상이면 정수로 내린다', () => {
  const r = computeScale(1000, 600);
  assert.equal(r.scale, 2);
  assert.equal(r.cssW, 960);
  assert.equal(r.cssH, 540);
});

test('배율: 2 미만이면 소수 배율을 그대로 쓴다', () => {
  const r = computeScale(800, 358);
  assert.ok(r.scale < 2 && r.scale > 1.3 && r.scale !== Math.floor(r.scale), `scale ${r.scale}`);
  assert.ok(r.cssW <= 800 && r.cssH <= 358);
});

test('배율: 가로가 좁으면 가로에 맞춘다', () => {
  const r = computeScale(480, 1000);
  assert.equal(r.scale, 1);
  assert.equal(r.cssW, 480);
});
