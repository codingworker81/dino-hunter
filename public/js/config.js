// 밸런스·수치 상수는 이 파일 한 곳에서 관리한다. (PRD 4.1)
// 길이는 px, 속도는 px/s, 가속도는 px/s², 시간은 초.
export const CONFIG = {
  tile: 16,
  view: { w: 480, h: 270 }, // 논리 해상도
  step: 1 / 60, // 고정 타임스텝
  maxFrameDt: 0.1, // 탭 전환 등으로 큰 dt가 들어오면 이 값으로 자른다
  topbarH: 32, // 상단바 높이(px). 캔버스 크기 계산에서 뺀다
  // 설정 화면에서 고르는 터치 패드 크기(버튼 지름 CSS px)와 투명도
  ui: {
    padSizes: [
      { label: '작게', px: 56 },
      { label: '보통', px: 68 },
      { label: '크게', px: 84 },
    ],
    padOpacities: [
      { label: '연하게', value: 0.4 },
      { label: '보통', value: 0.7 },
      { label: '진하게', value: 0.95 },
    ],
    diagInterval: 0.5, // 진단 표시를 새로 고치는 간격(초)
  },
  camera: {
    deadZoneW: 80, // 화면 가운데 이 폭 안에서는 카메라가 움직이지 않는다
    lockEase: 0.12, // 보스전에서 고정 위치로 옮겨 가는 비율(프레임당)
  },
  player: {
    w: 12,
    h: 20,
    maxSpeed: 110,
    groundAccel: 800,
    groundDecel: 1000,
    airAccel: 500,
    airDecel: 200,
    gravity: 1400,
    jumpSpeed: 400, // 최대 점프 높이 ≈ jumpSpeed² / (2 * gravity) ≈ 57px
    jumpCut: 0.45, // 점프 키를 일찍 떼면 상승 속도에 곱하는 값(가변 점프)
    maxFall: 480, // 한 프레임 이동량이 타일 크기(16px)를 넘지 않게 하는 낙하 속도 상한
    coyote: 0.1,
    jumpBuffer: 0.1,
  },
  attack: {
    duration: 0.15, // 히트박스 유지 시간(사거리·쿨다운은 weapons에서)
    h: 14, // 히트박스 높이(몸 위쪽 기준)
  },
  // 무기 단계. 돌도끼(W) 또는 별(*)을 먹으면 한 단계 오르고, 목숨을 잃으면 한 단계 내려간다.
  weapons: [
    { name: '나무 몽둥이', reach: 16, cooldown: 0.4, bossDamage: 1 },
    { name: '돌도끼', reach: 24, cooldown: 0.3, bossDamage: 1 },
    { name: '불 몽둥이', reach: 28, cooldown: 0.3, bossDamage: 2 },
  ],
  health: {
    max: 3, // 하트 칸 수
    invuln: 1.5, // 피격 후 무적 시간
    knockbackX: 140,
    knockbackY: 220,
    knockbackTime: 0.25, // 넉백 동안 좌우 입력을 무시한다
  },
  lives: 3,
  maxLives: 9, // 1UP으로 늘어나는 목숨의 상한
  stageTime: [150, 180, 210], // 스테이지별 제한 시간. 0이 되면 목숨 1개 감소
  timeBonusPerSec: 10, // 클리어 시 남은 1초당 점수
  items: {
    size: 12, // 아이템 판정 크기(정사각형)
    meatHeal: 1,
    bone: 100,
    star: 500,
    oneup: 1,
    axeMaxScore: 300, // 무기가 이미 최고 단계일 때 돌도끼를 먹으면 받는 점수
    noticeTime: 1.2, // 무기가 바뀔 때 화면 가운데 알림 시간
  },
  traps: {
    crumbleDelay: 0.5, // 무너지는 바닥: 밟고 이 시간 뒤 떨어진다
    crumbleRestore: 3, // 떨어진 뒤 이 시간 뒤 복구된다
    spikeH: 8, // 가시 판정 높이(타일 아래쪽부터)
    spikeInset: 2, // 가시 판정의 좌우 여백
    lavaInset: 4, // 용암 판정은 타일 위쪽에서 이만큼 아래부터
    rock: { size: 14, speed: 90, interval: 2.6, range: 300, maxAlive: 2 },
  },
  boss: {
    w: 40,
    h: 28,
    hp: 10,
    phase2At: 0.5, // 체력이 이 비율 이하가 되면 2페이즈
    speedMul: 1.3, // 2페이즈 속도 배율
    telegraph: 0.5, // 패턴마다 예고 동작 시간
    idleTime: 1.1, // 패턴 사이 대기
    activateDepth: 32, // 아레나 입구에서 이만큼 들어가면 보스전 시작
    dropFrom: 220, // 등장 시 떨어지기 시작하는 높이(바닥 위 px)
    chargeSpeed: 200,
    recoverTime: 0.6, // 돌진이 벽에 부딪힌 뒤 멈춰 있는 시간
    tailTime: 0.35,
    tailReach: 36, // 꼬리 판정이 몸 양옆으로 뻗는 거리
    tailH: 14, // 꼬리 판정 높이(바닥에서)
    roarTime: 0.6,
    rockCount: 4,
    rockSpacing: 72, // 낙석 사이 간격
    rockSize: 14,
    rockHeight: 240, // 낙석이 떨어지기 시작하는 높이(바닥 위 px)
    rockStagger: 30, // 낙석마다 시작 높이를 이만큼 더 높여 차례로 떨어지게 한다
    spawnInset: 40, // 등장 위치: 아레나 오른쪽 끝에서 안쪽으로
    edgeMargin: 4, // 낙석이 아레나 가장자리에서 떨어지는 최소 거리
    hitInvuln: 0.35, // 맞은 뒤 다시 맞지 않는 시간
    deathTime: 1.6, // 쓰러지는 연출 시간
    score: 2000,
  },
  enemies: {
    walker: { w: 14, h: 12, speed: 30, score: 100 },
    pterodactyl: { w: 16, h: 10, speed: 40, range: 64, amp: 14, freq: 0.6, score: 200 }, // freq: 위아래 왕복 횟수/초
    gravity: 1400,
    maxFall: 480,
  },
  feel: {
    hitstopFrames: 3, // 적 처치 시 멈추는 프레임
    shakeTime: 0.2,
    shakeAmp: 3, // 화면 흔들림 최대 px
    particleCount: 6,
    particleLife: 0.4,
    particleSpeed: 90,
    particleGravity: 300,
  },
};
