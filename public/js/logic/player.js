// 플레이어 이동·점프 로직. DOM과 Canvas를 쓰지 않는다.
import { CONFIG } from '../config.js?v=0.1.10';
import { moveAndCollide } from './collision.js?v=0.1.10';

const P = CONFIG.player;

export function createPlayer(x = 0, y = 0) {
  return {
    x,
    y,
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
    attackHeld: false, // 직전 프레임의 공격 입력
    attackTimer: 0, // 남은 히트박스 유지 시간(0보다 크면 휘두르는 중)
    attackCooldown: 0, // 다음 공격까지 남은 시간
    weapon: 0, // 무기 단계(CONFIG.weapons 번호)
  };
}

// 공격을 시작할 수 있으면 시작한다. 공격 키를 새로 누른 순간에만 동작한다.
// 반환: 이번 프레임에 공격을 시작했는가
function updateAttack(p, input, dt) {
  const A = CONFIG.attack;
  const pressed = input.attack && !p.attackHeld;
  p.attackHeld = !!input.attack;
  // 부동소수점 오차로 아주 작은 값이 남지 않게 한다
  const tick = (v) => (v - dt > 1e-9 ? v - dt : 0);
  p.attackTimer = tick(p.attackTimer);
  p.attackCooldown = tick(p.attackCooldown);
  if (pressed && p.attackCooldown === 0) {
    p.attackTimer = A.duration;
    p.attackCooldown = weaponOf(p).cooldown;
    return true;
  }
  return false;
}

export function weaponOf(p) {
  const W = CONFIG.weapons;
  return W[Math.max(0, Math.min(W.length - 1, p.weapon || 0))];
}

// 휘두르는 중일 때 몸 앞쪽 히트박스, 아니면 null. 폭은 무기 사거리
export function attackBox(p) {
  if (p.attackTimer <= 0) return null;
  const A = CONFIG.attack;
  const reach = weaponOf(p).reach;
  const x = p.facing > 0 ? p.x + p.w : p.x - reach;
  return { x, y: p.y + 2, w: reach, h: A.h };
}

function approach(v, target, delta) {
  if (v < target) return Math.min(v + delta, target);
  if (v > target) return Math.max(v - delta, target);
  return v;
}

// input: { left, right, jump, attack } 현재 눌림 상태. dt: 초. level: parseLevel 결과
// control이 false이면(넉백 중) 좌우 입력을 무시한다.
// 반환: { jumped, attacked } 이번 프레임에 점프·공격을 시작했는가(효과음용)
export function updatePlayer(p, input, dt, level, control = true) {
  const jumpPressed = input.jump && !p.jumpHeld;
  p.jumpHeld = !!input.jump;
  const attacked = updateAttack(p, input, dt);
  let jumped = false;

  // 가로 이동: 가속/감속
  const dir = control ? (input.right ? 1 : 0) - (input.left ? 1 : 0) : 0;
  if (dir !== 0) {
    p.vx = approach(p.vx, dir * P.maxSpeed, (p.onGround ? P.groundAccel : P.airAccel) * dt);
    p.facing = dir;
  } else if (control) {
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
    jumped = true;
  }

  // 가변 점프: 상승 중에 키를 떼면 상승 속도를 한 번만 줄인다
  if (!input.jump && p.vy < 0 && !p.jumpCut) {
    p.vy *= P.jumpCut;
    p.jumpCut = true;
  }

  // 중력과 이동(축별 분리 충돌)
  p.vy = Math.min(p.vy + P.gravity * dt, P.maxFall);
  const hit = moveAndCollide(p, level, dt);
  p.onGround = hit.onGround;
  return { jumped, attacked };
}
