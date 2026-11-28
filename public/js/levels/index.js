// 스테이지 목록. 순서대로 진행한다. theme은 배경과 타일 색을 고른다.
import { STAGE1 } from './stage1.js?v=0.1.10';
import { STAGE2 } from './stage2.js?v=0.1.10';
import { STAGE3 } from './stage3.js?v=0.1.10';

export const STAGES = [
  { name: '숲', theme: 'forest', rows: STAGE1 },
  { name: '동굴', theme: 'cave', rows: STAGE2 },
  { name: '화산', theme: 'volcano', rows: STAGE3 },
];
