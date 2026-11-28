// 아이템: 고기(체력 +1), 뼈다귀(+100), 별(+500, 무기 +1단계), 1UP(목숨 +1), 돌도끼(무기 +1단계).
// DOM과 Canvas를 쓰지 않는다.
import { CONFIG } from '../config.js?v=0.1.10';

const T = CONFIG.tile;
const I = CONFIG.items;

export const ITEM_TYPES = ['meat', 'bone', 'star', 'oneup', 'axe'];

// 무기를 한 단계 올린다. 올랐으면 true
export function upgradeWeapon(state) {
  const max = CONFIG.weapons.length - 1;
  if (state.weapon >= max) return false;
  state.weapon++;
  return true;
}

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

// 아이템 효과를 적용한다. state: { hp, lives, weapon }. 반환: 얻은 점수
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
      upgradeWeapon(state);
      addScore(I.star);
      return I.star;
    case 'axe':
      if (upgradeWeapon(state)) return 0;
      addScore(I.axeMaxScore); // 이미 최고 단계
      return I.axeMaxScore;
    case 'oneup':
      state.lives = Math.min(CONFIG.maxLives, state.lives + I.oneup);
      return 0;
    default:
      return 0;
  }
}
