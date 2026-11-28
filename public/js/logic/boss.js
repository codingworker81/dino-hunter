// 보스: 거대 티라노. 상태 머신과 패턴. DOM과 Canvas를 쓰지 않는다.
//
//   intro(하늘에서 떨어짐) → idle → chargeWarn → charge → recover
//                          → idle → tailWarn → tail
//                          → idle → roarWarn → roar(낙석) → idle → (반복)
//   체력이 0이 되면 dead → 쓰러지는 연출이 끝나면 alive = false
//
// 패턴마다 예고 동작(…Warn)이 telegraph(0.5초)만큼 있다. 2페이즈(체력 50% 이하)에서는
// 돌진·낙석 속도와 대기 시간이 speedMul(1.3배)만큼 빨라지고, 예고 시간은 그대로다.
import { CONFIG } from '../config.js?v=1.0.0';
import { moveAndCollide } from './collision.js?v=1.0.0';

const B = CONFIG.boss;
export const PATTERNS = ['charge', 'tail', 'roar'];

// arena: { x, w, floorY } 보스전 공간(월드 좌표). floorY는 바닥 윗면 y
export function createBoss(arena) {
  return {
    x: arena.x + arena.w - B.w - B.spawnInset,
    y: arena.floorY - B.h - B.dropFrom,
    w: B.w,
    h: B.h,
    vx: 0,
    vy: 0,
    facing: -1,
    hp: B.hp,
    phase: 1,
    state: 'intro',
    timer: 0,
    pattern: 0, // 다음에 쓸 PATTERNS 번호
    invuln: 0,
    rocks: [], // 떨어지는 돌
    tailBox: null, // 꼬리치기 판정(tail 상태에서만)
    alive: true,
    arena,
  };
}

export function bossSpeed(b) {
  return b.phase === 2 ? B.speedMul : 1;
}

function enter(b, state, timer = 0) {
  b.state = state;
  b.timer = timer;
}

function facePlayer(b, player) {
  const bx = b.x + b.w / 2;
  const px = player.x + player.w / 2;
  b.facing = px < bx ? -1 : 1;
}

function spawnRocks(b, player) {
  const a = b.arena;
  const s = B.rockSize;
  const cx = player.x + player.w / 2;
  const offsets = [0, -1, 1, -2, 2, -3, 3];
  for (let i = 0; i < B.rockCount; i++) {
    let x = cx + offsets[i] * B.rockSpacing - s / 2;
    x = Math.max(a.x + B.edgeMargin, Math.min(a.x + a.w - s - B.edgeMargin, x));
    // 위에서 차례로 떨어지도록 높이를 조금씩 다르게 한다
    b.rocks.push({ x, y: a.floorY - B.rockHeight - i * B.rockStagger, w: s, h: s, vx: 0, vy: 0, alive: true });
  }
}

// 반환: 이번 프레임에 일어난 일 목록('land' 착지, 'wall' 돌진이 벽에 부딪힘, 'roar' 포효·낙석 시작,
//       'rock' 돌이 땅에 닿음, 'dead' 연출 끝)
export function updateBoss(b, dt, level, player) {
  const events = [];
  if (!b.alive) return events;
  const a = b.arena;
  const mul = bossSpeed(b);
  b.invuln = Math.max(0, b.invuln - dt);

  // 떨어지는 돌
  for (const r of b.rocks) {
    r.vy = Math.min(r.vy + CONFIG.enemies.gravity * mul * dt, CONFIG.enemies.maxFall);
    const hit = moveAndCollide(r, level, dt);
    if (hit.onGround) {
      r.alive = false;
      events.push('rock');
    }
  }
  b.rocks = b.rocks.filter((r) => r.alive);

  switch (b.state) {
    case 'intro': {
      b.vx = 0;
      b.vy = Math.min(b.vy + CONFIG.enemies.gravity * dt, CONFIG.enemies.maxFall);
      const hit = moveAndCollide(b, level, dt);
      if (hit.onGround) {
        events.push('land');
        facePlayer(b, player);
        enter(b, 'idle', B.idleTime);
      }
      break;
    }
    case 'idle':
      facePlayer(b, player);
      b.timer -= dt * mul;
      if (b.timer <= 0) {
        const p = PATTERNS[b.pattern];
        b.pattern = (b.pattern + 1) % PATTERNS.length;
        enter(b, p + 'Warn', B.telegraph);
      }
      break;
    case 'chargeWarn':
    case 'tailWarn':
    case 'roarWarn':
      b.timer -= dt;
      if (b.timer <= 0) {
        const p = b.state.replace('Warn', '');
        if (p === 'charge') enter(b, 'charge');
        else if (p === 'tail') enter(b, 'tail', B.tailTime);
        else {
          spawnRocks(b, player);
          events.push('roar');
          enter(b, 'roar', B.roarTime);
        }
      }
      break;
    case 'charge': {
      b.vx = b.facing * B.chargeSpeed * mul;
      b.x += b.vx * dt;
      const left = a.x + 2;
      const right = a.x + a.w - b.w - 2;
      if (b.x <= left || b.x >= right) {
        b.x = Math.max(left, Math.min(right, b.x));
        b.vx = 0;
        events.push('wall');
        enter(b, 'recover', B.recoverTime);
      }
      break;
    }
    case 'recover':
      b.timer -= dt * mul;
      if (b.timer <= 0) enter(b, 'idle', B.idleTime);
      break;
    case 'tail':
      b.timer -= dt;
      if (b.timer <= 0) enter(b, 'idle', B.idleTime);
      break;
    case 'roar':
      b.timer -= dt;
      if (b.timer <= 0) enter(b, 'idle', B.idleTime);
      break;
    case 'dead':
      b.vx = 0;
      b.timer -= dt;
      if (b.timer <= 0) {
        b.alive = false;
        events.push('dead');
      }
      break;
    default:
      break;
  }

  b.tailBox =
    b.state === 'tail'
      ? { x: b.x - B.tailReach, y: b.y + b.h - B.tailH, w: b.w + B.tailReach * 2, h: B.tailH }
      : null;
  return events;
}

// 플레이어의 공격이 맞았을 때. 등장 중·쓰러지는 중·무적 중에는 맞지 않는다. damage: 무기 피해량
export function hitBoss(b, damage = 1) {
  if (!b.alive || b.state === 'intro' || b.state === 'dead' || b.invuln > 0) return false;
  b.hp = Math.max(0, b.hp - damage);
  b.invuln = B.hitInvuln;
  if (b.phase === 1 && b.hp <= B.hp * B.phase2At) b.phase = 2;
  if (b.hp <= 0) {
    b.hp = 0;
    b.rocks = [];
    b.tailBox = null;
    enter(b, 'dead', B.deathTime);
  }
  return true;
}

// 몸에 닿으면 피해를 주는가(쓰러지는 중에는 주지 않는다)
export function bossHurts(b) {
  return b.alive && b.state !== 'dead';
}
