// 한 스테이지의 진행: 플레이어, 적, 전투, 체력·목숨, 시간, 체크포인트, 클리어.
// DOM과 Canvas를 쓰지 않는다.
import { parseLevel, spawnPoint, isFallen } from './level.js?v=0.1.5';
import { createPlayer, updatePlayer, attackBox } from './player.js?v=0.1.5';
import { createEnemy, updateEnemy, ENEMY_TYPES } from './enemy.js?v=0.1.5';
import { createScore, addScore, killScore } from './score.js?v=0.1.5';
import { aabbOverlap } from './collision.js?v=0.1.5';
import { CONFIG } from '../config.js?v=0.1.5';

const T = CONFIG.tile;
const H = CONFIG.health;
const F = CONFIG.feel;

// stageIndex: 0부터. 제한 시간을 고르는 데 쓴다.
export function createGame(rows, stageIndex = 0) {
  const level = parseLevel(rows);
  const start = spawnPoint(level.playerStart, CONFIG.player.w, CONFIG.player.h);
  const g = {
    level,
    stageIndex,
    timeLimit: CONFIG.stageTime[stageIndex] ?? CONFIG.stageTime[0],
    player: null,
    enemies: [],
    particles: [],
    checkpoint: { x: start.x, y: start.y }, // 마지막으로 지난 체크포인트(처음에는 시작 지점)
    status: 'playing', // 'playing' | 'clear' | 'gameover'
    hp: H.max,
    lives: CONFIG.lives,
    invuln: 0, // 남은 무적 시간
    knockback: 0, // 남은 넉백 시간(이동 입력 무시)
    time: 0, // 남은 시간
    score: createScore(),
    hitstop: 0, // 남은 히트스톱 프레임
    shake: 0, // 남은 화면 흔들림 시간
    deaths: 0, // 잃은 목숨 수
    epoch: 0, // 리스폰·다시 시작할 때마다 1씩 늘어난다(카메라를 바로 옮길 때 사용)
    jumpHeld: false, // 클리어·게임오버 후 다시 시작하는 입력의 눌린 순간 감지용
  };
  resetStage(g);
  return g;
}

function spawnEnemies(g) {
  g.enemies = g.level.entities
    .filter((e) => ENEMY_TYPES.includes(e.type))
    .map((e) => createEnemy(e.type, e));
}

// 시작 지점부터 새로 시작한다(점수·목숨 초기화)
function resetStage(g) {
  const start = spawnPoint(g.level.playerStart, CONFIG.player.w, CONFIG.player.h);
  g.checkpoint = { x: start.x, y: start.y };
  g.player = createPlayer(start.x, start.y);
  g.status = 'playing';
  g.hp = H.max;
  g.lives = CONFIG.lives;
  g.invuln = 0;
  g.knockback = 0;
  g.time = g.timeLimit;
  g.score = createScore();
  g.hitstop = 0;
  g.shake = 0;
  g.deaths = 0;
  g.particles = [];
  spawnEnemies(g);
  g.epoch++;
}

// 체크포인트에서 다시 시작한다(체력·시간 회복, 잠깐 무적)
function respawn(g) {
  const p = g.player;
  p.x = g.checkpoint.x;
  p.y = g.checkpoint.y;
  p.vx = 0;
  p.vy = 0;
  p.onGround = true;
  p.coyoteTimer = 0;
  p.bufferTimer = 0;
  p.attackTimer = 0;
  g.hp = H.max;
  g.time = g.timeLimit;
  g.invuln = H.invuln;
  g.knockback = 0;
  g.epoch++;
}

// 목숨 1개를 잃는다. 0이 되면 게임오버.
export function loseLife(g) {
  g.lives--;
  g.deaths++;
  if (g.lives <= 0) {
    g.lives = 0;
    g.status = 'gameover';
    return;
  }
  respawn(g);
}

// 적과 닿았을 때. 무적 중이면 무시한다. fromX: 부딪힌 상대의 가운데 x(넉백 방향)
export function hurtPlayer(g, fromX) {
  if (g.invuln > 0 || g.status !== 'playing') return false;
  g.hp--;
  if (g.hp <= 0) {
    g.hp = 0;
    loseLife(g);
    return true;
  }
  const p = g.player;
  const dir = p.x + p.w / 2 < fromX ? -1 : 1;
  p.vx = dir * H.knockbackX;
  p.vy = -H.knockbackY;
  p.onGround = false;
  g.invuln = H.invuln;
  g.knockback = H.knockbackTime;
  return true;
}

function killEnemy(g, e) {
  e.alive = false;
  addScore(g.score, killScore(e.type));
  g.hitstop = F.hitstopFrames;
  g.shake = F.shakeTime;
  const cx = e.x + e.w / 2;
  const cy = e.y + e.h / 2;
  for (let i = 0; i < F.particleCount; i++) {
    const a = (i / F.particleCount) * Math.PI * 2;
    g.particles.push({ x: cx, y: cy, vx: Math.cos(a) * F.particleSpeed, vy: Math.sin(a) * F.particleSpeed - F.particleSpeed / 2, life: F.particleLife });
  }
}

function updateParticles(g, dt) {
  for (const s of g.particles) {
    s.life -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += F.particleGravity * dt;
  }
  g.particles = g.particles.filter((s) => s.life > 0);
}

export function updateGame(g, input, dt) {
  const jumpPressed = input.jump && !g.jumpHeld;
  g.jumpHeld = !!input.jump;

  if (g.status !== 'playing') {
    if (jumpPressed) resetStage(g);
    return;
  }

  // 히트스톱: 몇 프레임 동안 세상이 멈춘다(흔들림과 파티클만 진행)
  g.shake = Math.max(0, g.shake - dt);
  updateParticles(g, dt);
  if (g.hitstop > 0) {
    g.hitstop--;
    return;
  }

  g.invuln = Math.max(0, g.invuln - dt);
  g.knockback = Math.max(0, g.knockback - dt);
  g.time = Math.max(0, g.time - dt);

  const p = g.player;
  updatePlayer(p, input, dt, g.level, g.knockback === 0);

  if (isFallen(g.level, p) || g.time <= 0) {
    loseLife(g);
    return;
  }

  for (const e of g.enemies) updateEnemy(e, g.level, dt);

  // 공격 판정: 히트박스에 닿은 적을 처치한다
  const box = attackBox(p);
  if (box) {
    for (const e of g.enemies) if (e.alive && aabbOverlap(box, e)) killEnemy(g, e);
  }

  // 피격 판정
  for (const e of g.enemies) {
    if (e.alive && aabbOverlap(p, e)) {
      hurtPlayer(g, e.x + e.w / 2);
      if (g.status !== 'playing') return;
      break;
    }
  }

  // 적이 맵 아래로 떨어지면 없앤다
  for (const e of g.enemies) if (e.alive && isFallen(g.level, e)) e.alive = false;

  // 체크포인트: 더 앞쪽 것만 갱신한다
  for (const cp of g.level.checkpoints) {
    const rect = { x: cp.tx * T, y: cp.ty * T, w: T, h: T };
    if (aabbOverlap(p, rect)) {
      const s = spawnPoint(cp, p.w, p.h);
      if (s.x > g.checkpoint.x) g.checkpoint = s;
    }
  }

  if (aabbOverlap(p, g.level.goal)) g.status = 'clear';
}

export function restartGame(g) {
  resetStage(g);
}
