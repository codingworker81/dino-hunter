// 화면 상태 전이. DOM과 Canvas를 쓰지 않는다.
//
//   title ──확인──▶ menu ──시작하기·이어하기──▶ game ──일시정지──▶ paused
//                   │  ├─도움말──▶ help ──▶ menu            ◀──계속하기──┘
//                   │  └─설정────▶ settings ──▶ menu          paused ──타이틀로──▶ title
//                   └─뒤로──▶ title                           game(게임오버·엔딩 후 확인) ──▶ title
//
// act(이번 프레임에 새로 눌린 동작): { prev, next, confirm, back }
// 결과로 main이 처리할 명령을 돌려준다:
//   'start' | 'continue' | 'pause' | 'resume' | 'quit' | 'toggleSound' | 'cycleSize' | 'cycleOpacity' | 'toggleDiag' | null
import { CONFIG } from '../config.js?v=1.0.0';

// 메뉴 항목. ctx: { hasProgress, muted, progressStage, padSize, padOpacity, diagnostics }
export function menuItems(screen, ctx = {}) {
  switch (screen) {
    case 'menu':
      return [
        { id: 'start', label: '처음부터 시작' },
        ...(ctx.hasProgress ? [{ id: 'continue', label: `이어하기 (스테이지 ${ctx.progressStage + 1})` }] : []),
        { id: 'help', label: '도움말' },
        { id: 'settings', label: '설정' },
      ];
    case 'settings':
      return [
        { id: 'sound', label: `소리: ${ctx.muted ? '꺼짐' : '켜짐'}` },
        { id: 'padSize', label: `터치 패드 크기: ${CONFIG.ui.padSizes[ctx.padSize ?? 1].label}` },
        { id: 'padOpacity', label: `터치 패드 진하기: ${CONFIG.ui.padOpacities[ctx.padOpacity ?? 1].label}` },
        { id: 'diag', label: `진단 표시: ${ctx.diagnostics ? '켬' : '끔'}` },
        { id: 'back', label: '돌아가기' },
      ];
    case 'paused':
      return [
        { id: 'resume', label: '계속하기' },
        { id: 'quit', label: '타이틀로' },
      ];
    default:
      return [];
  }
}

export function createScreens() {
  return { screen: 'title', index: 0 };
}

function go(s, screen) {
  s.screen = screen;
  s.index = 0;
}

// 선택한 항목을 실행한다
function choose(s, item, ctx) {
  switch (item.id) {
    case 'start':
      go(s, 'game');
      return 'start';
    case 'continue':
      go(s, 'game');
      return 'continue';
    case 'help':
      go(s, 'help');
      return null;
    case 'settings':
      go(s, 'settings');
      return null;
    case 'sound':
      return 'toggleSound';
    case 'padSize':
      return 'cycleSize';
    case 'padOpacity':
      return 'cycleOpacity';
    case 'diag':
      return 'toggleDiag';
    case 'back':
      go(s, 'menu');
      s.index = menuItems('menu', ctx).length - 1; // 설정 항목 쪽으로 돌아간다
      return null;
    case 'resume':
      go(s, 'game');
      return 'resume';
    case 'quit':
      go(s, 'title');
      return 'quit';
    default:
      return null;
  }
}

export function screenInput(s, act, ctx = {}) {
  const items = menuItems(s.screen, ctx);
  switch (s.screen) {
    case 'title':
      if (act.confirm) go(s, 'menu');
      return null;
    case 'help':
      if (act.confirm || act.back) go(s, 'menu');
      return null;
    case 'game':
      if (act.back) {
        go(s, 'paused');
        return 'pause';
      }
      return null;
    default:
      break;
  }
  // 목록 메뉴(menu, settings, paused)
  if (act.prev) s.index = (s.index - 1 + items.length) % items.length;
  if (act.next) s.index = (s.index + 1) % items.length;
  if (s.index >= items.length) s.index = items.length - 1;
  if (act.back) {
    if (s.screen === 'paused') {
      go(s, 'game');
      return 'resume';
    }
    go(s, s.screen === 'settings' ? 'menu' : 'title');
    return null;
  }
  if (act.confirm) return choose(s, items[s.index], ctx);
  return null;
}

// 앱이 백그라운드로 가면 게임 중일 때만 일시정지한다
export function autoPause(s) {
  if (s.screen !== 'game') return false;
  go(s, 'paused');
  return true;
}

// 게임이 끝난 뒤(게임오버·엔딩) 확인을 누르면 타이틀로
export function toTitle(s) {
  go(s, 'title');
}

// ---- 터치·클릭용 배치(논리 좌표) ----
export const MENU_LAYOUT = { w: 200, h: 24, gap: 6, top: 112 };

export function menuRects(screen, ctx = {}) {
  const L = MENU_LAYOUT;
  const items = menuItems(screen, ctx);
  const x = (CONFIG.view.w - L.w) / 2;
  // 항목이 많으면 아래 안내 문구(22px)와 겹치지 않게 위로 올린다
  const top = Math.min(L.top, CONFIG.view.h - 22 - items.length * (L.h + L.gap));
  return items.map((item, i) => ({ ...item, x, y: top + i * (L.h + L.gap), w: L.w, h: L.h }));
}

// (x, y)를 눌렀을 때. 항목 위면 그 항목을 고르고 실행한다. 타이틀·도움말은 어디를 눌러도 다음으로.
export function screenTap(s, x, y, ctx = {}) {
  if (s.screen === 'title' || s.screen === 'help') return screenInput(s, { confirm: true }, ctx);
  const rects = menuRects(s.screen, ctx);
  const i = rects.findIndex((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  if (i < 0) return null;
  s.index = i;
  return choose(s, rects[i], ctx);
}
