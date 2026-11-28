import assert from 'node:assert/strict';
import { PALETTE, PLAYER, WALKER, PTERODACTYL, allFrames, compose } from '../public/js/render/sprite-data.js';
import { playerFrame, walkerFrame, pterodactylFrame } from '../public/js/render/animation.js';
import { createPlayer } from '../public/js/logic/player.js';
import { createEnemy } from '../public/js/logic/enemy.js';
import { CONFIG } from '../public/js/config.js';

const test = globalThis.__dinoTest;

test('스프라이트: 팔레트 색은 #rrggbb이고 "." 은 쓰지 않는다', () => {
  for (const [k, v] of Object.entries(PALETTE)) {
    assert.equal(k.length, 1, k);
    assert.notEqual(k, '.');
    assert.match(v, /^#[0-9a-f]{6}$/i, k);
  }
});

test('스프라이트: 모든 프레임은 크기가 맞고 팔레트에 있는 글자만 쓴다', () => {
  const frames = allFrames();
  assert.ok(frames.length >= 10);
  for (const [name, f] of frames) {
    assert.equal(f.rows.length, f.h, name);
    assert.ok(f.ax >= 0 && f.ax < f.w, `${name} ax`);
    for (const row of f.rows) {
      assert.equal(row.length, f.w, name);
      for (const ch of row) assert.ok(ch === '.' || PALETTE[ch], `${name}: '${ch}'`);
    }
    assert.ok(f.rows.some((r) => /[^.]/.test(r)), `${name}이(가) 비어 있다`);
    if (!name.startsWith('ptero')) assert.ok(/[^.]/.test(f.rows[f.h - 1]), `${name}: 맨 아래 줄(발)이 비어 있다`);
    assert.equal(f.name, name);
  }
});

test('스프라이트: 필요한 프레임이 모두 있다', () => {
  for (const k of ['idle', 'blink', 'jump', 'fall', 'hurt', 'attackRaise', 'attackSwing']) assert.ok(PLAYER[k], k);
  assert.ok(PLAYER.walk.length >= 2);
  assert.ok(WALKER.walk.length >= 2);
  assert.equal(PTERODACTYL.fly.length, 2);
});

test('compose: 투명 칸은 아래를 가리지 않고 범위 밖은 잘린다', () => {
  const f = compose(3, 2, 1, [
    [['aaa', 'aaa'], 0, 0],
    [['.b', 'bbbb'], 0, 0],
    [['c'], 5, 5],
  ]);
  assert.deepEqual(f.rows, ['aba', 'bbb']);
});

// ---- 프레임 선택 ----
const p0 = () => createPlayer(100, 100);
// animation.js는 ?v= 경로로 sprite-data.js를 따로 불러오므로 객체 대신 이름으로 비교한다
const nm = (f) => f.name;

test('애니메이션: 서 있으면 idle, 잠깐씩 눈을 깜빡인다', () => {
  const p = p0();
  assert.equal(nm(playerFrame(p, { time: 1 })), 'player.idle');
  assert.equal(nm(playerFrame(p, { time: 3.05 })), 'player.blink');
});

test('애니메이션: 걸으면 이동 거리에 따라 걷기 프레임이 바뀐다', () => {
  const p = p0();
  p.vx = 100;
  const seen = new Set();
  for (let x = 0; x < 40; x++) {
    p.x = x;
    seen.add(nm(playerFrame(p)));
  }
  assert.ok(seen.size >= 3);
  for (const f of seen) assert.match(f, /^player\.walk\d$/);
});

test('애니메이션: 공중에서는 오를 때 jump, 내려올 때 fall', () => {
  const p = p0();
  p.onGround = false;
  p.vy = -100;
  assert.equal(nm(playerFrame(p)), 'player.jump');
  p.vy = 100;
  assert.equal(nm(playerFrame(p)), 'player.fall');
});

test('애니메이션: 공격은 들어 올림 → 휘두름 순서이고, 넉백이 가장 우선이다', () => {
  const p = p0();
  p.attackTimer = CONFIG.attack.duration;
  assert.equal(nm(playerFrame(p)), 'player.attackRaise');
  p.attackTimer = CONFIG.attack.duration * 0.3;
  assert.equal(nm(playerFrame(p)), 'player.attackSwing');
  assert.equal(nm(playerFrame(p, { hurt: true })), 'player.hurt');
});

test('애니메이션: 공룡은 걸으며, 익룡은 날갯짓하며 프레임이 바뀐다', () => {
  const w = createEnemy('walker', { tx: 3, ty: 3 });
  const ws = new Set();
  for (let x = 0; x < 16; x++) {
    w.x = x;
    ws.add(nm(walkerFrame(w)));
  }
  assert.equal(ws.size, WALKER.walk.length);
  const e = createEnemy('pterodactyl', { tx: 3, ty: 3 });
  const ps = new Set();
  for (let i = 0; i < 30; i++) {
    e.t = i / 60;
    ps.add(nm(pterodactylFrame(e)));
  }
  assert.equal(ps.size, 2);
});
