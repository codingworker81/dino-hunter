// 상태에 맞는 스프라이트 프레임을 고른다. 순수 함수(DOM 없음, 테스트 가능).
import { CONFIG } from '../config.js?v=0.1.10';
import { PLAYER_SETS, WALKER, PTERODACTYL, ITEMS, ROCKS, BOSS } from './sprite-data.js?v=0.1.10';

const WALK_STEP_PX = 5; // 이만큼 움직일 때마다 걷기 프레임이 바뀐다
const BLINK_EVERY = 3; // 눈 깜빡임 주기(초)
const BLINK_TIME = 0.12;

// p: 플레이어, opts: { hurt: 넉백 중인가, time: 화면 시계(초) }
export function playerFrame(p, { hurt = false, time = 0 } = {}) {
  // 무기 단계에 맞는 몽둥이를 든 프레임 묶음
  const PLAYER = PLAYER_SETS[Math.max(0, Math.min(PLAYER_SETS.length - 1, p.weapon || 0))];
  if (hurt) return PLAYER.hurt;
  if (p.attackTimer > 0) {
    const k = 1 - p.attackTimer / CONFIG.attack.duration;
    return k < 0.35 ? PLAYER.attackRaise : PLAYER.attackSwing;
  }
  if (!p.onGround) return p.vy < 0 ? PLAYER.jump : PLAYER.fall;
  if (Math.abs(p.vx) > 5) {
    const i = Math.floor(Math.abs(p.x) / WALK_STEP_PX) % PLAYER.walk.length;
    return PLAYER.walk[i];
  }
  return time % BLINK_EVERY < BLINK_TIME ? PLAYER.blink : PLAYER.idle;
}

export function walkerFrame(e) {
  return WALKER.walk[Math.floor(Math.abs(e.x) / 4) % WALKER.walk.length];
}

export function pterodactylFrame(e) {
  return PTERODACTYL.fly[Math.sin(e.t * 12) > 0 ? 0 : 1];
}

export function itemFrame(item) {
  return ITEMS[item.type];
}

// 굴러간 각도에 따라 반 바퀴마다 프레임을 바꾼다
export function rockFrame(rock) {
  const i = Math.floor(Math.abs(rock.roll) / Math.PI) % ROCKS.roll.length;
  return ROCKS.roll[i];
}
// 보스: 상태에 따라 고른다. 돌진 중에는 이동 거리에 따라 걷는 프레임을 번갈아 쓴다.
export function bossFrame(b) {
  switch (b.state) {
    case 'chargeWarn':
    case 'tailWarn':
      return BOSS.crouch;
    case 'charge':
      return Math.floor(Math.abs(b.x) / 8) % 2 ? BOSS.step : BOSS.stand;
    case 'tail':
      return BOSS.tail;
    case 'roarWarn':
    case 'roar':
      return BOSS.roar;
    default:
      return BOSS.stand;
  }
}