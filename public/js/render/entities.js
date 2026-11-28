// 적과 파티클을 그린다(월드 좌표). 상태를 바꾸지 않는다.
import { CONFIG } from '../config.js?v=0.1.10';
import { drawSprite } from './sprites.js?v=0.1.10';
import { walkerFrame, pterodactylFrame, itemFrame, rockFrame } from './animation.js?v=0.1.10';

export function drawEnemies(ctx, enemies) {
  for (const e of enemies) {
    if (!e.alive) continue;
    const cx = e.x + e.w / 2;
    if (e.type === 'walker') drawSprite(ctx, walkerFrame(e), cx, e.y + e.h, e.dir);
    else if (e.type === 'pterodactyl') drawSprite(ctx, pterodactylFrame(e), cx, e.y + e.h + 1, e.dir);
  }
}

// 아이템: 제자리에서 살짝 떠오르내린다. time: 화면 시계(초)
export function drawItems(ctx, items, time) {
  for (const it of items) {
    if (it.taken) continue;
    const bob = Math.round(Math.sin(time * 3 + it.x * 0.05) * 1.5);
    drawSprite(ctx, itemFrame(it), it.x + it.w / 2, it.y + it.h + bob, 1);
  }
}

export function drawRocks(ctx, spawners) {
  for (const s of spawners) for (const r of s.rocks) drawSprite(ctx, rockFrame(r), r.x + r.w / 2, r.y + r.h, 1);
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
