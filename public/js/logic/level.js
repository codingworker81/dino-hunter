// 타일맵 파싱과 조회. DOM과 Canvas를 쓰지 않는다. (범례: PRD 5.1)
import { CONFIG } from '../config.js?v=0.1.10';

const T = CONFIG.tile;

// 타일로 남는 기호. '#'과 '='(무너지는 바닥, 떨어지기 전)은 고체, '^'(가시)와 '~'(용암)는 통과한다.
const TILE_CHARS = new Set(['#', '^', '=', '~']);
// 위치만 기록하고 빈칸으로 바꾸는 개체 기호
const ENTITY_TYPES = {
  d: 'walker',
  p: 'pterodactyl',
  r: 'rock',
  m: 'meat',
  o: 'bone',
  '*': 'star',
  U: 'oneup',
  W: 'axe',
};

export function parseLevel(rows) {
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('레벨 데이터가 비어 있습니다');
  const width = rows[0].length;
  const height = rows.length;
  const tiles = [];
  const level = {
    width,
    height,
    tiles,
    playerStart: null,
    checkpoints: [],
    goal: null,
    bossStart: null,
    entities: [],
    crumble: new Map(), // 무너지는 바닥 상태. 키 'tx,ty' → { timer, fallen }
  };
  let goalMin = null;
  let goalMax = null;

  for (let ty = 0; ty < height; ty++) {
    if (rows[ty].length !== width) {
      throw new Error(`${ty + 1}번째 줄 길이(${rows[ty].length})가 ${width}와 다릅니다`);
    }
    const row = [];
    for (let tx = 0; tx < width; tx++) {
      const ch = rows[ty][tx];
      let tile = '.';
      if (TILE_CHARS.has(ch)) tile = ch;
      else if (ch === '.') tile = '.';
      else if (ch === 'P') level.playerStart = { tx, ty };
      else if (ch === 'C') level.checkpoints.push({ tx, ty });
      else if (ch === 'T') level.bossStart = { tx, ty };
      else if (ch === 'G') {
        goalMin = goalMin ? { tx: Math.min(goalMin.tx, tx), ty: Math.min(goalMin.ty, ty) } : { tx, ty };
        goalMax = goalMax ? { tx: Math.max(goalMax.tx, tx), ty: Math.max(goalMax.ty, ty) } : { tx, ty };
      } else if (ENTITY_TYPES[ch]) level.entities.push({ type: ENTITY_TYPES[ch], tx, ty });
      else throw new Error(`알 수 없는 기호 '${ch}' (줄 ${ty + 1}, 칸 ${tx + 1})`);
      row.push(tile);
    }
    tiles.push(row);
  }

  if (!level.playerStart) throw new Error("시작 지점 'P'가 없습니다");
  // 보스 스테이지(T가 있음)는 보스를 쓰러뜨리면 끝나므로 골이 없어도 된다
  if (!goalMin && !level.bossStart) throw new Error("골 'G'가 없습니다");
  level.goal = goalMin
    ? {
        x: goalMin.tx * T,
        y: goalMin.ty * T,
        w: (goalMax.tx - goalMin.tx + 1) * T,
        h: (goalMax.ty - goalMin.ty + 1) * T,
      }
    : null;
  level.pixelW = width * T;
  level.pixelH = height * T;
  return level;
}

// 타일 문자를 돌려준다. 좌우 밖은 벽('#'), 위는 빈칸, 아래(구덩이)도 빈칸이다.
export function tileAt(level, tx, ty) {
  if (tx < 0 || tx >= level.width) return '#';
  if (ty < 0 || ty >= level.height) return '.';
  return level.tiles[ty][tx];
}

export const cellKey = (tx, ty) => tx + ',' + ty;

export function isSolid(level, tx, ty) {
  const t = tileAt(level, tx, ty);
  if (t === '#') return true;
  if (t === '=') {
    const s = level.crumble && level.crumble.get(cellKey(tx, ty));
    return !(s && s.fallen);
  }
  return false;
}

// 칸 좌표의 위치에서 플레이어를 세울 좌표(칸 아래쪽 중앙에 발이 닿음)
export function spawnPoint(cell, w, h) {
  return { x: cell.tx * T + (T - w) / 2, y: (cell.ty + 1) * T - h };
}

// 구덩이에 빠졌는지: 맵 아래로 충분히 내려갔는가
export function isFallen(level, body) {
  return body.y > level.pixelH + T * 2;
}
