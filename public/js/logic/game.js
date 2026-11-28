// 게임 진행: 스테이지, 플레이어, 적, 아이템, 함정, 전투, 체력·목숨, 시간, 체크포인트, 클리어.
// DOM과 Canvas를 쓰지 않는다.
import { parseLevel, spawnPoint, isFallen } from './level.js?v=0.1.10';
import { createPlayer, updatePlayer, attackBox, weaponOf } from './player.js?v=0.1.10';
import { createEnemy, updateEnemy, ENEMY_TYPES } from './enemy.js?v=0.1.10';
import { createItem, applyItem, ITEM_TYPES } from './item.js?v=0.1.10';
import {
  touchingSpike,
  touchingLava,
  stepOnCrumble,
  updateCrumble,
  resetCrumble,
  createRockSpawner,
  updateRocks,
  resetRocks,
} from './trap.js?v=0.1.10';
import { createScore, addScore, killScore } from './score.js?v=0.1.10';
import { createBoss, updateBoss, hitBoss, bossHurts } from './boss.js?v=0.1.10';
import { aabbOverlap } from './collision.js?v=0.1.10';
import { CONFIG } from '../config.js?v=0.1.10';

const T = CONFIG.tile;
const H = CONFIG.health;
const F = CONFIG.feel;

// stages: [{ rows, theme, name }] 또는 타일맵 한 개(문자열 배열)
function normalizeStages(stages) {
  if (typeof stages[0] === 'string') return [{ rows: stages, theme: 'forest', name: '' }];
  return stages;
}

// stageIndex: 시작할 스테이지(0부터). 제한 시간도 이 번호로 고른다.
export function createGame(stages, stageIndex = 0) {
  const g = {
    stages: normalizeStages(stages),
    stageIndex,
    level: null,
    theme: 'forest',
    timeLimit: 0,
    player: null,
    enemies: [],
    items: [],
    spawners: [],
    particles: [],
    checkpoint: null, // 마지막으로 지난 체크포인트(처음에는 시작 지점)
    status: 'playing', // 'playing' | 'clear' | 'gameover' | 'allclear' | 'ending'
    arena: null, // 보스전 공간 { x, w, floorY } (보스 스테이지에만)
    arenaLocked: false, // 보스전이 시작되어 카메라와 입구가 잠겼는가
    boss: null,
    hp: H.max,
    lives: CONFIG.lives,
    weapon: 0, // 무기 단계. 스테이지를 넘어가도 유지된다
    notice: null, // 화면 가운데 알림 { text, time }
    invuln: 0, // 남은 무적 시간
    knockback: 0, // 남은 넉백 시간(이동 입력 무시)
    time: 0, // 남은 시간
    timeBonus: 0, // 직전 클리어의 남은 시간 보너스
    score: createScore(),
    hitstop: 0, // 남은 히트스톱 프레임
    shake: 0, // 남은 화면 흔들림 시간
    deaths: 0, // 잃은 목숨 수
    epoch: 0, // 스테이지 시작·리스폰마다 1씩 늘어난다(카메라를 바로 옮길 때 사용)
    jumpHeld: false, // 클리어·게임오버 후 다음 진행 입력의 눌린 순간 감지용
    // 효과음·연출용 이벤트. 로직이 쌓고 main이 읽은 뒤 비운다.
    // 'jump' 'swing' 'kill' 'hurt' 'lose' 'gameover' 'item' 'weapon' 'bossHit' 'thud' 'roar' 'rock' 'clear' 'ending'
    events: [],
  };
  loadStage(g, stageIndex);
  return g;
}

// 스테이지를 처음 상태로 불러온다. 점수·목숨·체력은 건드리지 않는다.
function loadStage(g, index) {
  const def = g.stages[Math.min(index, g.stages.length - 1)];
  g.stageIndex = index;
  g.level = parseLevel(def.rows);
  g.theme = def.theme || 'forest';
  g.timeLimit = CONFIG.stageTime[index] ?? CONFIG.stageTime[CONFIG.stageTime.length - 1];
  const start = spawnPoint(g.level.playerStart, CONFIG.player.w, CONFIG.player.h);
  g.checkpoint = { x: start.x, y: start.y };
  g.player = createPlayer(start.x, start.y);
  g.player.weapon = g.weapon;
  g.status = 'playing';
  g.invuln = 0;
  g.knockback = 0;
  g.time = g.timeLimit;
  g.timeBonus = 0;
  g.hitstop = 0;
  g.shake = 0;
  g.particles = [];
  const ents = g.level.entities;
  g.enemies = ents.filter((e) => ENEMY_TYPES.includes(e.type)).map((e) => createEnemy(e.type, e));
  g.items = ents.filter((e) => ITEM_TYPES.includes(e.type)).map((e) => createItem(e.type, e));
  g.spawners = ents.filter((e) => e.type === 'rock').map((e) => createRockSpawner(e));
  const bs = g.level.bossStart;
  g.arena = bs ? { x: bs.tx * T, w: g.level.pixelW - bs.tx * T, floorY: (bs.ty + 1) * T } : null;
  resetBoss(g);
  g.epoch++;
}

