# 기술 규칙

## 언어와 의존성
- 순수 JavaScript(ES 모듈) + HTML5 Canvas. 루트 `package.json`에 `"type": "module"`.
- 외부 라이브러리·게임 엔진 금지. 개발용 도구도 Node 기본 기능을 우선 쓴다.

## 구조 원칙
- `logic/`은 DOM과 Canvas를 쓰지 않는다. import는 `config.js`만 허용하고 `core/`, `render/`는 import하지 않는다.
- 밸런스·수치 상수(점프, 속도, 체력, 시간, 점수)는 `public/js/config.js` 한 곳에서 관리한다. 다른 곳에 하드코딩하지 않는다.

## 루프와 화면
- 고정 타임스텝 1/60초. 탭 전환 후 큰 dt는 잘라낸다.
- 논리 해상도 480x270, `image-rendering: pixelated`, devicePixelRatio 대응.
- 캔버스 크기는 `window.innerWidth/innerHeight`에서 상단바 높이만 빼서 계산한다. 터치 패드는 캔버스 위 오버레이이므로 높이를 빼지 않는다. flex 컨테이너의 `clientWidth/clientHeight` 실측은 쓰지 않는다.
- 배율 `s = min(가용너비/480, 가용높이/270)`. `s >= 2`이면 정수로 내림, `s < 2`이면 소수 배율 그대로. 남는 공간은 레터박스.

## PWA·배포
- GitHub Pages 하위 경로(`/dino-hunter/`)이므로 모든 경로는 `./` 기준 상대경로. 절대경로(`/...`) 금지.
- CSS/JS 링크에 `?v=버전` 쿼리를 붙인다.
- 서비스워커: install 시 전체 precache(목록은 실제 파일과 일치, 테스트로 검사), 코드 자산 network-first(실패 시 `ignoreSearch`로 캐시 매칭), 아이콘·manifest cache-first.
- 새 SW 감지 시 SKIP_WAITING → controllerchange → 1회 자동 리로드.
- iOS: 첫 터치 후 AudioContext resume. 설치는 수동 안내 문구 필요.

## 버전 규칙
수정할 때마다 패치 버전을 올리고 다음 세 곳을 함께 갱신한다.
1. `public/js/core/version.js`의 `VERSION` 상수
2. `index.html`의 버전 라벨
3. 서비스워커 캐시명

## 테스트
- Node 헤드리스 테스트(`npm test` → `node tests/run.js`). 로직 변경에는 테스트를 함께 추가한다.
