// 픽셀 스프라이트 데이터(순수 데이터, DOM 없음). 그림은 모두 오른쪽을 보는 방향으로 그린다.
// 한 글자 = 한 픽셀. '.'은 투명, 나머지 글자는 PALETTE의 색이다.
// 프레임: { w, h, ax, rows }. ax는 몸 가운데 열(좌우 반전과 위치 맞춤의 기준).
// 미리보기: node tools/preview-sprites.js → tools/out/sprites.png

export const PALETTE = {
  k: '#24160c', // 외곽선
  h: '#5b3216', // 머리카락
  H: '#3e2110', // 머리카락 그림자
  s: '#eaa877', // 피부
  S: '#c07d4f', // 피부 그림자
  w: '#ffffff', // 눈 흰자
  m: '#a83232', // 입
  f: '#d98b35', // 털옷
  F: '#9c5a1c', // 털옷 무늬
  c: '#b07a44', // 몽둥이
  C: '#7a4d24', // 몽둥이 그림자
  g: '#4caf50', // 공룡 몸
  G: '#2e7d32', // 공룡 무늬
  b: '#c5e1a5', // 공룡 배
  p: '#9b6bb5', // 익룡 몸
  P: '#6a4485', // 익룡 날개 막
  y: '#f2b134', // 부리
  r: '#d84343', // 볏
  M: '#c0523a', // 고기
  L: '#e88466', // 고기 밝은 부분
  n: '#f4ecd8', // 뼈
  N: '#c9bfa8', // 뼈 그림자
  Y: '#ffd23f', // 별
  O: '#e09a1a', // 별 그림자
  q: '#8a7d74', // 바위
  Q: '#5e524b', // 바위 그림자
  t: '#a4532c', // 티라노 몸
  T: '#6e3519', // 티라노 무늬·그림자
  u: '#e6b98a', // 티라노 배
  e: '#ffd23f', // 티라노 눈
};

// 부품을 겹쳐 한 프레임을 만든다. parts: [rows, x, y] 순서대로 그리며 '.'은 아래를 가리지 않는다.
export function compose(w, h, ax, parts) {
  const grid = Array.from({ length: h }, () => Array(w).fill('.'));
  for (const [rows, ox, oy] of parts) {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        const gx = ox + x;
        const gy = oy + y;
        if (ch !== '.' && gx >= 0 && gx < w && gy >= 0 && gy < h) grid[gy][gx] = ch;
      }
    });
  }
  return { w, h, ax, rows: grid.map((r) => r.join('')) };
}

// ---------------- 원시인(플레이어) ----------------
const HEAD = [
  '....kkkkkk',
  '..kkhhhhhhkk',
  '.khhhHhhhhhhk',
  'khhhhhhhHhhhhk',
  'khHhhhhhhhhhhk',
  'khhhhhksssssk',
  '.khhhksssssssk',
  '.khhksssswkssk',
  '..khkssssssssk',
  '..khksssssssk',
  '...kkSsskkkkk',
  '....kkkkkk',
];
const HEAD_BLINK = HEAD.map((r) => r.replace('wk', 'kk'));
const HEAD_HURT = HEAD.map((r) => r.replace('wk', 'kk').replace('Ssskkkkk', 'Sskmmmkk'));

const TORSO = [
  '...kfffffk',
  '..kfFfffFfk',
  '.ksffffffFsk',
  '.ksfFffffffsk',
  '.kSfffFffffSk',
  '..kkfffffFkk',
  '...kfFfffFk',
];

const LEGS = {
  stand: [
    '...kssk.kssk',
    '...kssk.kssk',
    '...kSsk.kSsk',
    '...ksssk.ksssk',
    '...kkkkk.kkkkk',
  ],
  stride: [
    '...kssk..kssk',
    '..kssk....kssk',
    '..kSsk....kSsk',
    '.ksssk.....ksssk',
    '.kkkkk.....kkkkk',
  ],
  pass: [
    '....ksskssk',
    '....ksskssk',
    '....kSsSsk',
    '....ksssssk',
    '....kkkkkkk',
  ],
  tuck: [
    '..ksssk.ksssk',
    '..kSssk.kSssk',
    '..kkkkk.kkkkk',
  ],
};

const CLUB_UP = [
  '.kkk.',
  'kcccC',
  'kcCcC',
  'kcccC',
  '.kCk.',
  '.kck.',
  '.kck.',
  '.kck.',
  '.kck.',
];
// 뒷손에 쥐고 끄는 몽둥이(위 오른쪽 끝이 손)
const CLUB_DRAG = [
  '.....kk',
  '....kck',
  '...kck',
  '..kck',
  '.kcCk',
  'kcccCk',
  'kcCccC',
  'kcccCk',
  '.kkkk',
];
const CLUB_SWING = [
  '.........kkkk',
  'kkkkkkkkkccccC',
  'kccccccccCcCcC',
  'kkkkkkkkkccccC',
  '.........kkkk',
];

