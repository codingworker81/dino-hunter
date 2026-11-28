import { CONFIG } from '../config.js?v=0.1.10';

// 가용 영역에 논리 화면을 맞추는 배율을 계산한다. (PRD 8장)
// 배율 2 이상이면 정수로 내리고, 2 미만이면 소수 배율을 그대로 쓴다.
export function computeScale(availW, availH, vw = CONFIG.view.w, vh = CONFIG.view.h) {
  const raw = Math.max(0.1, Math.min(availW / vw, availH / vh));
  const scale = raw >= 2 ? Math.floor(raw) : Math.floor(raw * 100) / 100;
  return { scale, cssW: Math.max(1, Math.floor(vw * scale)), cssH: Math.max(1, Math.floor(vh * scale)) };
}

// window.innerWidth/innerHeight에서 상단바 높이만 빼서 캔버스 크기와 위치를 정한다.
// flex 컨테이너의 clientWidth/clientHeight는 쓰지 않는다. 터치 패드는 캔버스 위 오버레이다.
export function layoutCanvas(canvas) {
  const availW = window.innerWidth;
  const availH = window.innerHeight - CONFIG.topbarH;
  const { scale, cssW, cssH } = computeScale(availW, availH);
  const dpr = window.devicePixelRatio || 1;

  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  canvas.style.left = Math.floor((availW - cssW) / 2) + 'px';
  canvas.style.top = CONFIG.topbarH + Math.floor((availH - cssH) / 2) + 'px';
  canvas.width = Math.max(1, Math.round(cssW * dpr));
  canvas.height = Math.max(1, Math.round(cssH * dpr));

  return {
    scale,
    kx: canvas.width / CONFIG.view.w,
    ky: canvas.height / CONFIG.view.h,
    availW,
    availH,
  };
}
