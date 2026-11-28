// 플레이어와 화면 고정 요소(HUD, 안내, 상태 화면)를 그린다. 상태를 바꾸지 않는다.
import { CONFIG } from '../config.js?v=0.1.4';

// 플레이어: 사각형 + 눈, 공격 중에는 몽둥이를 휘두른다 (월드 좌표)
// blink: true이면 이번 프레임에는 그리지 않는다(무적 깜빡임)
export function drawPlayer(ctx, p, blink = false) {
  if (blink) return;
  const x = Math.round(p.x);
  const y = Math.round(p.y);
  ctx.fillStyle = '#c9803c';
  ctx.fillRect(x, y, p.w, p.h);
  ctx.fillStyle = '#7a4a1f';
  ctx.fillRect(x, y + p.h - 6, p.w, 6); // 가죽 옷
  ctx.fillStyle = '#fff';
  const ex = p.facing > 0 ? x + p.w - 5 : x + 1;
  ctx.fillRect(ex, y + 4, 4, 4);
  ctx.fillStyle = '#000';
  ctx.fillRect(ex + (p.facing > 0 ? 2 : 0), y + 5, 2, 2);
  drawClub(ctx, p, x, y);
}

function drawClub(ctx, p, x, y) {
  const A = CONFIG.attack;
  const swinging = p.attackTimer > 0;
  // 0(들어 올림) → 1(앞으로 내려침)
  const k = swinging ? 1 - p.attackTimer / A.duration : 0;
  const angle = swinging ? -Math.PI * 0.6 + k * Math.PI * 0.9 : -Math.PI * 0.55;
  const hx = p.facing > 0 ? x + p.w - 2 : x + 2; // 손 위치
  const hy = y + 10;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(p.facing, 1);
  ctx.rotate(angle);
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(0, -2, 12, 3);
  ctx.fillStyle = '#6b4220';
  ctx.fillRect(9, -3, 6, 5);
  ctx.restore();
  if (swinging) {
    // 휘두르는 궤적
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const cx = hx;
    const r = 14;
    const a0 = -Math.PI * 0.6;
    const a1 = a0 + k * Math.PI * 0.9;
    if (p.facing > 0) ctx.arc(cx, hy, r, a0, a1);
    else ctx.arc(cx, hy, r, Math.PI - a1, Math.PI - a0);
    ctx.stroke();
  }
}

function centerText(ctx, text, y, size, color) {
  ctx.fillStyle = color;
  ctx.font = `${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(text, CONFIG.view.w / 2, y);
  ctx.textAlign = 'start';
}

function drawHeart(ctx, x, y, full) {
  ctx.fillStyle = full ? '#e53935' : 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.arc(x + 3, y + 3, 3, 0, Math.PI * 2);
  ctx.arc(x + 8, y + 3, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y + 4);
  ctx.lineTo(x + 5.5, y + 10);
  ctx.lineTo(x + 11, y + 4);
  ctx.closePath();
  ctx.fill();
}

function shadowText(ctx, text, x, y) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillText(text, x + 1, y + 1);
  ctx.fillStyle = '#fff';
  ctx.fillText(text, x, y);
}

function overlay(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, CONFIG.view.w, CONFIG.view.h);
}

// 화면 좌표로 그린다. game: updateGame 상태
export function drawHud(ctx, { paused, touch, game }) {
  const { w, h } = CONFIG.view;
  ctx.textBaseline = 'top';

  // 하트
  for (let i = 0; i < CONFIG.health.max; i++) drawHeart(ctx, 6 + i * 14, 6, i < game.hp);

  ctx.font = '10px sans-serif';
  shadowText(ctx, `LIFE ${game.lives}`, 52, 6);
  ctx.textAlign = 'center';
  shadowText(ctx, `SCORE ${String(game.score.value).padStart(6, '0')}`, w / 2, 6);
  ctx.textAlign = 'right';
  const t = Math.ceil(game.time);
  shadowText(ctx, `TIME ${t}`, w - (touch ? 56 : 6), 6);
  ctx.textAlign = 'start';

  if (!touch) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.font = '9px sans-serif';
    ctx.fillText('←/→ 이동  Space 점프  Z 공격  P 일시정지', 6, 20);
  }

  const again = touch ? '점프 버튼으로 다시 시작' : 'Space로 다시 시작';
  if (game.status === 'clear') {
    overlay(ctx);
    centerText(ctx, 'STAGE CLEAR', h / 2 - 30, 28, '#ffd23f');
    centerText(ctx, `SCORE ${game.score.value}`, h / 2 + 6, 14, '#fff');
    centerText(ctx, again, h / 2 + 28, 12, '#fff');
  } else if (game.status === 'gameover') {
    overlay(ctx);
    centerText(ctx, 'GAME OVER', h / 2 - 30, 28, '#ff6b5a');
    centerText(ctx, `SCORE ${game.score.value}`, h / 2 + 6, 14, '#fff');
    centerText(ctx, again, h / 2 + 28, 12, '#fff');
  } else if (paused) {
    overlay(ctx);
    centerText(ctx, 'PAUSED', h / 2 - 10, 20, '#fff');
  }
}
