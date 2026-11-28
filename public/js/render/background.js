// 3단 패럴랙스 배경(하늘, 먼 산, 나무)을 도형으로 그린다. 상태를 바꾸지 않는다.
import { CONFIG } from '../config.js?v=0.1.5';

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

// horizonY: 땅 윗면의 화면 y
export function drawBackground(ctx, cam, horizonY) {
  const { w, h } = CONFIG.view;

  // 1단: 하늘
  ctx.fillStyle = '#7ec8e3';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff6c2';
  ctx.beginPath();
  ctx.arc(w - 70, 50, 16, 0, Math.PI * 2);
  ctx.fill();

  // 2단: 먼 산
  ctx.fillStyle = '#6a9bb5';
  layer(ctx, cam.x, 0.2, 160, (x, i) => {
    const mh = 50 + hash(i) * 50;
    ctx.beginPath();
    ctx.moveTo(x - 10, horizonY);
    ctx.lineTo(x + 80, horizonY - mh);
    ctx.lineTo(x + 170, horizonY);
    ctx.closePath();
    ctx.fill();
  });

  // 3단: 나무
  layer(ctx, cam.x, 0.5, 48, (x, i) => {
    if (hash(i + 99) < 0.25) return; // 일부는 비워 둔다
    const th = 18 + hash(i + 7) * 16;
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(x + 20, horizonY - th, 4, th);
    ctx.fillStyle = '#2f7d3a';
    ctx.beginPath();
    ctx.arc(x + 22, horizonY - th - 4, 11, 0, Math.PI * 2);
    ctx.fill();
  });
}