function resetBoss(g) {
  g.arenaLocked = false;
  g.boss = null;
}

// 처음(스테이지 1)부터 새로 시작한다
function newGame(g) {
  g.hp = H.max;
  g.lives = CONFIG.lives;
  g.weapon = 0;
  g.notice = null;
  g.score = createScore();
  g.deaths = 0;
  loadStage(g, 0);
}

// 체크포인트에서 다시 시작한다(체력·시간 회복, 잠깐 무적, 함정 초기화)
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
  resetCrumble(g.level);
  for (const s of g.spawners) resetRocks(s);
  resetBoss(g); // 보스전 중에 목숨을 잃으면 보스도 처음 상태로
  g.epoch++;
}

// 목숨 1개를 잃는다. 무기도 한 단계 내려간다. 0이 되면 게임오버.
export function loseLife(g) {
  g.lives--;
  g.deaths++;
  g.events.push('lose');
  if (g.weapon > 0) setWeapon(g, g.weapon - 1);
  if (g.lives <= 0) {
    g.lives = 0;
    g.status = 'gameover';
    g.events.push('gameover');
    return;
  }
  respawn(g);
}

// 적·함정에 닿았을 때. 무적 중이면 무시한다. fromX: 부딪힌 상대의 가운데 x(넉백 방향)
export function hurtPlayer(g, fromX) {
  if (g.invuln > 0 || g.status !== 'playing') return false;
  g.hp--;
  g.events.push('hurt');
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

function setWeapon(g, level) {
  g.weapon = level;
  g.player.weapon = level;
  g.notice = { text: CONFIG.weapons[level].name, time: CONFIG.items.noticeTime };
}

function burst(g, cx, cy) {
  for (let i = 0; i < F.particleCount; i++) {
    const a = (i / F.particleCount) * Math.PI * 2;
    g.particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(a) * F.particleSpeed,
      vy: Math.sin(a) * F.particleSpeed - F.particleSpeed / 2,
      life: F.particleLife,
    });
  }
}

