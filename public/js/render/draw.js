// 플레이어와 화면 고정 요소(HUD, 안내)를 그린다. 상태를 바꾸지 않는다.
import { CONFIG } from '../config.js?v=0.1.2';

// 플레이어: 사각형 + 눈 (월드 좌표)
export function drawPlayer(ctx, p) {
  const x = Math.round(p.x);
  const y = Math.round(p.y);
  ctx.fillStyle = '#c9803c';
  ctx.fillRect(x, y, p.w, p.h);
  ctx.fillStyle = '#fff';
  const ex = p.facing > 0 ? x + p.w - 5 : x + 1;
  ctx.fillRect(ex, y + 4, 4, 4);
  ctx.fillStyle = '#000';
  ctx.fillRect(ex + (p.facing > 0 ? 2 : 0), y + 5, 2, 2);
}

function centerText(ctx, text, y, size, color) {
  ctx.fillStyle = color;
  ctx.font = `${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(text, CONFIG.view.w / 2, y);
  ctx.textAlign = 'start';
}

// 화면 좌표로 그린다
export function drawHud(ctx, { paused, touch, status }) {
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#000';
  ctx.font = '10px sans-serif';
  ctx.fillText(touch ? '패드로 이동·점프' : '←/→ 이동   Space 점프   P 일시정지', 6, 6);

  if (status === 'clear') {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, CONFIG.view.w, CONFIG.view.h);
    centerText(ctx, 'STAGE CLEAR', CONFIG.view.h / 2 - 22, 28, '#ffd23f');
    centerText(ctx, touch ? '점프 버튼으로 다시 시작' : 'Space로 다시 시작', CONFIG.view.h / 2 + 14, 12, '#fff');
  } else if (paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, CONFIG.view.w, CONFIG.view.h);
    centerText(ctx, 'PAUSED', CONFIG.view.h / 2 - 10, 20, '#fff');
  }
}
