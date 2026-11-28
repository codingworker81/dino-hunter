// 밸런스·수치 상수는 이 파일 한 곳에서 관리한다. (PRD 4.1)
// 길이는 px, 속도는 px/s, 가속도는 px/s², 시간은 초.
export const CONFIG = {
  tile: 16,
  view: { w: 480, h: 270 }, // 논리 해상도
  step: 1 / 60, // 고정 타임스텝
  maxFrameDt: 0.1, // 탭 전환 등으로 큰 dt가 들어오면 이 값으로 자른다
  topbarH: 32, // 상단바 높이(px). 캔버스 크기 계산에서 뺀다
  camera: {
    deadZoneW: 80, // 화면 가운데 이 폭 안에서는 카메라가 움직이지 않는다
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
    duration: 0.15, // 히트박스 유지 시간
    cooldown: 0.4, // 공격 시작부터 다음 공격까지
    reach: 16, // 몸 앞쪽으로 뻗는 히트박스 폭
    h: 14, // 히트박스 높이(몸 위쪽 기준)
  },
  health: {
    max: 3, // 하트 칸 수
    invuln: 1.5, // 피격 후 무적 시간
    knockbackX: 140,
    knockbackY: 220,
    knockbackTime: 0.25, // 넉백 동안 좌우 입력을 무시한다
  },
  lives: 3,
  stageTime: [150, 180, 210], // 스테이지별 제한 시간. 0이 되면 목숨 1개 감소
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
