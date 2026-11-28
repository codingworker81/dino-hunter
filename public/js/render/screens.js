// 타이틀·메뉴·도움말·설정·일시정지 화면을 그린다(화면 좌표). 상태를 바꾸지 않는다.
import { CONFIG } from '../config.js?v=1.0.0';
import { menuRects } from '../logic/screens.js?v=1.0.0';
import { drawBackground } from './background.js?v=1.0.0';
import { drawSprite } from './sprites.js?v=1.0.0';
import { PLAYER, WALKER, BOSS, ITEMS } from './sprite-data.js?v=1.0.0';

const { w: VW, h: VH } = CONFIG.view;
const GROUND = VH - 40;

function text(ctx, s, x, y, size, color, align = 'center', bold = false) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillText(s, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
  ctx.textAlign = 'start';
}

// 메뉴 뒤 풍경: 숲이 천천히 흘러가고, 원시인이 걸어간다. 이따금 티라노가 뒤쫓는다
function scenery(ctx, time) {
  const cam = { x: time * 30, y: 0 };
  drawBackground(ctx, cam, GROUND, 'forest', time);
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(0, GROUND, VW, VH - GROUND);
  ctx.fillStyle = '#4f8f3a';
  ctx.fillRect(0, GROUND, VW, 4);
  const step = Math.floor(time * 8) % PLAYER.walk.length;
  drawSprite(ctx, PLAYER.walk[step], 300, GROUND, 1);
  drawSprite(ctx, WALKER.walk[Math.floor(time * 6) % 2], 360, GROUND, -1);
  drawSprite(ctx, Math.floor(time * 4) % 2 ? BOSS.step : BOSS.stand, 110, GROUND, 1);
}

function dim(ctx, a = 0.45) {
  ctx.fillStyle = `rgba(0,0,0,${a})`;
  ctx.fillRect(0, 0, VW, VH);
}

function logo(ctx, y, size) {
  text(ctx, '석기시대 시즌1', VW / 2, y, size, '#ffd23f', 'center', true);
  text(ctx, 'STONE AGE · SEASON 1', VW / 2, y + size * 0.75, Math.round(size * 0.4), '#fff');
}

function drawItemsList(ctx, screen, s, mctx) {
  menuRects(screen, mctx).forEach((r, i) => {
    const selected = i === s.index;
    ctx.fillStyle = selected ? 'rgba(255,210,63,0.9)' : 'rgba(0,0,0,0.45)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = selected ? '#fff' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    text(ctx, r.label, r.x + r.w / 2, r.y + r.h / 2 + 1, 12, selected ? '#24160c' : '#fff');
    if (selected) text(ctx, '▶', r.x - 12, r.y + r.h / 2 + 1, 10, '#ffd23f');
  });
}

// opts: { time, touch, version, highScore, mctx(메뉴 정보) }
export function drawScreen(ctx, s, opts) {
  const { time, touch, version, highScore, mctx } = opts;
  const confirmKey = touch ? '화면을 누르세요' : 'Space / Enter';

  if (s.screen === 'paused') {
    dim(ctx, 0.55);
    text(ctx, 'PAUSED', VW / 2, 70, 24, '#fff', 'center', true);
    drawItemsList(ctx, 'paused', s, mctx);
    text(ctx, touch ? '항목을 누르세요' : '↑↓ 선택  Space 결정  P 계속하기', VW / 2, VH - 30, 9, '#ddd');
    return;
  }

  scenery(ctx, time);

  if (s.screen === 'title') {
    dim(ctx, 0.25);
    logo(ctx, 70, 34);
    if (Math.floor(time * 2) % 2 === 0) text(ctx, `시작하려면 ${confirmKey}`, VW / 2, 150, 13, '#fff');
    text(ctx, `HI-SCORE ${String(highScore).padStart(6, '0')}`, VW / 2, 176, 11, '#ffd23f');
  } else if (s.screen === 'menu' || s.screen === 'settings') {
    dim(ctx, 0.4);
    logo(ctx, 44, 24);
    text(ctx, s.screen === 'settings' ? '설정' : '메뉴', VW / 2, 84, 11, '#fff');
    drawItemsList(ctx, s.screen, s, mctx);
    const hint = touch ? '항목을 누르세요' : '↑↓ 선택  Space 결정  Esc 뒤로';
    text(ctx, hint, VW / 2, VH - 16, 9, '#ddd');
  } else if (s.screen === 'help') {
    dim(ctx, 0.6);
    text(ctx, '도움말', VW / 2, 22, 16, '#ffd23f', 'center', true);
    const L = 70;
    const lines = touch
      ? ['◀ ▶ 이동    점프 버튼 점프(길게 누르면 높이)', '공격 버튼 몽둥이    II 일시정지']
      : ['←/→ 이동    Space 점프(길게 누르면 높이)', 'Z 몽둥이 공격    P·Esc 일시정지'];
    lines.forEach((l, i) => text(ctx, l, VW / 2, 48 + i * 16, 11, '#fff'));
    const items = [
      [ITEMS.meat, '고기: 하트 +1'],
      [ITEMS.bone, '뼈다귀: +100점'],
      [ITEMS.star, '별: +500점, 무기 +1단계'],
      [ITEMS.axe, '돌도끼: 무기 +1단계 (목숨을 잃으면 -1)'],
      [ITEMS.oneup, '원시인 얼굴: 목숨 +1'],
    ];
    items.forEach(([f, label], i) => {
      const y = 98 + i * 22;
      drawSprite(ctx, f, L + 8, y + 7, 1);
      text(ctx, label, L + 26, y, 11, '#fff', 'left');
    });
    text(ctx, '스테이지 끝 동굴에 닿으면 클리어. 화산 끝의 티라노를 쓰러뜨리세요!', VW / 2, 214, 10, '#ffd23f');
    text(ctx, `돌아가려면 ${confirmKey}`, VW / 2, VH - 18, 10, '#ddd');
  }

  // 버전 표시
  ctx.font = '8px sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('v' + version, VW - 4, VH - 3);
  ctx.textAlign = 'start';
}
