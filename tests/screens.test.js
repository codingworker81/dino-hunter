import assert from 'node:assert/strict';
import {
  createScreens,
  screenInput,
  screenTap,
  autoPause,
  toTitle,
  menuItems,
  menuRects,
} from '../public/js/logic/screens.js';
import { createGame, updateGame } from '../public/js/logic/game.js';
import { CONFIG } from '../public/js/config.js';

const test = globalThis.__dinoTest;
const CONFIRM = { confirm: true };
const BACK = { back: true };
const NEXT = { next: true };
const PREV = { prev: true };
const ctx = { hasProgress: false, progressStage: 0, muted: false };

test('화면: 타이틀에서 확인하면 메뉴, 뒤로 가면 타이틀', () => {
  const s = createScreens();
  assert.equal(s.screen, 'title');
  screenInput(s, CONFIRM, ctx);
  assert.equal(s.screen, 'menu');
  screenInput(s, BACK, ctx);
  assert.equal(s.screen, 'title');
});

test('화면: 메뉴 → 처음부터 시작 → 게임(start 명령)', () => {
  const s = createScreens();
  screenInput(s, CONFIRM, ctx);
  assert.equal(screenInput(s, CONFIRM, ctx), 'start');
  assert.equal(s.screen, 'game');
});

test('화면: 이어하기는 진행 기록이 있을 때만 보이고 continue 명령을 낸다', () => {
  assert.equal(menuItems('menu', ctx).some((i) => i.id === 'continue'), false);
  const c2 = { ...ctx, hasProgress: true, progressStage: 1 };
  const items = menuItems('menu', c2);
  assert.equal(items[1].id, 'continue');
  assert.match(items[1].label, /스테이지 2/);
  const s = createScreens();
  screenInput(s, CONFIRM, c2);
  screenInput(s, NEXT, c2);
  assert.equal(screenInput(s, CONFIRM, c2), 'continue');
  assert.equal(s.screen, 'game');
});

test('화면: 메뉴 선택은 위아래로 움직이고 끝에서 돌아간다', () => {
  const s = createScreens();
  screenInput(s, CONFIRM, ctx);
  const n = menuItems('menu', ctx).length;
  screenInput(s, PREV, ctx);
  assert.equal(s.index, n - 1);
  screenInput(s, NEXT, ctx);
  assert.equal(s.index, 0);
});

test('화면: 도움말에 갔다가 확인이나 뒤로로 메뉴에 돌아온다', () => {
  const s = createScreens();
  screenInput(s, CONFIRM, ctx);
  screenInput(s, NEXT, ctx); // 도움말
  screenInput(s, CONFIRM, ctx);
  assert.equal(s.screen, 'help');
  screenInput(s, CONFIRM, ctx);
  assert.equal(s.screen, 'menu');
});

test('화면: 설정에서 소리 항목을 고르면 toggleSound, 돌아가기는 메뉴의 설정 항목으로', () => {
  const s = createScreens();
  screenInput(s, CONFIRM, ctx);
  screenInput(s, PREV, ctx); // 설정(마지막)
  screenInput(s, CONFIRM, ctx);
  assert.equal(s.screen, 'settings');
  assert.equal(screenInput(s, CONFIRM, ctx), 'toggleSound');
  assert.equal(s.screen, 'settings');
  assert.match(menuItems('settings', { muted: true })[0].label, /꺼짐/);
  screenInput(s, PREV, ctx); // 맨 아래 '돌아가기'
  screenInput(s, CONFIRM, ctx);
  assert.equal(s.screen, 'menu');
  assert.equal(menuItems('menu', ctx)[s.index].id, 'settings');
});

test('화면: 게임 중 일시정지 → 계속하기 / 타이틀로', () => {
  const s = createScreens();
  s.screen = 'game';
  assert.equal(screenInput(s, BACK, ctx), 'pause');
  assert.equal(s.screen, 'paused');
  assert.equal(screenInput(s, CONFIRM, ctx), 'resume');
  assert.equal(s.screen, 'game');
  screenInput(s, BACK, ctx);
  assert.equal(screenInput(s, BACK, ctx), 'resume', '일시정지 중 다시 일시정지 키는 계속하기');
  screenInput(s, BACK, ctx);
  screenInput(s, NEXT, ctx);
  assert.equal(screenInput(s, CONFIRM, ctx), 'quit');
  assert.equal(s.screen, 'title');
});