const BX = 5; // 몸 시작 열(왼쪽에 몽둥이 자리)
const PW = 40; // 가장 긴 몽둥이(불 몽둥이)를 휘둘러도 잘리지 않는 폭
const PH = 24;
const PAX = BX + 6;

// 무기별 몽둥이: 손잡이는 그대로 두고 머리 부분(isHead) 색만 바꾼다.
//   0 나무 몽둥이(c/C), 1 돌도끼(q/Q 회색 돌), 2 불 몽둥이(Y/O 불꽃색)
function recolorHead(rows, isHead, map) {
  return rows.map((row, y) => [...row].map((ch, x) => (isHead(x, y) && map[ch] ? map[ch] : ch)).join(''));
}
const HEAD_COLORS = [null, { c: 'q', C: 'Q' }, { c: 'Y', C: 'O' }];
// 휘두를 때 손잡이를 늘려 사거리 차이가 보이게 한다(단계별 추가 칸 수)
const SWING_EXTRA = [0, 6, 9];
const lengthen = (rows, n) => rows.map((r) => r.slice(0, 4) + r[3].repeat(n) + r.slice(4));
const CLUB_SETS = HEAD_COLORS.map((m) =>
  m
    ? {
        drag: recolorHead(CLUB_DRAG, (x, y) => y >= 4, m),
        up: recolorHead(CLUB_UP, (x, y) => y <= 3, m),
        swing: lengthen(recolorHead(CLUB_SWING, (x) => x >= 9, m), SWING_EXTRA[HEAD_COLORS.indexOf(m)]),
      }
    : { drag: CLUB_DRAG, up: CLUB_UP, swing: CLUB_SWING }
);

// club: 'drag'(평소, 뒷손에 쥐고 끈다) | 'up'(머리 뒤로 들어 올림) | 'swing'(앞으로 휘두름)
function caveman({ head = HEAD, legs = LEGS.stand, club = 'drag', clubDy = 0, bodyDy = 0, weapon = 0 }) {
  const set = CLUB_SETS[weapon];
  const legRows = legs.length;
  const parts = [];
  if (club === 'drag') parts.push([set.drag, BX - 4, 14 + clubDy + bodyDy]);
  if (club === 'up') parts.push([set.up, BX - 4, 2 + clubDy]);
  parts.push([head, BX, 0 + bodyDy]);
  parts.push([TORSO, BX, 12 + bodyDy]);
  parts.push([legs, BX, PH - legRows]);
  if (club === 'swing') parts.push([set.swing, BX + 11, 13]);
  return compose(PW, PH, PAX, parts);
}
function playerSet(weapon) {
  const c = (o) => caveman({ ...o, weapon });
  return {
    idle: c({}),
    blink: c({ head: HEAD_BLINK }),
    walk: [
      c({ legs: LEGS.stand }),
      c({ legs: LEGS.stride, clubDy: 1, bodyDy: 1 }),
      c({ legs: LEGS.pass }),
      c({ legs: LEGS.stride, clubDy: 1, bodyDy: 1 }),
    ],
    jump: c({ legs: LEGS.tuck, clubDy: -2 }),
    fall: c({ legs: LEGS.stand, clubDy: -1 }),
    hurt: c({ head: HEAD_HURT, legs: LEGS.tuck, clubDy: -2 }),
    attackRaise: c({ club: 'up' }),
    attackSwing: c({ club: 'swing', legs: LEGS.stride }),
  };
}

// 무기 단계별 원시인 프레임. PLAYER는 1단계(나무 몽둥이)
export const PLAYER_SETS = [playerSet(0), playerSet(1), playerSet(2)];
export const PLAYER = PLAYER_SETS[0];

// ---------------- 걷는 공룡 ----------------
const DINO_BODY = [
  '.............kkkk',
  '............kggggk',
  '............kgggwk',
  '............kggggGk',
  '...........kggggkkk',
  'kk........kgggk',
  'kgk.....kkggggk',
  '.kgkkkkkgggGgggk',
  '..kggGggggGgggGk',
  '...kgggGgggggggk',
  '....kbbbbbbbbbk',
];
const DINO_LEGS = [
  [
    '.....kgk...kgk',
    '.....kGk...kGk',
    '....kkkk..kkkk',
  ],
  [
    '......kgk.kgk',
    '......kGkkGk',
    '.....kkkkkkk',
  ],
];

export const WALKER = {
  walk: DINO_LEGS.map((legs) => compose(19, 14, 10, [[DINO_BODY, 0, 0], [legs, 0, 11]])),
};

