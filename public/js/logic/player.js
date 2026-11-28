// 플레이어 이동·점프 로직. DOM과 Canvas를 쓰지 않는다.
import { CONFIG } from '../config.js?v=0.1.1';

const P = CONFIG.player;

export function createPlayer(x = 60, groundY = CONFIG.groundY) {
  return {
    x,
    y: groundY - P.h,
    w: P.w,
    h: P.h,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: true,
    coyoteTimer: 0,
    bufferTimer: 0,
    jumpHeld: false, // 직전 프레임의 점프 입력(눌린 순간 감지용)
    jumpCut: false, // 이번 점프에서 이미 상승 속도를 줄였는가
  };
}

function approach(v, target, delta) {
  if (v < target) return Math.min(v + delta, target);
  if (v > target) return Math.max(v - delta, target);
  return v;
}

// input: { left, right, jump } 현재 눌림 상태. dt: 초. groundY: 임시 바닥(발바닥 y)
export function updatePlayer(p, input, dt, groundY = CONFIG.groundY) {
  const jumpPressed = input.jump && !p.jumpHeld;
  p.jumpHeld = !!input.jump;

  // 가로 이동: 가속/감속
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0) {
    p.vx = approach(p.vx, dir * P.maxSpeed, (p.onGround ? P.groundAccel : P.airAccel) * dt);
    p.facing = dir;
  } else {
    p.vx = approach(p.vx, 0, (p.onGround ? P.groundDecel : P.airDecel) * dt);
  }

  // 코요테 타임과 점프 버퍼
  p.coyoteTimer = p.onGround ? P.coyote : Math.max(0, p.coyoteTimer - dt);
  p.bufferTimer = jumpPressed ? P.jumpBuffer : Math.max(0, p.bufferTimer - dt);

  if (p.bufferTimer > 0 && p.coyoteTimer > 0) {
    p.vy = -P.jumpSpeed;
    p.bufferTimer = 0;
    p.coyoteTimer = 0;
    p.onGround = false;
    p.jumpCut = false;
  }

  // 가변 점프: 상승 중에 키를 떼면 상승 속도를 한 번만 줄인다
  if (!input.jump && p.vy < 0 && !p.jumpCut) {
    p.vy *= P.jumpCut;
    p.jumpCut = true;
  }

  // 중력과 이동
  p.vy = Math.min(p.vy + P.gravity * dt, P.maxFall);
  p.x += p.vx * dt;
  p.y += p.vy * dt;

  // 화면 가장자리(타일맵 도입 전 임시 벽)
  if (p.x < 0) {
    p.x = 0;
    p.vx = 0;
  } else if (p.x + p.w > CONFIG.view.w) {
    p.x = CONFIG.view.w - p.w;
    p.vx = 0;
  }

  // 임시 바닥
  if (p.y + p.h >= groundY) {
    p.y = groundY - p.h;
    p.vy = 0;
    p.onGround = true;
  } else {
    p.onGround = false;
  }
}
