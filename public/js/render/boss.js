// 보스(티라노)와 보스 패턴 효과를 그린다(월드 좌표). 상태를 바꾸지 않는다.
import { CONFIG } from '../config.js?v=0.1.10';
import { drawSprite } from './sprites.js?v=0.1.10';
import { bossFrame } from './animation.js?v=0.1.10';
import { ROCKS } from './sprite-data.js?v=0.1.10';

const B = CONFIG.boss;

// 예고 표시: 머리 위의 노란 느낌표
function drawWarning(ctx, x, y, time) {
  if (Math.floor(time * 10) % 2) return; // 깜빡임
  ctx.fillStyle = '#24160c';
  ctx.fillRect(x - 2, y - 1, 5, 12);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(x - 1, y, 3, 6);
  ctx.fillRect(x - 1, y + 8, 3, 2);
}

// 꼬리치기 궤적: 몸 양옆 낮은 곳을 쓸고 지나가는 흰 선
function drawSweep(ctx, b) {
  const k = 1 - b.timer / B.tailTime; // 0 → 1
  const y = b.y + b.h - B.tailH / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const reach = B.tailReach * Math.min(1, k * 1.5);
  ctx.moveTo(b.x - reach, y);
  ctx.lineTo(b.x, y + 3);
  ctx.moveTo(b.x + b.w, y + 3);
  ctx.lineTo(b.x + b.w + reach, y);
  ctx.stroke();
}

// 떨어지는 돌과 바닥의 그림자(가까워질수록 진해진다)
function drawFallingRocks(ctx, b) {
  const floor = b.arena.floorY;
  for (const r of b.rocks) {
    const dist = Math.max(0, floor - (r.y + r.h));
    const k = Math.max(0.15, 1 - dist / 240);
    ctx.fillStyle = `rgba(0,0,0,${(0.5 * k).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(r.x + r.w / 2, floor - 1, (r.w / 2) * (0.6 + k * 0.6), 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawSprite(ctx, ROCKS.roll[0], r.x + r.w / 2, r.y + r.h, 1);
  }
}

export function drawBoss(ctx, b, time) {
  if (!b) return;
  drawFallingRocks(ctx, b);
  if (!b.alive) return;
  const frame = bossFrame(b);
  const cx = b.x + b.w / 2;
  const bottom = b.y + b.h;

  if (b.state === 'dead') {
    // 쓰러짐: 뒤집혀 가라앉으며 깜빡인다
    const k = 1 - b.timer / B.deathTime;
    if (Math.floor(time * 12) % 2 && k > 0.5) return;
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(bottom - frame.h / 2 + k * 6));
    ctx.scale(1, -1);
    drawSprite(ctx, frame, 0, frame.h / 2, b.facing);
    ctx.restore();
    return;
  }

  // 맞은 직후에는 깜빡인다
  if (b.invuln > 0 && Math.floor(b.invuln * 20) % 2) return;
  // 돌진 예고에는 몸을 떤다
  const shake = b.state === 'chargeWarn' ? (Math.floor(time * 30) % 2 ? 1 : -1) : 0;
  drawSprite(ctx, frame, cx + shake, bottom, b.facing);
  if (b.state.endsWith('Warn')) drawWarning(ctx, Math.round(cx + b.facing * 14), Math.round(b.y - 18), time);
  if (b.state === 'tail') drawSweep(ctx, b);
}

// 화면 좌표: 보스 체력바(보스전 중에만)
export function drawBossBar(ctx, b) {
  if (!b || !b.alive || b.state === 'intro') return;
  const w = 160;
  const x = Math.round((CONFIG.view.w - w) / 2);
  const y = 22;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 2, y - 2, w + 4, 10);
  const seg = w / B.hp;
  for (let i = 0; i < B.hp; i++) {
    ctx.fillStyle = i < b.hp ? (b.phase === 2 ? '#ff6b3d' : '#e53935') : '#3a2a2a';
    ctx.fillRect(Math.round(x + i * seg + 1), y, Math.round(seg - 2), 6);
  }
  ctx.font = '8px sans-serif';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.fillText('T-REX', x - 6, y - 1);
  ctx.textAlign = 'start';
}