// ---------------- 익룡 ----------------
const PTERO_UP = [
  'k...................k',
  'kPk...............kPk',
  '.kPPk...........kPPk..',
  '..kPPPk.......kPPPk..kr',
  '...kPPPPk...kPPPPk..kpk',
  '....kPPPPkkkPPPPk.kppwkyy',
  '.....kpppppppppppppppk',
  '......kkpppppppppkkk',
  '........kkkkkkkkk',
];
const PTERO_DOWN = [
  '.....................kr',
  '....................kpk',
  '..................kppwkyy',
  '......kkkkkkkkkkkkppk',
  '....kkpppppppppppppk',
  '...kPPPPPkpppppkPPPPPk',
  '..kPPPPPk.kkkkk.kPPPPPk',
  '.kPPPPk.........kPPPPk',
  'kPPPk.............kPPPk',
  'kPk.................kPk',
  'kk...................kk',
];

export const PTERODACTYL = {
  fly: [compose(26, 11, 12, [[PTERO_UP, 0, 0]]), compose(26, 11, 12, [[PTERO_DOWN, 0, 0]])],
};

// ---------------- 아이템 ----------------
const MEAT = [
  '.kk.........kk.',
  'knnk.kkkkk.knnk',
  '.knnkMMLMMknnk.',
  '..kkMLLMMMMkk..',
  '...kMMMMMMMk...',
  '..kkMMMMMMMkk..',
  '.knnkMMMMMknnk.',
  'knnk.kkkkk.knnk',
  '.kk.........kk.',
];
const BONE = [
  '.kk......kk.',
  'knnkkkkkknnk',
  '.knnnnnnnnk.',
  'knNkkkkkkNnk',
  '.kk......kk.',
];
const STAR = [
  '.....k.....',
  '....kYk....',
  '....kYk....',
  'kkkkYYYkkkk',
  '.kYYYYYYYk.',
  '..kYYwYYk..',
  '..kYYYYYk..',
  '.kYYOkOYYk.',
  '.kYOk.kOYk.',
  'kYOk...kOYk',
  'kkk.....kkk',
];

const AXE = [
  '..kkkkk.....',
  '.kqqqqQk....',
  'kqqqqqqQk...',
  'kqqQqqqQk...',
  'kqqqqqQQkk..',
  '.kQQQQkcCk..',
  '..kkkkkcCk..',
  '......kcCk..',
  '......kcCk..',
  '......kcCk..',
  '......kcCk..',
  '......kcCk..',
  '......kkkk..',
];

export const ITEMS = {
  meat: compose(15, 9, 7, [[MEAT, 0, 0]]),
  bone: compose(12, 5, 6, [[BONE, 0, 0]]),
  star: compose(11, 11, 5, [[STAR, 0, 0]]),
  oneup: compose(14, 12, 7, [[HEAD, 0, 0]]), // 원시인 얼굴 = 목숨 하나
  axe: compose(12, 13, 6, [[AXE, 0, 0]]), // 돌도끼: 무기 한 단계 업그레이드
};

// ---------------- 굴러오는 바위 ----------------
const ROCK = [
  '....kkkkkk....',
  '..kkqqqqqqkk..',
  '.kqqqQqqqqqqk.',
  '.kqqqqqqqQqqk.',
  'kqqQqqqqqqqqqk',
  'kqqqqqqQqqqqqk',
  'kqqqqqqqqqqQqk',
  'kqQqqqqqqqqqqk',
  'kqqqqqQqqqqqqk',
  'kqqqqqqqqqQqqk',
  '.kqqQqqqqqqqk.',
  '.kqqqqqqQqqQk.',
  '..kkqqqqqqkk..',
  '....kkkkkk....',
];
const ROCK_TURNED = ROCK.map((r) => [...r].reverse().join('')).reverse(); // 반 바퀴 돈 모습

export const ROCKS = {
  roll: [compose(14, 14, 7, [[ROCK, 0, 0]]), compose(14, 14, 7, [[ROCK_TURNED, 0, 0]])],
};

