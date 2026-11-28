// 테스트용 작은 레벨 생성기. 가로 40칸 x 세로 9칸, 땅 윗면은 y = 7*16 = 112.
import { parseLevel } from '../public/js/logic/level.js';

export const T = 16;
export const GROUND_TOP = 7 * T;

// groundCols: [from, to] 구간에만 땅(7~8행). extra: { 행번호: (문자열 한 줄) } 로 덮어쓰기
export function makeLevel({ groundCols = [0, 39], extra = {} } = {}) {
  const W = 40;
  const rows = [];
  for (let r = 0; r < 9; r++) {
    let row = '.'.repeat(W);
    if (r >= 7) {
      row = Array.from({ length: W }, (_, c) => (c >= groundCols[0] && c <= groundCols[1] ? '#' : '.')).join('');
    }
    if (extra[r]) row = extra[r];
    rows.push(row);
  }
  // 필수 기호: 시작(P)과 골(G)
  if (!rows.some((r) => r.includes('P'))) rows[6] = setChar(rows[6], 2, 'P');
  if (!rows.some((r) => r.includes('G'))) rows[6] = setChar(rows[6], 38, 'G');
  return parseLevel(rows);
}

export function setChar(row, i, ch) {
  return row.slice(0, i) + ch + row.slice(i + 1);
}
