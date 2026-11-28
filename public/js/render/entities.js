// 적과 파티클을 그린다(월드 좌표). 상태를 바꾸지 않는다.
import { CONFIG } from '../config.js?v=0.1.4';

function drawWalker(ctx, e) {
  const x = Math.round(e.x);
  const y = Math.round(e.y);
  const f = e.dir; // 바라보는 방향
  ctx.fillStyle = '#3f9b4a';
  ctx.fillRect(x, y + 2, e.w, e.h - 4); // 몸
  const hx = f > 0 ? x + e.w - 3 : x - 3;
  ctx.fillRect(hx, y, 6, 6); // 머리
  ctx.fillStyle = '#2d7536';
  const tx = f > 0 ? x - 4 : x + e.w;
  ctx.fillRect(tx, y + 4, 4, 3); // 꼬리
  // 다리: 걸음에 따라 번갈아
  const step = Math.floor(e.x / 4) % 2;
  ctx.fillRect(x + 2, y + e.h - 2, 3, 2 + step);
  ctx.fillRect(x + e.w - 5, y + e.h - 2, 3, 3 - step);
  ctx.fillStyle = '#fff';
  ctx.fillRect(f > 0 ? hx + 3 : hx + 1, y + 1, 2, 2);
}

function drawPterodactyl(ctx, e) {
  const x = Math.round(e.x);
  const y = Math.round(e.y);
  const f = e.dir;
  const flap = Math.sin(e.t * 12) > 0;
  ctx.fillStyle = '#8e5aa8';
  ctx.fillRect(x + 4, y + 3, e.w - 8, 5); // 몸
  // 날개
  ctx.beginPath();
  if (flap) {
    ctx.moveTo(x + 4, y + 4);
    ctx.lineTo(x - 2, y - 4);
    ctx.lineTo(x + 8, y + 3);
    ctx.moveTo(x + e.w - 4, y + 4);
    ctx.lineTo(x + e.w + 2, y - 4);
    ctx.lineTo(x + e.w - 8, y + 3);
  } else {
    ctx.moveTo(x + 4, y + 4);
    ctx.lineTo(x - 2, y + 10);
    ctx.lineTo(x + 8, y + 6);
    ctx.moveTo(x + e.w - 4, y + 4);
    ctx.lineTo(x + e.w + 2, y + 10);
    ctx.lineTo(x + e.w - 8, y + 6);
  }
  ctx.fill();
  // 머리와 부리
  const hx = f > 0 ? x + e.w - 4 : x;
  ctx.fillRect(hx, y + 1, 4, 4);
  ctx.fillStyle = '#e0b040';
  ctx.fillRect(f > 0 ? hx + 4 : hx - 3, y + 3, 3, 1);
}

export function drawEnemies(ctx, enemies) {
  for (const e of enemies) {
    if (!e.alive) continue;
    if (e.type === 'walker') drawWalker(ctx, e);
    else if (e.type === 'pterodactyl') drawPterodactyl(ctx, e);
  }
}

// 별 모양 파티클
export function drawParticles(ctx, particles) {
  const life = CONFIG.feel.particleLife;
  for (const s of particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / life));
    ctx.fillStyle = '#ffd23f';
    const x = Math.round(s.x);
    const y = Math.round(s.y);
    ctx.fillRect(x - 1, y - 3, 2, 6);
    ctx.fillRect(x - 3, y - 1, 6, 2);
  }
  ctx.globalAlpha = 1;
}