test('화면: 게임 중 점프·공격 입력은 화면을 바꾸지 않는다', () => {
  const s = createScreens();
  s.screen = 'game';
  assert.equal(screenInput(s, { confirm: true, next: true, prev: true }, ctx), null);
  assert.equal(s.screen, 'game');
});

test('화면: 백그라운드로 가면 게임 중일 때만 자동 일시정지', () => {
  const s = createScreens();
  assert.equal(autoPause(s), false);
  assert.equal(s.screen, 'title');
  s.screen = 'game';
  assert.equal(autoPause(s), true);
  assert.equal(s.screen, 'paused');
  toTitle(s);
  assert.equal(s.screen, 'title');
});

test('화면: 메뉴 항목을 누르면(터치) 그 항목이 실행된다', () => {
  const s = createScreens();
  screenTap(s, 10, 10, ctx); // 타이틀은 아무 곳이나
  assert.equal(s.screen, 'menu');
  const rects = menuRects('menu', ctx);
  const help = rects.find((r) => r.id === 'help');
  assert.equal(screenTap(s, help.x + 5, help.y + 5, ctx), null);
  assert.equal(s.screen, 'help');
  screenTap(s, 0, 0, ctx);
  assert.equal(s.screen, 'menu');
  assert.equal(screenTap(s, 1, 1, ctx), null, '항목 밖은 무시');
  assert.equal(s.screen, 'menu');
  const start = rects.find((r) => r.id === 'start');
  assert.equal(screenTap(s, start.x + start.w - 1, start.y + start.h - 1, ctx), 'start');
});

test('화면: 메뉴 항목은 화면 안에 겹치지 않게 놓인다', () => {
  for (const scr of ['menu', 'settings', 'paused']) {
    const rects = menuRects(scr, { ...ctx, hasProgress: true });
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= CONFIG.view.w && r.y + r.h <= CONFIG.view.h, scr);
      if (i > 0) assert.ok(r.y >= rects[i - 1].y + rects[i - 1].h, scr);
    }
  }
});

// ---- 효과음 이벤트 ----
const NONE = { left: false, right: false, jump: false, attack: false };
const ROWS = ['..........', '.P..o...G.', '##########'];

test('이벤트: 점프·공격·아이템·피격·목숨 감소를 events에 남긴다', () => {
  const g = createGame(ROWS);
  updateGame(g, { ...NONE, jump: true }, CONFIG.step);
  assert.ok(g.events.includes('jump'));
  g.events.length = 0;
  updateGame(g, { ...NONE, attack: true }, CONFIG.step);
  assert.ok(g.events.includes('swing'));
  g.events.length = 0;
  g.player.x = 4 * 16 + 2;
  g.player.y = 2 * 16 - g.player.h;
  updateGame(g, NONE, CONFIG.step);
  assert.ok(g.events.includes('item'));
  g.events.length = 0;
  g.player.y = 9999;
  updateGame(g, NONE, CONFIG.step);
  assert.ok(g.events.includes('lose'));
});

test('설정: 패드 크기·진하기·진단 표시 항목이 각각 명령을 낸다', () => {
  const s = { screen: 'settings', index: 0 };
  const c = { ...ctx, padSize: 2, padOpacity: 0, diagnostics: true };
  const items = menuItems('settings', c);
  assert.deepEqual(items.map((i) => i.id), ['sound', 'padSize', 'padOpacity', 'diag', 'back']);
  assert.match(items[1].label, /크게/);
  assert.match(items[2].label, /연하게/);
  assert.match(items[3].label, /켬/);
  const cmds = [];
  for (let i = 1; i <= 3; i++) {
    s.index = i;
    cmds.push(screenInput(s, CONFIRM, c));
  }
  assert.deepEqual(cmds, ['cycleSize', 'cycleOpacity', 'toggleDiag']);
  assert.equal(s.screen, 'settings', '설정을 바꿔도 설정 화면에 머문다');
});