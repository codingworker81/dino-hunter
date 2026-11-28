// Canvas 그리기 함수. 상태를 바꾸지 않는다.
import { CONFIG } from '../config.js?v=0.1.1';

export function drawBackground(ctx) {
  const { w, h } = CONFIG.view;
  ctx.fillStyle = '#7ec8e3';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(0, CONFIG.groundY, w, h - CONFIG.groundY);
  ctx.fillStyle = '#4f8f3a';
  ctx.fillRect(0, CONFIG.groundY, w, 4);
}

// 플레이어: 사각형 + 눈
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

export function drawHud(ctx, { paused, touch }) {
  ctx.fillStyle = '#000';
  ctx.font = '10px sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(touch ? '패드로 이동·점프' : '←/→ 이동   Space 점프   P 일시정지', 6, 6);
  if (paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, CONFIG.view.w, CONFIG.view.h);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', CONFIG.view.w / 2, CONFIG.view.h / 2 - 10);
    ctx.textAlign = 'start';
  }
}
