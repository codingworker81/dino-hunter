// 아이템: 고기(체력 +1), 뼈다귀(+100), 별(+500), 1UP(목숨 +1). DOM과 Canvas를 쓰지 않는다.
import { CONFIG } from '../config.js?v=0.1.7';

const T = CONFIG.tile;
const I = CONFIG.items;

export const ITEM_TYPES = ['meat', 'bone', 'star', 'oneup'];

// cell 칸의 아래쪽 가운데에 놓는다
export function createItem(type, cell) {
  const s = I.size;
  return {
    type,
    x: cell.tx * T + (T - s) / 2,
    y: (cell.ty + 1) * T - s - 2,
    w: s,
    h: s,
    taken: false,
  };
}

// 아이템 효과를 적용한다. state: { hp, lives, score }. 반환: 얻은 점수
export function applyItem(state, item, addScore) {
  item.taken = true;
  switch (item.type) {
    case 'meat':
      state.hp = Math.min(CONFIG.health.max, state.hp + I.meatHeal);
      return 0;
    case 'bone':
      addScore(I.bone);
      return I.bone;
    case 'star':
      addScore(I.star);
      return I.star;
    case 'oneup':
      state.lives = Math.min(CONFIG.maxLives, state.lives + I.oneup);
      return 0;
    default:
      return 0;
  }
}
