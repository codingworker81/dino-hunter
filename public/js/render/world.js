// 타일맵(땅, 가시, 무너지는 바닥, 용암)과 지점 표시(체크포인트, 골)를 그린다. 상태를 바꾸지 않는다.
// 호출 전에 ctx를 카메라만큼 평행이동해 둔다(월드 좌표로 그린다).
import { CONFIG } from '../config.js?v=0.1.10';
import { tileAt, isSolid, cellKey } from '../logic/level.js?v=0.1.10';

const T = CONFIG.tile;

// 스테이지 테마별 땅 색
export const TILE_THEMES = {
  forest: { base: '#6b4a2b', spot: '#5a3d22', top: '#4f8f3a', topLight: '#6fb04a' },
  cave: { base: '#4a4458', spot: '#3a3546', top: '#6d6680', topLight: '#8a83a0' },
  volcano: { base: '#3b2622', spot: '#2a1916', top: '#5a3328', topLight: '#ff8a3d' },
};

function drawGround(ctx, level, tx, ty, c) {
  const x = tx * T;
  const y = ty * T;
  ctx.fillStyle = c.base;
  ctx.fillRect(x, y, T, T);
  ctx.fillStyle = c.spot;
  ctx.fillRect(x + 3, y + 8, 3, 2);
  ctx.fillRect(x + 10, y + 3, 2, 2);
  if (!isSolid(level, tx, ty - 1) && tileAt(level, tx, ty - 1) !== '=') {
    ctx.fillStyle = c.top;
    ctx.fillRect(x, y, T, 4);
    ctx.fillStyle = c.topLight;
    ctx.fillRect(x, y, T, 1);
  }
}

function drawSpikes(ctx, tx, ty) {
  const x = tx * T;
  const bottom = (ty + 1) * T;
  ctx.fillStyle = '#b8b8c0';
  for (let i = 0; i < 3; i++) {
    const sx = x + 1 + i * 5;
    ctx.beginPath();
    ctx.moveTo(sx, bottom);
    ctx.lineTo(sx + 2.5, bottom - CONFIG.traps.spikeH - 2);
    ctx.lineTo(sx + 5, bottom);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#6f6f78';
  ctx.fillRect(x, bottom - 2, T, 2);
}

function drawCrumble(ctx, level, tx, ty, time) {
  const s = level.crumble.get(cellKey(tx, ty));
  if (s && s.fallen) return;
  const shake = s ? (Math.sin(time * 60 + tx) > 0 ? 1 : -1) : 0;
  const x = tx * T + shake;
  const y = ty * T;
  ctx.fillStyle = '#8a6a48';
  ctx.fillRect(x, y, T, 6);
  ctx.fillStyle = '#5e452c';
  ctx.fillRect(x, y + 5, T, 1);
  ctx.fillRect(x + 7, y, 1, 6);
  ctx.fillStyle = '#a8865e';
  ctx.fillRect(x, y, T, 1);
  if (s) {
    ctx.fillStyle = '#3a2a1a'; // 금
    ctx.fillRect(x + 3, y + 1, 1, 3);
    ctx.fillRect(x + 11, y + 2, 1, 3);
  }
}

function drawLava(ctx, level, tx, ty, time) {
  const x = tx * T;
  const y = ty * T;
  const surface = tileAt(level, tx, ty - 1) !== '~';
  ctx.fillStyle = '#d9471a';
  ctx.fillRect(x, y + (surface ? CONFIG.traps.lavaInset : 0), T, T);
  if (surface) {
    ctx.fillStyle = '#ffb347';
    for (let i = 0; i < T; i += 2) {
      const h = 2 + Math.round(Math.sin(time * 4 + (x + i) * 0.4) * 1.5);
      ctx.fillRect(x + i, y + CONFIG.traps.lavaInset - h + 2, 2, h);
    }
  } else {
    ctx.fillStyle = '#b8340f';
    ctx.fillRect(x + 2, y + 6, 4, 2);
    ctx.fillRect(x + 10, y + 11, 3, 2);
  }
}

export function drawTiles(ctx, level, cam, theme = 'forest', time = 0) {
  const c = TILE_THEMES[theme] || TILE_THEMES.forest;
  const x0 = Math.max(0, Math.floor(cam.x / T));
  const x1 = Math.min(level.width - 1, Math.ceil((cam.x + CONFIG.view.w) / T));
  const y0 = Math.max(0, Math.floor(cam.y / T));
  const y1 = Math.min(level.height - 1, Math.ceil((cam.y + CONFIG.view.h) / T));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const t = tileAt(level, tx, ty);
      if (t === '#') drawGround(ctx, level, tx, ty, c);
      else if (t === '^') drawSpikes(ctx, tx, ty);
      else if (t === '=') drawCrumble(ctx, level, tx, ty, time);
      else if (t === '~') drawLava(ctx, level, tx, ty, time);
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

  // 골: 동굴 입구(보스 스테이지에는 없다)
  const g = level.goal;
  if (!g) return;
  ctx.fillStyle = '#4a4a4a';
  ctx.fillRect(g.x - 3, g.y - 3, g.w + 6, g.h + 3);
  ctx.fillStyle = '#15110d';
  ctx.fillRect(g.x, g.y, g.w, g.h);
  ctx.fillStyle = '#4a4a4a';
  ctx.fillRect(g.x - 3, g.y - 6, g.w + 6, 4);
}
