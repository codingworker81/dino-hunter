// 적과 파티클을 그린다(월드 좌표). 상태를 바꾸지 않는다.
import { CONFIG } from '../config.js?v=0.1.5';
import { drawSprite } from './sprites.js?v=0.1.5';
import { walkerFrame, pterodactylFrame } from './animation.js?v=0.1.5';

export function drawEnemies(ctx, enemies) {
  for (const e of enemies) {
    if (!e.alive) continue;
    const cx = e.x + e.w / 2;
    if (e.type === 'walker') drawSprite(ctx, walkerFrame(e), cx, e.y + e.h, e.dir);
    else if (e.type === 'pterodactyl') drawSprite(ctx, pterodactylFrame(e), cx, e.y + e.h + 1, e.dir);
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
