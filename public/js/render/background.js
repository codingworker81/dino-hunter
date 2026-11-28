// 스테이지 테마별 3단 패럴랙스 배경을 도형으로 그린다. 상태를 바꾸지 않는다.
//   forest:  하늘 · 먼 산 · 나무
//   cave:    어두운 동굴 · 먼 석순 · 종유석과 수정
//   volcano: 붉은 하늘 · 먼 화산 · 연기 기둥과 불씨
import { CONFIG } from '../config.js?v=0.1.10';

// 같은 번호에는 항상 같은 0~1 값을 돌려주는 간단한 해시(배경 모양 변화용)
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// 한 겹을 그린다. factor: 카메라 이동의 몇 배로 움직이는가. period: 반복 간격(px)
function layer(ctx, camX, factor, period, drawOne) {
  const shift = camX * factor;
  const first = Math.floor(shift / period);
  const offset = shift - first * period;
  const count = Math.ceil(CONFIG.view.w / period) + 2;
  for (let k = -1; k < count; k++) {
    drawOne(k * period - offset, first + k);
  }
}

function triangle(ctx, x0, y0, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.closePath();
  ctx.fill();
}

function forest(ctx, cam, horizonY) {
  const { w, h } = CONFIG.view;
  ctx.fillStyle = '#7ec8e3';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff6c2';
  ctx.beginPath();
  ctx.arc(w - 70, 50, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6a9bb5';
  layer(ctx, cam.x, 0.2, 160, (x, i) => {
    const mh = 50 + hash(i) * 50;
    triangle(ctx, x - 10, horizonY, x + 80, horizonY - mh, x + 170, horizonY);
  });

  layer(ctx, cam.x, 0.5, 48, (x, i) => {
    if (hash(i + 99) < 0.25) return;
    const th = 18 + hash(i + 7) * 16;
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(x + 20, horizonY - th, 4, th);
    ctx.fillStyle = '#2f7d3a';
    ctx.beginPath();
    ctx.arc(x + 22, horizonY - th - 4, 11, 0, Math.PI * 2);
    ctx.fill();
  });
}

function cave(ctx, cam, horizonY, time) {
  const { w, h } = CONFIG.view;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#120f18');
  sky.addColorStop(1, '#2a2334');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 먼 석순
  ctx.fillStyle = '#251f2e';
  layer(ctx, cam.x, 0.2, 70, (x, i) => {
    const mh = 40 + hash(i) * 70;
    triangle(ctx, x, horizonY, x + 22 + hash(i + 3) * 10, horizonY - mh, x + 50, horizonY);
  });

  // 가까운 종유석(위에서 매달림)과 바닥 수정
  layer(ctx, cam.x, 0.5, 56, (x, i) => {
    ctx.fillStyle = '#342b40';
    const len = 20 + hash(i + 11) * 40;
    triangle(ctx, x + 6, 30, x + 14, 30 + len, x + 22, 30);
    if (hash(i + 21) > 0.55) {
      const glow = 0.55 + Math.sin(time * 2 + i) * 0.25;
      ctx.fillStyle = `rgba(111,211,224,${glow.toFixed(2)})`;
      triangle(ctx, x + 30, horizonY, x + 34, horizonY - 14, x + 38, horizonY);
      triangle(ctx, x + 36, horizonY, x + 40, horizonY - 9, x + 44, horizonY);
    }
  });
}

function volcano(ctx, cam, horizonY, time) {
  const { w, h } = CONFIG.view;
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, '#2a0b0b');
  sky.addColorStop(1, '#a8361a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 먼 화산(꼭대기에 용암 빛)
  layer(ctx, cam.x, 0.2, 200, (x, i) => {
    const mh = 70 + hash(i) * 50;
    const top = horizonY - mh;
    ctx.fillStyle = '#3a1712';
    ctx.beginPath();
    ctx.moveTo(x - 20, horizonY);
    ctx.lineTo(x + 80, top);
    ctx.lineTo(x + 110, top);
    ctx.lineTo(x + 210, horizonY);
    ctx.closePath();
    ctx.fill();
    // 분화구 빛과 비탈을 따라 흘러내리는 용암 두 줄기
    ctx.fillStyle = '#ff7b2a';
    ctx.fillRect(x + 80, top, 30, 2);
    ctx.strokeStyle = '#e8561f';
    ctx.lineWidth = 2;
    const len = 14 + hash(i + 5) * 18;
    const slope = 100 / mh; // 비탈의 가로/세로 비율
    ctx.beginPath();
    ctx.moveTo(x + 84, top + 1);
    ctx.lineTo(x + 84 - len * slope, top + 1 + len);
    ctx.moveTo(x + 106, top + 1);
    ctx.lineTo(x + 106 + len * 0.7 * slope, top + 1 + len * 0.7);
    ctx.stroke();
  });

  // 가까운 연기 기둥과 바위
  layer(ctx, cam.x, 0.5, 90, (x, i) => {
    ctx.fillStyle = '#24110d';
    triangle(ctx, x, horizonY, x + 18, horizonY - 20 - hash(i) * 16, x + 40, horizonY);
    if (hash(i + 31) > 0.5) {
      ctx.fillStyle = 'rgba(60,40,40,0.45)';
      for (let k = 0; k < 4; k++) {
        const yy = horizonY - 40 - k * 22 - ((time * 12) % 22);
        ctx.beginPath();
        ctx.arc(x + 18 + Math.sin(time + k + i) * 4, yy, 8 + k * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // 떠오르는 불씨
  ctx.fillStyle = '#ffb347';
  for (let k = 0; k < 14; k++) {
    const px = (hash(k) * w + time * 8 * (k % 3 + 1) - cam.x * 0.6) % w;
    const py = h - ((time * 20 * (0.5 + hash(k + 50)) + hash(k + 9) * h) % h);
    ctx.fillRect(Math.round((px + w) % w), Math.round(py), 1, 1);
  }
}

// horizonY: 땅 윗면의 화면 y. theme: 'forest' | 'cave' | 'volcano'. time: 화면 시계(초)
export function drawBackground(ctx, cam, horizonY, theme = 'forest', time = 0) {
  if (theme === 'cave') cave(ctx, cam, horizonY, time);
  else if (theme === 'volcano') volcano(ctx, cam, horizonY, time);
  else forest(ctx, cam, horizonY);
}
