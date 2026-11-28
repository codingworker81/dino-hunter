// 점수 집계. DOM과 Canvas를 쓰지 않는다.
import { CONFIG } from '../config.js?v=0.1.10';

export function createScore() {
  return { value: 0 };
}

export function addScore(score, points) {
  score.value += Math.max(0, Math.round(points));
  return score.value;
}

// 적 종류별 처치 점수
export function killScore(type) {
  const e = CONFIG.enemies[type];
  return e ? e.score : 0;
}
