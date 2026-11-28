// 플레이어와 화면 고정 요소(HUD, 안내, 상태 화면)를 그린다. 상태를 바꾸지 않는다.
import { CONFIG } from '../config.js?v=0.1.10';
import { drawSprite } from './sprites.js?v=0.1.10';
import { playerFrame } from './animation.js?v=0.1.10';
import { ITEMS } from './sprite-data.js?v=0.1.10';
import { weaponOf } from '../logic/player.js?v=0.1.10';

// 플레이어: 픽셀 스프라이트 (월드 좌표)
// opts.blink: true이면 이번 프레임에는 그리지 않는다(무적 깜빡임). opts.hurt: 넉백 중. opts.time: 화면 시계(초)
export function drawPlayer(ctx, p, { blink = false, hurt = false, time = 0 } = {}) {
  if (blink) return;
  const frame = playerFrame(p, { hurt, time });
  drawSprite(ctx, frame, p.x + p.w / 2, p.y + p.h, p.facing);
  if (frame.name && frame.name.endsWith('attackSwing')) drawSwingTrail(ctx, p, time);
}

// 휘두르는 순간 몽둥이 끝의 잔상. 무기가 길수록 크고, 불 몽둥이는 주황 불꽃이 튄다
function drawSwingTrail(ctx, p, time) {
  const w = weaponOf(p);
  const fire = p.weapon >= 2;
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h - 6;
  const r = w.reach + 6;
  ctx.strokeStyle = fire ? 'rgba(255,150,40,0.85)' : 'rgba(255,255,255,0.75)';
  ctx.lineWidth = fire ? 2 : 1;
  ctx.beginPath();
  if (p.facing > 0) ctx.arc(cx, cy, r, -Math.PI * 0.45, 0);
  else ctx.arc(cx, cy, r, Math.PI, Math.PI * 1.45);
  ctx.stroke();
  if (fire) {
    const tip = cx + p.facing * r;
    for (let i = 0; i < 5; i++) {
      const fx = Math.round(tip - p.facing * i * 3 + Math.sin(time * 40 + i) * 2);
      const fy = Math.round(cy - 2 - ((time * 60 + i * 5) % 8));
      ctx.fillStyle = i % 2 ? '#ffd23f' : '#ff7b2a';
      ctx.fillRect(fx, fy, 2, 2);
    }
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

// HUD 무기 아이콘(화면 좌표). 1단계는 나무 몽둥이, 2단계 돌도끼, 3단계 불 몽둥이
function drawWeaponIcon(ctx, level, x, y) {
  if (level === 1) {
    drawSprite(ctx, ITEMS.axe, x + 6, y + 13, 1);
    return;
  }
  ctx.fillStyle = '#24160c';
  ctx.fillRect(x + 4, y + 4, 3, 9);
  ctx.fillRect(x + 2, y, 7, 6);
  ctx.fillStyle = '#b07a44';
  ctx.fillRect(x + 5, y + 5, 1, 7);
  ctx.fillStyle = level >= 2 ? '#ffd23f' : '#b07a44';
  ctx.fillRect(x + 3, y + 1, 5, 4);
  if (level >= 2) {
    ctx.fillStyle = '#ff7b2a';
    ctx.fillRect(x + 4, y - 2, 3, 2);
  }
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

// 화면 좌표로 그린다. game: updateGame 상태, newRecord: 이번 판이 최고 점수를 넘었는가
export function drawHud(ctx, { touch, game, newRecord = false }) {
  const { w, h } = CONFIG.view;
  ctx.textBaseline = 'top';

  // 하트
  for (let i = 0; i < CONFIG.health.max; i++) drawHeart(ctx, 6 + i * 14, 6, i < game.hp);

  ctx.font = '10px sans-serif';
  shadowText(ctx, `LIFE ${game.lives}`, 52, 6);
  shadowText(ctx, `STAGE ${game.stageIndex + 1}`, 100, 6);
  // 무기: 아이콘과 단계
  drawWeaponIcon(ctx, game.weapon, 150, 4);
  shadowText(ctx, `Lv${game.weapon + 1}`, 164, 6);
  ctx.textAlign = 'center';
  shadowText(ctx, `SCORE ${String(game.score.value).padStart(6, '0')}`, w / 2, 6);
  ctx.textAlign = 'right';
  const t = Math.ceil(game.time);
  shadowText(ctx, `TIME ${t}`, w - (touch ? 56 : 6), 6);
  ctx.textAlign = 'start';

  if (!touch && !game.arenaLocked) {
    ctx.font = '9px sans-serif';
    ctx.globalAlpha = 0.8;
    shadowText(ctx, '←/→ 이동  Space 점프  Z 공격  P·Esc 일시정지', 6, 20);
    ctx.globalAlpha = 1;
  }

  // 무기가 바뀌면 화면 가운데 잠깐 알림
  if (game.notice && game.status === 'playing') {
    const a = Math.min(1, game.notice.time / 0.3);
    ctx.globalAlpha = a;
    centerText(ctx, game.notice.text + '!', h / 2 - 60, 16, '#ffd23f');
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
    if (newRecord) centerText(ctx, 'NEW RECORD!', h / 2 + 22, 11, '#ffd23f');
    centerText(ctx, `${btn}로 타이틀로`, h / 2 + 40, 12, '#fff');
  } else if (game.status === 'ending') {
    overlay(ctx);
    centerText(ctx, 'THE END', h / 2 - 52, 30, '#ffd23f');
    centerText(ctx, '티라노를 물리치고 동굴로 돌아왔다!', h / 2 - 14, 12, '#fff');
    centerText(ctx, `BOSS +${CONFIG.boss.score}   TIME BONUS +${game.timeBonus}`, h / 2 + 6, 11, '#fff');
    centerText(ctx, `SCORE ${game.score.value}`, h / 2 + 24, 16, '#fff');
    if (newRecord) centerText(ctx, 'NEW RECORD!', h / 2 + 42, 11, '#ffd23f');
    centerText(ctx, `${btn}로 타이틀로`, h / 2 + 60, 12, '#fff');
  } else if (game.status === 'gameover') {
    overlay(ctx);
    centerText(ctx, 'GAME OVER', h / 2 - 30, 28, '#ff6b5a');
    centerText(ctx, `SCORE ${game.score.value}`, h / 2 + 6, 14, '#fff');
    if (newRecord) centerText(ctx, 'NEW RECORD!', h / 2 + 24, 11, '#ffd23f');
    centerText(ctx, `${btn}로 타이틀로`, h / 2 + 42, 12, '#fff');
  }
}