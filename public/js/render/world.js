// 타일맵과 지점 표시(체크포인트, 골)를 그린다. 상태를 바꾸지 않는다.
// 호출 전에 ctx를 카메라만큼 평행이동해 둔다(월드 좌표로 그린다).
import { CONFIG } from '../config.js?v=0.1.4';
import { tileAt } from '../logic/level.js?v=0.1.4';

const T = CONFIG.tile;

export function drawTiles(ctx, level, cam) {
  const x0 = Math.max(0, Math.floor(cam.x / T));
  const x1 = Math.min(level.width - 1, Math.ceil((cam.x + CONFIG.view.w) / T));
  const y0 = Math.max(0, Math.floor(cam.y / T));
  const y1 = Math.min(level.height - 1, Math.ceil((cam.y + CONFIG.view.h) / T));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (tileAt(level, tx, ty) !== '#') continue;
      const x = tx * T;
      const y = ty * T;
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(x, y, T, T);
      ctx.fillStyle = '#5a3d22';
      ctx.fillRect(x + 3, y + 8, 3, 2);
      ctx.fillRect(x + 10, y + 3, 2, 2);
      if (tileAt(level, tx, ty - 1) !== '#') {
        ctx.fillStyle = '#4f8f3a';
        ctx.fillRect(x, y, T, 4);
        ctx.fillStyle = '#6fb04a';
        ctx.fillRect(x, y, T, 1);
      }
    }
  }
}

// activeCheckpoint: 현재 리스폰 지점({x}). 그보다 앞이거나 같은 깃발은 켜진 색으로 그린다.
export function drawMarkers(ctx, level, activeCheckpoint) {
  for (const cp of level.checkpoints) {
    const x = cp.tx * T;
    const y = cp.ty * T;
    const on = x + (T - CONFIG.player.w) / 2 <= activeCheckpoint.x;
    ctx.fillStyle = '#8a8a8a';
    ctx.fillRect(x + 7, y - 8, 2, 24);
    ctx.fillStyle = on ? '#ffd23f' : '#c04040';
    ctx.beginPath();
    ctx.moveTo(x + 9, y - 8);
    ctx.lineTo(x + 20, y - 3);
    ctx.lineTo(x + 9, y + 2);
    ctx.closePath();
    ctx.fill();
  }

  // 골: 동굴 입구
  const g = level.goal;
  ctx.fillStyle = '#4a4a4a';
  ctx.fillRect(g.x - 3, g.y - 3, g.w + 6, g.h + 3);
  ctx.fillStyle = '#15110d';
  ctx.fillRect(g.x, g.y, g.w, g.h);
  ctx.fillStyle = '#4a4a4a';
  ctx.fillRect(g.x - 3, g.y - 6, g.w + 6, 4);
}
