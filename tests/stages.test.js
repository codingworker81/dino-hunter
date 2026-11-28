import assert from 'node:assert/strict';
import { STAGES } from '../public/js/levels/index.js';
import { parseLevel, isSolid, tileAt } from '../public/js/logic/level.js';
import { createGame, updateGame, nextStage } from '../public/js/logic/game.js';
import { spawnPoint } from '../public/js/logic/level.js';
import { CONFIG } from '../public/js/config.js';

const test = globalThis.__dinoTest;
const T = CONFIG.tile;
const dt = CONFIG.step;
const NONE = { left: false, right: false, jump: false, attack: false };

// ---- 스테이지 데이터 ----
test('스테이지: 3개이고 모두 파싱되며 테마가 다르다', () => {
  assert.equal(STAGES.length, 3);
  const themes = new Set(STAGES.map((s) => s.theme));
  assert.equal(themes.size, 3);
  for (const s of STAGES) {
    const lv = parseLevel(s.rows);
    assert.equal(lv.height, 17, s.name);
    assert.ok(lv.checkpoints.length >= 2, s.name);
  }
});

test('스테이지 2·3: 각 스테이지의 함정과 적이 들어 있다', () => {
  const count = (lv, ch) => lv.tiles.flat().filter((t) => t === ch).length;
  const type = (lv, t) => lv.entities.filter((e) => e.type === t).length;
  const s2 = parseLevel(STAGES[1].rows);
  assert.ok(type(s2, 'pterodactyl') >= 2 && count(s2, '^') > 0 && count(s2, '=') > 0, '동굴: 익룡, 가시, 무너지는 바닥');
  const s3 = parseLevel(STAGES[2].rows);
  assert.ok(type(s3, 'rock') >= 1 && count(s3, '~') > 0, '화산: 바위, 용암');
  assert.ok(s3.bossStart, '화산: 보스전 시작 지점 T');
  for (const lv of [s2, s3]) {
    for (const t of ['meat', 'bone', 'star', 'oneup']) assert.ok(type(lv, t) >= 1, t);
  }
});

// 바닥 줄(맨 아래 3줄의 첫 줄)에서 발 디딜 곳이 없는 구간(구덩이·용암)의 폭
function gaps(lv) {
  const row = lv.height - 3;
  const out = [];
  let run = 0;
  for (let x = 0; x <= lv.width; x++) {
    if (x < lv.width && !isSolid(lv, x, row)) run++;
    else if (run) {
      out.push(run);
      run = 0;
    }
  }
  return out;
}

test('스테이지: 바닥의 구덩이·용암은 2칸 이하, 무너지는 다리는 6칸 이하', () => {
  for (const s of STAGES) {
    const lv = parseLevel(s.rows);
    const g = gaps(lv);
    assert.ok(Math.max(0, ...g) <= 2, `${s.name}: 구덩이 ${g}`);
    let run = 0;
    let maxBridge = 0;
    for (let x = 0; x < lv.width; x++) {
      run = tileAt(lv, x, lv.height - 3) === '=' ? run + 1 : 0;
      maxBridge = Math.max(maxBridge, run);
    }
    assert.ok(maxBridge <= 6, `${s.name}: 다리 ${maxBridge}칸`);
  }
});

test('스테이지: 가시는 한 번에 2칸 이하로 놓여 있다', () => {
  for (const s of STAGES) {
    for (const row of s.rows) {
      for (const m of row.matchAll(/\^+/g)) assert.ok(m[0].length <= 2, s.name);
    }
  }
});

// 대략적인 도달 가능성 검사: 설 수 있는 칸 사이를 점프로 오갈 수 있는지 BFS로 본다.
// 최대 점프 높이 약 57px(3칸)과 가로 거리를 기준으로, 오를 때는 높이에 따라 가로 거리를 줄인다.
function standable(lv, tx, ty) {
  const t = tileAt(lv, tx, ty);
  return (
    !isSolid(lv, tx, ty) &&
    t !== '^' &&
    t !== '~' &&
    !isSolid(lv, tx, ty - 1) &&
    isSolid(lv, tx, ty + 1)
  );
}