// ---------------- 티라노(보스) ----------------
const REX_HEAD = [
  '......kkkkkkkkkkkk',
  '....kktttttttttttkk',
  '...kttttTttttttttttk',
  '..kttttttttteektttttk',
  '..ktttTtttttkkkttttttk',
  '.ktttttttttttttttttttk',
  '.kttttttttttttttttttttk',
  '.kttTttttttttttttttttk',
  '.ktttttttkkkkkkkkkkkk',
  '.kttttttkwkwkwkwkwkk',
  '.ktttttttttttttttttk',
  '..kttttuuuuuuuuuukk',
  '...kkttttttttkkkk',
  '.....kkkkkkkk',
];
const REX_HEAD_OPEN = [
  '......kkkkkkkkkkkk',
  '....kktttttttttttkk',
  '...kttttTttttttttttk',
  '..kttttttttteektttttk',
  '..ktttTtttttkkkttttttk',
  '.kttttttttttttttttttk',
  '.kttTttttttkkkkkkkkk',
  '.ktttttttkwwkwkwkwk',
  '.kttttttkmmmmmmmm',
  '.kttttttkmmmmmmmmm',
  '.kttttttkmmmmmmmmmk',
  '.kttttttkwkwkwkwkwkk',
  '..kttttuuuuuuuuuuuuk',
  '...kkkkkkkkkkkkkkkk',
];
const REX_BODY = [
  '.........kkkkkkkkkk',
  '......kkkttttttttttkkk',
  '....kktttTttttttTtttttkk',
  '...kttttttttttttttttttttk',
  '..kttTttttttttTttttttttttk',
  '..kttttttttttttttttttttuutk',
  '.ktttttttTtttttttttttuuuutk',
  '.ktttttttttttttttttuuuuuuutk',
  '.kttTtttttttttttttuuuuuuuutk',
  '.ktttttttttTttttttuuuuuuuuk',
  '..kttttttttttttttttuuuuuuk',
  '..kktttttttttttttttttuuuk',
  '....kkkttttttttttttttkk',
  '.......kkkkkkkkkkkkkk',
];
const REX_TAIL = [
  'kk',
  'ktkkk',
  '.kttTkkkk',
  '..ktttttTkkkkk',
  '...kkttttttttTkkkk',
  '.....kkkkktttttttttk',
  '..........kkkkkkkkk',
];
// 꼬리치기: 꼬리를 낮고 길게 휘두른다
const REX_TAIL_SWEEP = [
  '.............kkkkkk',
  '......kkkkkkkttttttk',
  'kkkkkkttttTttttttttk',
  'ktttttttttttttTtkkk',
  '.kkkkkkkkkkkkkkk',
];
const REX_ARM = ['kkk', 'ktkk', '.ktwk', '..kk'];
// 다리 윗부분은 몸통 맨 아랫줄(프레임 열 19~32) 안에서 시작해야 몸과 붙어 보인다. 발톱(w)은 앞(오른쪽)을 향한다.
const REX_LEGS = {
  stand: [
    '.....kttttk..kttttk',
    '.....kttTtk..kttTtk',
    '.....kttttk..kttttk',
    '......kttk....kttk',
    '......kTtk....kTtk',
    '......kttk....kttk',
    '.....kttttwk.kttttwk',
    '.....kkkkkkk.kkkkkkk',
  ],
  step: [
    '.....kttttk..kttttk',
    '....kttTtk....kttTtk',
    '...kttttk......kttttk',
    '..kttk..........kttk',
    '.kTtk...........kTtk',
    '.kttk...........kttk',
    'kttttwk.........kttttwk',
    'kkkkkkk.........kkkkkkk',
  ],
};

const RW = 60;
const RH = 32;
const RAX = 30;
function rex({ head = REX_HEAD, legs = REX_LEGS.stand, tail = REX_TAIL, crouch = 0 }) {
  return compose(RW, RH, RAX, [
    [tail, tail === REX_TAIL ? 0 : 0, tail === REX_TAIL ? 12 + crouch : 19 + crouch],
    [REX_BODY, 12, 10 + crouch],
    [legs, 14, RH - 8],
    [head, 31, 1 + crouch],
    [REX_ARM, 36, 19 + crouch],
  ]);
}

export const BOSS = {
  stand: rex({}),
  step: rex({ legs: REX_LEGS.step }),
  crouch: rex({ crouch: 2 }), // 돌진 예고
  roar: rex({ head: REX_HEAD_OPEN }),
  tail: rex({ tail: REX_TAIL_SWEEP, crouch: 1 }),
};

// 모든 프레임을 이름과 함께 돌려준다(미리보기·테스트용)
export function allFrames() {
  const out = [];
  const add = (name, f) => (Array.isArray(f) ? f.forEach((x, i) => out.push([name + i, x])) : out.push([name, f]));
  PLAYER_SETS.forEach((set, w) => {
    const prefix = ['player.', 'playerAxe.', 'playerFire.'][w];
    for (const [k, v] of Object.entries(set)) add(prefix + k, v);
  });
  for (const [k, v] of Object.entries(WALKER)) add('walker.' + k, v);
  for (const [k, v] of Object.entries(PTERODACTYL)) add('ptero.' + k, v);
  for (const [k, v] of Object.entries(ITEMS)) add('item.' + k, v);
  for (const [k, v] of Object.entries(ROCKS)) add('rock.' + k, v);
  for (const [k, v] of Object.entries(BOSS)) add('boss.' + k, v);
  return out;
}

// 각 프레임에 이름을 붙인다(예: 'player.walk2'). 디버깅과 테스트에서 프레임을 구분하는 데 쓴다.
for (const [name, f] of allFrames()) f.name = name;