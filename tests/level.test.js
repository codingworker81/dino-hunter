import assert from 'node:assert/strict';
import { parseLevel, tileAt, isSolid, isFallen, spawnPoint } from '../public/js/logic/level.js';
import { STAGE1 } from '../public/js/levels/stage1.js';
import { CONFIG } from '../public/js/config.js';

const test = globalThis.__dinoTest;
const T = CONFIG.tile;

const SMALL = [
  '.....G',
  '..d..G',
  'P.C...',
  '######',
];

test('레벨 파싱: 크기, 시작, 체크포인트, 골, 개체', () => {
  const lv = parseLevel(SMALL);
  assert.equal(lv.width, 6);
  assert.equal(lv.height, 4);
  assert.deepEqual(lv.playerStart, { tx: 0, ty: 2 });
  assert.deepEqual(lv.checkpoints, [{ tx: 2, ty: 2 }]);
  assert.deepEqual(lv.goal, { x: 5 * T, y: 0, w: T, h: 2 * T });
  assert.deepEqual(lv.entities, [{ type: 'walker', tx: 2, ty: 1 }]);
  assert.equal(lv.pixelW, 6 * T);
  assert.equal(lv.pixelH, 4 * T);
});

test('레벨 파싱: 기호는 빈칸으로 바뀌고 땅만 고체다', () => {
  const lv = parseLevel(SMALL);
  assert.equal(tileAt(lv, 0, 2), '.');
  assert.equal(tileAt(lv, 2, 1), '.');
  assert.equal(isSolid(lv, 0, 3), true);
  assert.equal(isSolid(lv, 0, 2), false);
});

test('레벨 파싱: PRD 범례의 모든 기호를 인식한다', () => {
  const lv = parseLevel(['PCTdprm', 'o*U^=~G', '#######']);
  assert.deepEqual(
    lv.entities.map((e) => e.type).sort(),
    ['bone', 'meat', 'oneup', 'pterodactyl', 'rock', 'star', 'walker']
  );
  assert.deepEqual(lv.bossStart, { tx: 2, ty: 0 });
  assert.equal(tileAt(lv, 3, 1), '^');
  assert.equal(tileAt(lv, 4, 1), '=');
  assert.equal(tileAt(lv, 5, 1), '~');
});

test('레벨 파싱: 알 수 없는 기호, 줄 길이 불일치, P/G 없음은 오류', () => {
  assert.throws(() => parseLevel(['P?G']), /알 수 없는 기호/);
  assert.throws(() => parseLevel(['PG', '#']), /길이/);
  assert.throws(() => parseLevel(['..G']), /시작/);
  assert.throws(() => parseLevel(['P..']), /골/);
  assert.throws(() => parseLevel([]), /비어/);
});

test('타일 조회: 좌우 밖은 벽, 위·아래 밖은 빈칸', () => {
  const lv = parseLevel(SMALL);
  assert.equal(isSolid(lv, -1, 0), true);
  assert.equal(isSolid(lv, 6, 0), true);
  assert.equal(isSolid(lv, 0, -1), false);
  assert.equal(isSolid(lv, 0, 4), false);
});

test('시작 지점: 칸 아래쪽 가운데에 발이 닿는다', () => {
  const s = spawnPoint({ tx: 3, ty: 5 }, 12, 20);
  assert.equal(s.x, 3 * T + 2);
  assert.equal(s.y, 6 * T - 20);
});

test('낙사 판정: 맵 아래로 충분히 내려가면 true', () => {
  const lv = parseLevel(SMALL);
  assert.equal(isFallen(lv, { y: lv.pixelH }), false);
  assert.equal(isFallen(lv, { y: lv.pixelH + 2 * T + 1 }), true);
});

test('스테이지 1: 파싱되고 필수 요소와 개체가 있다', () => {
  const lv = parseLevel(STAGE1);
  assert.equal(lv.height, 17);
  assert.ok(lv.width >= 100);
  assert.ok(lv.checkpoints.length >= 2);
  assert.ok(lv.entities.filter((e) => e.type === 'walker').length >= 3);
  // 시작 칸 바로 아래는 땅이어야 한다
  assert.equal(isSolid(lv, lv.playerStart.tx, lv.playerStart.ty + 1), true);
});

test('스테이지 1: 구덩이 폭은 2칸 이하다(최대 점프 거리 안에 여유 있게)', () => {
  const lv = parseLevel(STAGE1);
  const bottom = lv.height - 1;
  let run = 0;
  let maxRun = 0;
  for (let x = 0; x < lv.width; x++) {
    run = isSolid(lv, x, bottom) ? 0 : run + 1;
    maxRun = Math.max(maxRun, run);
  }
  assert.ok(maxRun >= 1, '구덩이가 있어야 한다');
  assert.ok(maxRun <= 2, `가장 넓은 구덩이 ${maxRun}칸`);
});