function reachableCells(lv) {
  const cells = [];
  for (let ty = 0; ty < lv.height; ty++) for (let tx = 0; tx < lv.width; tx++) if (standable(lv, tx, ty)) cells.push([tx, ty]);
  const key = (c) => c[0] + ',' + c[1];
  const start = [lv.playerStart.tx, lv.playerStart.ty];
  const seen = new Set([key(start)]);
  const queue = [start];
  const maxDx = { 0: 4, 1: 4, 2: 4, 3: 3 };
  while (queue.length) {
    const [ax, ay] = queue.shift();
    for (const c of cells) {
      if (seen.has(key(c))) continue;
      const rise = ay - c[1];
      const dx = Math.abs(c[0] - ax);
      const ok = rise > 3 ? false : rise >= 0 ? dx <= maxDx[rise] : dx <= 5;
      if (ok) {
        seen.add(key(c));
        queue.push(c);
      }
    }
  }
  return seen;
}

test('스테이지: 시작 지점에서 골(보스 스테이지는 아레나 입구), 체크포인트, 모든 아이템까지 갈 수 있다(점프 기준 대략 검사)', () => {
  for (const s of STAGES) {
    const lv = parseLevel(s.rows);
    const seen = reachableCells(lv);
    // 대상 칸 바로 아래 0~3칸 안에 도달 가능한 칸이 있으면 닿을 수 있다고 본다
    const canTouch = (tx, ty) => [0, 1, 2, 3].some((d) => seen.has(tx + ',' + (ty + d)));
    const g = lv.goal;
    if (g) assert.ok(canTouch(g.x / T, g.y / T + g.h / T - 1), `${s.name}: 골`);
    else assert.ok(canTouch(lv.bossStart.tx, lv.bossStart.ty), `${s.name}: 보스 아레나 입구`);
    for (const cp of lv.checkpoints) assert.ok(canTouch(cp.tx, cp.ty), `${s.name}: 체크포인트 ${cp.tx}`);
    for (const e of lv.entities.filter((x) => ['meat', 'bone', 'star', 'oneup', 'axe'].includes(x.type))) {
      assert.ok(canTouch(e.tx, e.ty), `${s.name}: ${e.type} (${e.tx}, ${e.ty})`);
    }
  }
});

// ---- 스테이지 진행 ----
function finish(g) {
  const p = g.player;
  const goal = g.level.goal;
  p.x = goal.x;
  p.y = goal.y + goal.h - p.h;
  p.vx = 0;
  p.vy = 0;
  updateGame(g, NONE, dt);
}

test('클리어: 남은 시간 × 10점 보너스가 더해진다', () => {
  const g = createGame(STAGES);
  g.time = 42.3;
  finish(g);
  assert.equal(g.status, 'clear');
  assert.equal(g.timeBonus, 43 * CONFIG.timeBonusPerSec);
  assert.equal(g.score.value, 430);
});

test('스테이지 전환: 점프로 다음 스테이지, 점수·목숨·체력은 유지되고 시간은 새로 채워진다', () => {
  const g = createGame(STAGES);
  finish(g);
  g.lives = 2;
  g.hp = 1;
  const score = g.score.value;
  updateGame(g, { ...NONE, jump: true }, dt);
  assert.equal(g.status, 'playing');
  assert.equal(g.stageIndex, 1);
  assert.equal(g.theme, 'cave');
  assert.equal(g.time, CONFIG.stageTime[1]);
  assert.equal(g.score.value, score);
  assert.equal(g.lives, 2);
  assert.equal(g.hp, 1);
  const s = spawnPoint(g.level.playerStart, g.player.w, g.player.h);
  assert.equal(g.player.x, s.x);
});

test('스테이지 3: 골이 없고 보스 아레나(화면 한 폭)로 끝난다', () => {
  const lv = parseLevel(STAGES[2].rows);
  assert.equal(lv.goal, null);
  assert.ok(lv.bossStart);
  assert.equal(lv.pixelW - lv.bossStart.tx * T, CONFIG.view.w);
});

test('전체 클리어: 골로 끝나는 마지막 스테이지 다음은 ALL CLEAR, 그다음 점프는 스테이지 1부터', () => {
  const g = createGame(STAGES.slice(0, 2), 1);
  assert.equal(g.theme, 'cave');
  finish(g);
  nextStage(g);
  assert.equal(g.status, 'allclear');
  updateGame(g, NONE, dt);
  updateGame(g, { ...NONE, jump: true }, dt);
  assert.equal(g.status, 'playing');
  assert.equal(g.stageIndex, 0);
  assert.equal(g.score.value, 0);
  assert.equal(g.lives, CONFIG.lives);
});