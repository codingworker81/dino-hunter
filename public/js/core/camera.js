import { CONFIG } from '../config.js?v=0.1.10';

// 가로로만 움직이는 카메라. 데드존 안에서는 가만히 있고, 맵 경계 밖은 보여주지 않는다.
// 세로는 맵 아래쪽에 맞춰 고정한다(맵이 화면보다 낮으면 0).
export function createCamera() {
  return { x: 0, y: 0 };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function cameraBounds(level) {
  return {
    maxX: Math.max(0, level.pixelW - CONFIG.view.w),
    y: Math.max(0, level.pixelH - CONFIG.view.h),
  };
}

// target: { x, w }. snap이 true이면 데드존 없이 대상을 화면 가운데에 둔다(리스폰, 시작)
// lockX가 숫자이면(보스전) 대상을 따라가지 않고 그 위치로 부드럽게 옮겨 고정한다.
export function updateCamera(cam, target, level, snap = false, lockX = null) {
  const { maxX, y } = cameraBounds(level);
  const cx = target.x + target.w / 2;
  if (lockX !== null) {
    const d = lockX - cam.x;
    cam.x = snap || Math.abs(d) < 0.5 ? lockX : cam.x + d * CONFIG.camera.lockEase;
  } else if (snap) {
    cam.x = cx - CONFIG.view.w / 2;
  } else {
    const half = CONFIG.camera.deadZoneW / 2;
    const left = cam.x + CONFIG.view.w / 2 - half;
    const right = cam.x + CONFIG.view.w / 2 + half;
    if (cx < left) cam.x -= left - cx;
    else if (cx > right) cam.x += cx - right;
  }
  cam.x = clamp(cam.x, 0, maxX);
  cam.y = y;
}
