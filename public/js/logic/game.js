// 한 스테이지의 진행: 플레이어, 체크포인트, 낙사 리스폰, 클리어. DOM과 Canvas를 쓰지 않는다.
import { parseLevel, spawnPoint, isFallen } from './level.js?v=0.1.2';
import { createPlayer, updatePlayer } from './player.js?v=0.1.2';
import { aabbOverlap } from './collision.js?v=0.1.2';
import { CONFIG } from '../config.js?v=0.1.2';

const T = CONFIG.tile;

export function createGame(rows) {
  const level = parseLevel(rows);
  const start = spawnPoint(level.playerStart, CONFIG.player.w, CONFIG.player.h);
  return {
    level,
    player: createPlayer(start.x, start.y),
    checkpoint: { x: start.x, y: start.y }, // 마지막으로 지난 체크포인트(처음에는 시작 지점)
    status: 'playing', // 'playing' | 'clear'
    deaths: 0,
    epoch: 0, // 리스폰·다시 시작할 때마다 1씩 늘어난다(카메라를 바로 옮길 때 사용)
    jumpHeld: false, // 클리어 후 다시 시작하는 입력의 눌린 순간 감지용
  };
}

function respawn(g) {
  const p = g.player;
  p.x = g.checkpoint.x;
  p.y = g.checkpoint.y;
  p.vx = 0;
  p.vy = 0;
  p.onGround = true;
  p.coyoteTimer = 0;
  p.bufferTimer = 0;
  g.deaths++;
  g.epoch++;
}

export function updateGame(g, input, dt) {
  const jumpPressed = input.jump && !g.jumpHeld;
  g.jumpHeld = !!input.jump;

  if (g.status === 'clear') {
    if (jumpPressed) restartGame(g);
    return;
  }

  updatePlayer(g.player, input, dt, g.level);
  const p = g.player;

  if (isFallen(g.level, p)) {
    respawn(g);
    return;
  }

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
  const start = spawnPoint(g.level.playerStart, CONFIG.player.w, CONFIG.player.h);
  g.checkpoint = { x: start.x, y: start.y };
  g.status = 'playing';
  respawn(g);
  g.deaths = 0;
}
