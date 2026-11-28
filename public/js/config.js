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
};
