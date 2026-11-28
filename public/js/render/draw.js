// 플레이어와 화면 고정 요소(HUD, 안내, 상태 화면)를 그린다. 상태를 바꾸지 않는다.
import { CONFIG } from '../config.js?v=0.1.7';
import { drawSprite } from './sprites.js?v=0.1.7';
import { playerFrame } from './animation.js?v=0.1.7';
import { PLAYER } from './sprite-data.js?v=0.1.7';

// 플레이어: 픽셀 스프라이트 (월드 좌표)
// opts.blink: true이면 이번 프레임에는 그리지 않는다(무적 깜빡임). opts.hurt: 넉백 중. opts.time: 화면 시계(초)
export function drawPlayer(ctx, p, { blink = false, hurt = false, time = 0 } = {}) {
  if (blink) return;
  const frame = playerFrame(p, { hurt, time });
  drawSprite(ctx, frame, p.x + p.w / 2, p.y + p.h, p.facing);
  if (frame === PLAYER.attackSwing) drawSwingTrail(ctx, p);
}

// 휘두르는 순간 몽둥이 끝에 흰 잔상
function drawSwingTrail(ctx, p) {
  const A = CONFIG.attack;
  const cx = p.x + p.w / 2;
  const tip = cx + p.facing * (A.reach + 6);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (p.facing > 0) ctx.arc(cx, p.y + p.h - 6, A.reach + 6, -Math.PI * 0.45, 0);
  else ctx.arc(cx, p.y + p.h - 6, A.reach + 6, Math.PI, Math.PI * 1.45);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(Math.round(tip), Math.round(p.y + p.h - 7), 1, 1);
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
  shadowText(ctx, `STAGE ${game.stageIndex + 1}`, 100, 6);
  ctx.textAlign = 'center';
  shadowText(ctx, `SCORE ${String(game.score.value).padStart(6, '0')}`, w / 2, 6);
  ctx.textAlign = 'right';
  const t = Math.ceil(game.time);
  shadowText(ctx, `TIME ${t}`, w - (touch ? 56 : 6), 6);
  ctx.textAlign = 'start';

  if (!touch && !game.arenaLocked) {
    ctx.font = '9px sans-serif';
    ctx.globalAlpha = 0.8;
    shadowText(ctx, '←/→ 이동  Space 점프  Z 공격  P 일시정지', 6, 20);
    ctx.globalAlpha = 1;
  }

  const btn = touch ? '점프 버튼으' : 'Space'; // 뒤에 '로'가 붙는다
  if (game.status === 'clear') {
    overlay(ctx);
    centerText(ctx, 'STAGE CLEAR', h / 2 - 40, 28, '#ffd23f');
    centerText(ctx, `TIME BONUS +${game.timeBonus}`, h / 2 - 4, 12, '#fff');
    centerText(ctx, `SCORE ${game.score.value}`, h / 2 + 14, 14, '#fff');
    centerText(ctx, `${btn}로 다음 스테이지`, h / 2 + 38, 12, '#fff');
  } else if (game.status === 'allclear') {
    overlay(ctx);
    centerText(ctx, 'ALL CLEAR!', h / 2 - 36, 28, '#ffd23f');
    centerText(ctx, `SCORE ${game.score.value}`, h / 2 + 4, 14, '#fff');
    centerText(ctx, `${btn}로 처음부터`, h / 2 + 28, 12, '#fff');
  } else if (game.status === 'ending') {
    overlay(ctx);
    centerText(ctx, 'THE END', h / 2 - 52, 30, '#ffd23f');
    centerText(ctx, '티라노를 물리치고 동굴로 돌아왔다!', h / 2 - 14, 12, '#fff');
    centerText(ctx, `BOSS +${CONFIG.boss.score}   TIME BONUS +${game.timeBonus}`, h / 2 + 6, 11, '#fff');
    centerText(ctx, `SCORE ${game.score.value}`, h / 2 + 24, 16, '#fff');
    centerText(ctx, `${btn}로 처음부터`, h / 2 + 50, 12, '#fff');
  } else if (game.status === 'gameover') {
    overlay(ctx);
    centerText(ctx, 'GAME OVER', h / 2 - 30, 28, '#ff6b5a');
    centerText(ctx, `SCORE ${game.score.value}`, h / 2 + 6, 14, '#fff');
    centerText(ctx, `${btn}로 다시 시작`, h / 2 + 28, 12, '#fff');
  } else if (paused) {
    overlay(ctx);
    centerText(ctx, 'PAUSED', h / 2 - 10, 20, '#fff');
  }
}