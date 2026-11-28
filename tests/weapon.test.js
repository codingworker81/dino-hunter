import assert from 'node:assert/strict';
import { createGame, updateGame, loseLife, nextStage } from '../public/js/logic/game.js';
import { createPlayer, updatePlayer, attackBox, weaponOf } from '../public/js/logic/player.js';
import { createItem, applyItem } from '../public/js/logic/item.js';
import { createBoss, hitBoss } from '../public/js/logic/boss.js';
import { parseLevel } from '../public/js/logic/level.js';
import { playerFrame } from '../public/js/render/animation.js';
import { CONFIG } from '../public/js/config.js';
import { makeLevel, GROUND_TOP } from './_helpers.js';

const test = globalThis.__dinoTest;
const T = CONFIG.tile;
const dt = CONFIG.step;
const W = CONFIG.weapons;
const NONE = { left: false, right: false, jump: false, attack: false };

const state = (weapon = 0) => {
  const s = { hp: 3, lives: 3, weapon, score: 0 };
  s.add = (p) => (s.score += p);
  return s;
};
const use = (s, type) => applyItem(s, createItem(type, { tx: 0, ty: 0 }), s.add);

test('무기: 3단계이고 단계가 오를수록 사거리가 길고 쿨다운은 같거나 짧다', () => {
  assert.equal(W.length, 3);
  for (let i = 1; i < W.length; i++) {
    assert.ok(W[i].reach > W[i - 1].reach, W[i].name);
    assert.ok(W[i].cooldown <= W[i - 1].cooldown, W[i].name);
    assert.ok(W[i].bossDamage >= W[i - 1].bossDamage, W[i].name);
  }
  assert.equal(W[2].bossDamage, 2);
});

test('돌도끼(W): 무기 한 단계 업그레이드, 최고 단계에서는 점수를 준다', () => {
  const s = state(0);
  use(s, 'axe');
  assert.equal(s.weapon, 1);
  use(s, 'axe');
  assert.equal(s.weapon, 2);
  use(s, 'axe');
  assert.equal(s.weapon, 2, '최고 단계를 넘지 않는다');
  assert.equal(s.score, CONFIG.items.axeMaxScore);
});

test('별: 점수 +500과 함께 무기도 한 단계 오른다', () => {
  const s = state(0);
  use(s, 'star');
  assert.equal(s.weapon, 1);
  assert.equal(s.score, CONFIG.items.star);
  s.weapon = 2;
  use(s, 'star');
  assert.equal(s.weapon, 2);
  assert.equal(s.score, CONFIG.items.star * 2, '최고 단계에서도 별 점수는 받는다');
});

test('레벨 파싱: W는 돌도끼 아이템이다', () => {
  const lv = parseLevel(['P.W.G', '#####']);
  assert.deepEqual(lv.entities, [{ type: 'axe', tx: 2, ty: 0 }]);
});

test('공격: 무기 단계에 따라 히트박스 폭과 쿨다운이 달라진다', () => {
  const level = makeLevel();
  for (let w = 0; w < W.length; w++) {
    const p = createPlayer(100, GROUND_TOP - CONFIG.player.h);
    p.weapon = w;
    assert.deepEqual(weaponOf(p), W[w]); // 모듈이 ?v= 경로로 따로 로드되므로 값으로 비교
    updatePlayer(p, { ...NONE, attack: true }, dt, level);
    assert.equal(attackBox(p).w, W[w].reach);
    assert.ok(Math.abs(p.attackCooldown - W[w].cooldown) < 1e-9);
  }
});

test('보스: 불 몽둥이(3단계)는 한 번에 2씩 깎는다', () => {
  const rows = Array.from({ length: 17 }, () => '.'.repeat(30));
  rows[13] = 'T' + '.'.repeat(29);
  rows[12] = '.P' + '.'.repeat(28);
  for (let r = 14; r < 17; r++) rows[r] = '#'.repeat(30);
  const lv = parseLevel(rows);
  const b = createBoss({ x: 0, w: lv.pixelW, floorY: 14 * T });
  b.state = 'idle';
  hitBoss(b, W[2].bossDamage);
  assert.equal(b.hp, CONFIG.boss.hp - 2);
});

// 바닥 위 P=1열, W=4열, *=8열
const ROWS = [
  '..............',
  '.P..W...*...G.',
  '##############',
];

function touch(g, tx) {
  g.player.x = tx * T + 2;
  g.player.y = 2 * T - g.player.h;
  updateGame(g, NONE, dt);
}

test('게임: 아이템을 먹으면 무기가 오르고 플레이어와 알림에 반영된다', () => {
  const g = createGame(ROWS);
  assert.equal(g.weapon, 0);
  touch(g, 4);
  assert.equal(g.weapon, 1);
  assert.equal(g.player.weapon, 1);
  assert.equal(g.notice.text, W[1].name);
  touch(g, 8);
  assert.equal(g.weapon, 2);
  assert.equal(g.player.weapon, 2);
  assert.equal(g.notice.text, W[2].name);
  for (let i = 0; i < Math.round((CONFIG.items.noticeTime + 0.1) / dt); i++) updateGame(g, NONE, dt);
  assert.equal(g.notice, null, '알림은 잠시 뒤 사라진다');
});

test('게임: 목숨을 잃으면 무기가 한 단계 내려가고, 1단계 아래로는 내려가지 않는다', () => {
  const g = createGame(ROWS);
  g.weapon = 2;
  g.player.weapon = 2;
  loseLife(g);
  assert.equal(g.weapon, 1);
  assert.equal(g.player.weapon, 1);
  loseLife(g);
  assert.equal(g.weapon, 0);
  g.lives = 5;
  loseLife(g);
  assert.equal(g.weapon, 0);
});

test('게임: 무기는 다음 스테이지에도 유지되고, 게임오버 후 새 게임에서는 1단계부터', () => {
  const g = createGame([{ rows: ROWS, theme: 'forest' }, { rows: ROWS, theme: 'cave' }]);
  touch(g, 4);
  g.player.x = 12 * T + 2;
  updateGame(g, NONE, dt);
  assert.equal(g.status, 'clear');
  nextStage(g);
  assert.equal(g.stageIndex, 1);
  assert.equal(g.weapon, 1);
  assert.equal(g.player.weapon, 1);
  g.lives = 1;
  loseLife(g);
  assert.equal(g.status, 'gameover');
  updateGame(g, NONE, dt);
  updateGame(g, { ...NONE, jump: true }, dt);
  assert.equal(g.weapon, 0);
  assert.equal(g.player.weapon, 0);
});

test('애니메이션: 무기 단계에 맞는 몽둥이 프레임을 고른다', () => {
  const p = createPlayer(0, 0);
  const names = [0, 1, 2].map((w) => {
    p.weapon = w;
    return playerFrame(p, { time: 1 }).name;
  });
  assert.deepEqual(names, ['player.idle', 'playerAxe.idle', 'playerFire.idle']);
});

test('스테이지: 각 스테이지에 돌도끼가 1개씩 있다', async () => {
  const { STAGES } = await import('../public/js/levels/index.js');
  for (const s of STAGES) {
    const lv = parseLevel(s.rows);
    assert.equal(lv.entities.filter((e) => e.type === 'axe').length, 1, s.name);
  }
});