function killEnemy(g, e) {
  e.alive = false;
  g.events.push('kill');
  addScore(g.score, killScore(e.type));
  g.hitstop = F.hitstopFrames;
  g.shake = F.shakeTime;
  burst(g, e.x + e.w / 2, e.y + e.h / 2);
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

// 골에 닿았을 때: 남은 시간 보너스를 더하고 클리어 상태가 된다
function clearStage(g) {
  g.timeBonus = Math.ceil(g.time) * CONFIG.timeBonusPerSec;
  addScore(g.score, g.timeBonus);
  g.status = 'clear';
  g.events.push('clear');
}

// 보스를 쓰러뜨렸을 때: 보스 점수와 남은 시간 보너스를 더하고 엔딩으로
function finishBoss(g) {
  addScore(g.score, CONFIG.boss.score);
  g.timeBonus = Math.ceil(g.time) * CONFIG.timeBonusPerSec;
  addScore(g.score, g.timeBonus);
  g.status = 'ending';
  g.events.push('ending');
}

function updateBossFight(g, dt) {
  const p = g.player;
  const a = g.arena;
  if (!g.arenaLocked && p.x >= a.x + CONFIG.boss.activateDepth) {
    g.arenaLocked = true;
    g.boss = createBoss(a);
    // 보스전은 1:1: 아레나 안에 있던 일반 적은 사라진다
    for (const e of g.enemies) if (e.alive && e.x + e.w > a.x) e.alive = false;
  }
  if (!g.arenaLocked) return;
  // 아레나 밖의 적은 경계에서 되돌아간다
  for (const e of g.enemies) {
    if (e.alive && e.x + e.w > a.x) {
      e.x = a.x - e.w;
      e.dir = -1;
    }
  }
  // 입구가 닫힌다: 아레나 왼쪽으로 나갈 수 없다
  if (p.x < a.x) {
    p.x = a.x;
    if (p.vx < 0) p.vx = 0;
  }
  const b = g.boss;
  for (const ev of updateBoss(b, dt, g.level, p)) {
    if (ev === 'land' || ev === 'wall') {
      g.shake = F.shakeTime * 2;
      g.events.push('thud');
    }
    if (ev === 'roar' || ev === 'rock') g.events.push(ev);
    if (ev === 'dead') finishBoss(g);
  }
}

// 클리어 화면에서 다음 스테이지로. 마지막 스테이지였다면 전체 클리어.
export function nextStage(g) {
  if (g.stageIndex + 1 < g.stages.length) loadStage(g, g.stageIndex + 1);
  else g.status = 'allclear';
}

export function updateGame(g, input, dt) {
  const jumpPressed = input.jump && !g.jumpHeld;
  g.jumpHeld = !!input.jump;

  if (g.status !== 'playing') {
    if (!jumpPressed) return;
    if (g.status === 'clear') nextStage(g);
    else newGame(g); // 게임오버, 전체 클리어, 엔딩
    return;
  }

  // 히트스톱: 몇 프레임 동안 세상이 멈춘다(흔들림과 파티클만 진행)
  g.shake = Math.max(0, g.shake - dt);
  updateParticles(g, dt);
  if (g.hitstop > 0) {
    g.hitstop--;
    return;
  }

  if (g.notice) {
    g.notice.time -= dt;
    if (g.notice.time <= 0) g.notice = null;
  }
  g.invuln = Math.max(0, g.invuln - dt);
  g.knockback = Math.max(0, g.knockback - dt);
  g.time = Math.max(0, g.time - dt);

  const p = g.player;
  const level = g.level;
  const act = updatePlayer(p, input, dt, level, g.knockback === 0);
  if (act.jumped) g.events.push('jump');
  if (act.attacked) g.events.push('swing');
  if (p.onGround) stepOnCrumble(level, p);
  updateCrumble(level, dt, [p]);

  if (isFallen(level, p) || touchingLava(level, p) || g.time <= 0) {
    loseLife(g);
    return;
  }

  for (const e of g.enemies) updateEnemy(e, level, dt);
  if (g.arena) {
    updateBossFight(g, dt);
    if (g.status !== 'playing') return;
  }
  for (const s of g.spawners) updateRocks(s, level, dt, p);

  // 공격 판정: 히트박스에 닿은 적을 처치한다(바위는 부서지지 않는다)
  const box = attackBox(p);
  if (box) {
    for (const e of g.enemies) if (e.alive && aabbOverlap(box, e)) killEnemy(g, e);
    const b = g.boss;
    if (b && aabbOverlap(box, b) && hitBoss(b, weaponOf(p).bossDamage)) {
      g.hitstop = F.hitstopFrames;
      g.shake = F.shakeTime;
      g.events.push('bossHit');
      burst(g, box.x + box.w / 2, box.y + box.h / 2);
    }
  }

  // 아이템
  for (const it of g.items) {
    if (it.taken || !aabbOverlap(p, it)) continue;
    const before = g.weapon;
    applyItem(g, it, (pts) => addScore(g.score, pts));
    g.events.push(g.weapon !== before ? 'weapon' : 'item');
    if (g.weapon !== before) setWeapon(g, g.weapon);
    burst(g, it.x + it.w / 2, it.y + it.h / 2);
  }

  // 피격 판정: 적, 바위, 가시
  let hitFrom = null;
  for (const e of g.enemies) if (hitFrom === null && e.alive && aabbOverlap(p, e)) hitFrom = e.x + e.w / 2;
  for (const s of g.spawners) for (const r of s.rocks) if (hitFrom === null && aabbOverlap(p, r)) hitFrom = r.x + r.w / 2;
  const b = g.boss;
  if (b && hitFrom === null && bossHurts(b)) {
    if (aabbOverlap(p, b)) hitFrom = b.x + b.w / 2;
    else if (b.tailBox && aabbOverlap(p, b.tailBox)) hitFrom = b.x + b.w / 2;
    else for (const r of b.rocks) if (hitFrom === null && aabbOverlap(p, r)) hitFrom = r.x + r.w / 2;
  }
  if (hitFrom === null) hitFrom = touchingSpike(level, p);
  if (hitFrom !== null) {
    hurtPlayer(g, hitFrom);
    if (g.status !== 'playing') return;
  }

  // 적이 맵 아래로 떨어지거나 용암에 빠지면 없앤다
  for (const e of g.enemies) if (e.alive && (isFallen(level, e) || touchingLava(level, e))) e.alive = false;

  // 체크포인트: 더 앞쪽 것만 갱신한다
  for (const cp of level.checkpoints) {
    const rect = { x: cp.tx * T, y: cp.ty * T, w: T, h: T };
    if (aabbOverlap(p, rect)) {
      const s = spawnPoint(cp, p.w, p.h);
      if (s.x > g.checkpoint.x) g.checkpoint = s;
    }
  }

  if (level.goal && aabbOverlap(p, level.goal)) clearStage(g);
}

export function restartGame(g) {
  newGame(g);
}
