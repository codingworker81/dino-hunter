import assert from 'node:assert/strict';
import { createGame, updateGame } from '../public/js/logic/game.js';
import { createItem, applyItem } from '../public/js/logic/item.js';
import { CONFIG } from '../public/js/config.js';

const test = globalThis.__dinoTest;
const T = CONFIG.tile;
const dt = CONFIG.step;
const NONE = { left: false, right: false, jump: false, attack: false };

const state = (hp = 1, lives = 3) => {
  const s = { hp, lives, score: 0 };
  s.add = (p) => (s.score += p);
  return s;
};
const use = (s, type) => applyItem(s, createItem(type, { tx: 0, ty: 0 }), s.add);

test('고기: 체력 +1, 최대 3을 넘지 않는다', () => {
  const s = state(1);
  use(s, 'meat');
  assert.equal(s.hp, 2);
  use(s, 'meat');
  use(s, 'meat');
  assert.equal(s.hp, CONFIG.health.max);
});

test('뼈다귀 +100, 별 +500', () => {
  const s = state();
  use(s, 'bone');
  assert.equal(s.score, 100);
  use(s, 'star');
  assert.equal(s.score, 600);
});

test('1UP: 목숨 +1, 상한을 넘지 않는다', () => {
  const s = state(3, 3);
  use(s, 'oneup');
  assert.equal(s.lives, 4);
  s.lives = CONFIG.maxLives;
  use(s, 'oneup');
  assert.equal(s.lives, CONFIG.maxLives);
});

// 바닥 위 P=1열, o=4열, m=6열, *=8열, U=10열
const ROWS = [
  '..............',
  '.P..o.m.*.U.G.',
  '##############',
];

test('게임: 닿으면 한 번만 먹고 사라진다', () => {
  const g = createGame(ROWS);
  g.hp = 2;
  const at = (tx) => {
    g.player.x = tx * T + 2;
    g.player.y = 2 * T - g.player.h;
    updateGame(g, NONE, dt);
  };
  at(4);
  assert.equal(g.score.value, 100);
  at(4);
  assert.equal(g.score.value, 100, '두 번 먹지 않는다');
  at(6);
  assert.equal(g.hp, 3);
  at(8);
  assert.equal(g.score.value, 600);
  at(10);
  assert.equal(g.lives, CONFIG.lives + 1);
  assert.ok(g.items.every((i) => i.taken));
});

test('게임: 목숨을 잃어도 먹은 아이템은 다시 나오지 않고, 게임오버 후 새 게임에서는 다시 나온다', () => {
  const g = createGame(ROWS);
  g.player.x = 4 * T + 2;
  g.player.y = 2 * T - g.player.h;
  updateGame(g, NONE, dt);
  assert.equal(g.items[0].taken, true);
  g.player.y = 9999;
  updateGame(g, NONE, dt);
  assert.equal(g.lives, CONFIG.lives - 1);
  assert.equal(g.items[0].taken, true);
  g.lives = 1;
  g.player.y = 9999;
  updateGame(g, NONE, dt);
  assert.equal(g.status, 'gameover');
  updateGame(g, { ...NONE, jump: true }, dt);
  assert.equal(g.items[0].taken, false);
});
