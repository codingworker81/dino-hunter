# 공룡 사냥꾼 (Dino Hunter) PRD

## 1. 개요
- 한 줄 소개: 원시인이 몽둥이로 공룡과 동물을 물리치며 스테이지를 돌파하는 횡스크롤 플랫폼 액션 게임
- 영감: 고인돌(Prehistorik), 페르시아의 왕자. 원작의 캐릭터·그림·음악·이름은 쓰지 않고 전부 새로 만든다.
- 플랫폼: PWA (HTML5 Canvas + 순수 JavaScript, ES 모듈). 스마트폰과 PC 브라우저에서 같은 코드로 실행하고, 홈 화면/앱으로 설치해 오프라인에서도 실행한다.
- 소스 관리: GitHub 저장소(public), 배포는 GitHub Pages(HTTPS, PWA 설치 조건 충족). 배포 주소는 `/dino-hunter/` 하위 경로이므로 모든 경로를 상대경로로 쓴다.

## 2. 목표와 비목표
**목표**
- 5분 안에 첫 스테이지를 즐길 수 있는 완성형 미니 게임 (스테이지 3개 + 보스 1개)
- 조작이 단순하고 손맛(점프, 타격감)이 좋은 게임
- 스마트폰(터치)과 PC(키보드)에서 모두 쾌적하게 동작
- 순수 로직과 렌더링을 분리해 Node로 헤드리스 테스트 가능

**비목표 (v1 제외)**
- 온라인 랭킹, 멀티플레이, 스테이지 에디터, 외부 라이브러리·게임 엔진, 앱스토어 등록

## 3. 대상 사용자
- 어릴 적 DOS 플랫폼 게임을 즐겼던 성인과 가족. 짧게 여러 번 하는 캐주얼 플레이.

## 4. 핵심 게임 규칙
| 항목 | 내용 |
|---|---|
| 조작(PC) | ←/→ 이동, Space 점프, Z 공격, P 일시정지 |
| 조작(모바일) | 화면 하단 가상 패드(좌/우, 점프, 공격)와 우상단 일시정지 버튼. 멀티터치 지원 |
| 체력 | 하트 3칸. 적 접촉 시 1칸 감소, 무적 시간 1.5초 |
| 목숨 | 3개. 체력 0 또는 낙사 시 1개 감소, 체크포인트에서 재시작. 0이 되면 게임오버 |
| 공격 | 몽둥이 근접 공격, 히트박스 유지 0.15초, 쿨다운 0.4초 |
| 아이템 | 고기(체력 +1, 최대 3), 뼈다귀(점수 +100), 별(점수 +500), 1UP(목숨 +1) |
| 적(필드) | 걷는 작은 공룡(왕복), 날아다니는 익룡(사인파) |
| 함정 | 굴러오는 바위, 가시, 무너지는 바닥, 용암 |
| 보스 | 3스테이지 끝 거대 티라노. 패턴 3종(돌진, 꼬리치기, 포효 후 낙석), 체력 10. 체력 50% 이하에서 속도 1.3배. 패턴마다 예고 동작 0.5초 |
| 클리어 | 스테이지 끝 동굴 입구 도달, 마지막은 보스 처치 |
| 점수 | 적 처치, 아이템, 남은 시간 보너스. 최고 점수는 localStorage 저장 |

### 4.1 세부 수치 (초기값, 구현 시 `config.js` 한 곳에서 관리)
| 항목 | 값 |
|---|---|
| 스테이지 제한 시간 | 1: 150초, 2: 180초, 3: 210초. 0이 되면 목숨 1개 감소 |
| 처치 점수 | 작은 공룡 +100, 익룡 +200, 보스 +2000 |
| 시간 보너스 | 클리어 시 남은 초 × 10점 |
| 히트스톱 / 화면 흔들림 | 처치·보스 피격 시 3프레임 / 약 0.2초 |
| 코요테 타임 / 점프 버퍼 | 각 0.1초 |
| 무너지는 바닥 | 밟고 0.5초 후 낙하, 3초 후 복구 |

### 4.2 이동 방식
- 가변 점프: 점프 키를 일찍 떼면 상승이 줄어든다.
- 속도 상한: 한 프레임 이동량이 타일 크기(16px)를 넘지 않게 제한한다.

## 5. 스테이지 구성
1. 숲: 튜토리얼. 걷는 공룡, 구덩이
2. 동굴: 익룡, 가시, 무너지는 바닥
3. 화산: 굴러오는 바위, 용암, 티라노 보스전

레벨은 타일맵 데이터(문자열 배열)로 정의한다. 타일 크기는 16px.

### 5.1 타일맵 범례
| 기호 | 의미 | 기호 | 의미 |
|---|---|---|---|
| `#` | 땅(고체) | `.` | 빈칸 |
| `P` | 플레이어 시작 | `G` | 골(동굴 입구) |
| `C` | 체크포인트 | `T` | 보스전 시작 지점(카메라 고정) |
| `d` | 걷는 공룡 | `p` | 익룡 |
| `r` | 바위 발사 지점 | `^` | 가시 |
| `=` | 무너지는 바닥 | `~` | 용암 |
| `m` | 고기 | `o` | 뼈다귀 |
| `*` | 별 | `U` | 1UP |

## 6. 기능 요구사항
- F1 메인 메뉴(시작, 도움말, 설정), 일시정지, 게임오버, 클리어 화면
- F2 플레이어 이동·점프(가변 점프, 코요테 타임), 중력, 타일 충돌
- F3 몽둥이 공격과 피격 판정
- F4 필드 적 2종(공룡, 익룡), 함정(굴러오는 바위 등), 보스 패턴
- F5 아이템과 HUD(하트, 목숨, 점수, 시간)
- F6 카메라 횡스크롤, 패럴랙스 배경
- F7 효과음(Web Audio로 직접 합성), 음소거 설정
- F8 최고 점수·설정 저장(localStorage)
- F9 PWA: manifest, 서비스워커, 설치 안내(Android/PC는 설치 버튼, iOS는 "공유 → 홈 화면에 추가" 수동 안내), 오프라인 실행, 업데이트 감지

## 7. PWA 요구사항
- `manifest.webmanifest`: name, short_name, start_url, scope, display `standalone`, orientation `landscape`, theme/background color, 아이콘 192/512 및 maskable
  - GitHub Pages 하위 경로 때문에 `start_url`, `scope`, 아이콘 경로, SW 등록 경로는 `./` 기준 상대경로를 쓴다.
  - iOS Safari는 `orientation`을 무시하므로 세로 화면 안내(아래)로 보완한다.
- 서비스워커
  - install 시 앱 실행에 필요한 전체 파일 목록을 precache한다. 목록은 실제 파일과 일치해야 하며 테스트로 검사한다.
  - 코드 자산(HTML/CSS/JS): network-first, 실패 시 캐시(`ignoreSearch`로 `?v=` 쿼리를 무시하고 매칭)
  - 아이콘·manifest: cache-first
  - 새 SW 감지 시 SKIP_WAITING → controllerchange → 1회 자동 리로드
- CSS/JS 링크에 `?v=버전`을 붙여 캐시 문제를 원천 차단
- 모바일: viewport-fit=cover, 안전 영역(safe-area) 여백, 더블탭 확대·길게 누르기 선택·당겨서 새로고침 방지(`touch-action`, `overscroll-behavior`)
- 가로 화면 권장. 세로일 때는 회전 안내 표시
- iOS(홈 화면에 추가)와 Android/PC Chrome·Edge(설치 버튼)에서 설치 확인
- 검증: Lighthouse에는 별도 PWA 카테고리가 없는 버전(12 이상)이 있으므로, DevTools Application 탭(manifest·SW 오류 없음, 설치 가능)과 Lighthouse의 Performance·Accessibility·Best Practices 점수로 확인한다. 최종 확인은 실제 기기 설치와 비행기 모드 실행으로 한다.

## 8. 비기능 요구사항
- 60fps 목표, 고정 타임스텝(1/60초) 업데이트
- 초기 로딩 1MB 이하. 이미지 자산 없이 코드 드로잉 또는 직접 만든 스프라이트 사용
- 캔버스 크기는 `window.innerWidth/innerHeight`에서 상단바 높이만 빼서 계산한다. 터치 기기의 가상 패드는 캔버스 위에 반투명하게 겹쳐 그리므로 높이를 빼지 않는다. flex 컨테이너의 clientWidth/clientHeight 실측에 의존하지 않는다.
- 논리 해상도 고정(예: 480x270), `image-rendering: pixelated`, devicePixelRatio 대응
- 배율: `s = min(가용너비/480, 가용높이/270)`. `s ≥ 2`이면 정수로 내림하고, `s < 2`이면 소수 배율을 그대로 써서 작은 휴대폰에서도 화면이 최대한 크게 보이게 한다. 남는 공간은 레터박스.
- 버전: 수정할 때마다 패치 버전을 올리고 VERSION 상수, index.html 라벨, 서비스워커 캐시명을 함께 갱신
- 모듈: 코드는 ES 모듈로 작성하고 루트 `package.json`에 `"type": "module"`을 지정해 브라우저와 Node 테스트가 같은 `logic/` 코드를 쓴다.

## 9. 기술 구조
```
dino-hunter/
├─ docs/                 PRD.md, PROMPTS.md
├─ public/               배포 대상
│  ├─ index.html
│  ├─ manifest.webmanifest
│  ├─ sw.js
│  ├─ icons/
│  ├─ css/style.css
│  └─ js/
│     ├─ main.js
│     ├─ config.js       밸런스·수치 상수(점프, 속도, 체력, 시간, 점수)
│     ├─ core/           loop, input, camera, audio, storage, version
│     ├─ logic/          player, enemy, boss, collision, level, game, score, item, trap, screens (DOM 무관)
│     ├─ render/         draw 함수(background, world, entities=적·파티클, draw=플레이어·HUD, sprites·sprite-data·animation=픽셀 스프라이트, boss=보스·체력바, 메뉴 화면)
│     └─ levels/         stage1~3, index(스테이지 목록과 테마)
├─ tools/                make-icons.js, bump-version.js, preview-sprites.js, png.js 등 개발용 스크립트(배포 제외, 출력은 tools/out/)
├─ tests/                Node 헤드리스 테스트
├─ .github/workflows/    ci.yml, pages.yml
├─ package.json, README.md, .gitignore, LICENSE
```
- logic/ 모듈은 DOM과 Canvas를 쓰지 않는다. `game.js`는 한 스테이지의 진행(체크포인트, 낙사 리스폰, 클리어)을, `screens.js`는 화면 상태 전이(타이틀, 메뉴, 게임, 일시정지, 게임오버, 클리어, 엔딩)를 다룬다.
- logic/은 `config.js`만 import할 수 있다. 그 외 `core/`, `render/`를 import하지 않는다.

## 10. GitHub 운영 방식
- 저장소: `dino-hunter` (public), 기본 브랜치 `main`
- 브랜치: 기능별 `feature/<이름>`, PR로 병합. main 직접 푸시 금지. 단, M0의 저장소 초기 커밋만 예외로 한다.
- 커밋: Conventional Commits(`feat:`, `fix:`, `docs:`). 사용자가 요청할 때만 커밋·푸시
- CI: PR과 `main` push마다 Node 테스트 실행. `main` 병합 시 GitHub Pages에 `public/` 배포
- 이슈/마일스톤: M0~M6을 마일스톤으로 관리

## 11. 마일스톤
| 단계 | 산출물 |
|---|---|
| M0 | 저장소 생성, 기본 구조, README, CI, Pages 배포 확인 |
| M1 | PWA 골격(manifest, SW, precache), 게임 루프, 스케일링, 입력(키보드+터치), 플레이어 이동·점프 |
| M2 | 타일맵, 충돌, 카메라, 스테이지 1 |
| M3 | 공격, 적 2종, 체력·목숨, HUD |
| M4 | 아이템, 스테이지 2·3, 함정 |
| M5 | 보스전, 메뉴·화면 전환, 사운드, 저장 |
| M6 | 모바일 최적화, 설치·오프라인 검증, 밸런스, 최종 배포 |

## 12. 성공 기준
- 테스트 전부 통과
- 스테이지 1~3 클리어 가능, 보스 처치 가능
- 스마트폰 가로 화면에서 보드가 잘리지 않고 터치 조작이 편함
- 공개 URL에서 설치 후 비행기 모드로도 실행됨

## 13. 리스크
- 충돌 터널링: 속도 상한과 축별 분리 충돌
- 모바일 레이아웃: innerWidth/innerHeight 기준 계산. 문제가 생기면 진단 오버레이로 실측
- 작은 화면 배율: 정수 배율만 쓰면 휴대폰에서 1배로 떨어질 수 있어 2 미만은 소수 배율 허용, 패드는 오버레이로 처리
- GitHub Pages 하위 경로: 절대경로(`/...`)를 쓰면 404가 나므로 상대경로 유지
- iOS 오디오 제약: 첫 터치 후 AudioContext resume
- iOS 제약: orientation 무시, 설치 버튼 없음. 회전 안내와 수동 설치 안내로 대응
- PWA 캐시로 변경이 안 보임: `?v=` 쿼리와 network-first로 대응
- 오프라인 첫 실행 실패: install 시 전체 precache, 목록 일치 테스트
- 저작권: 원작 자산 미사용, 직접 만든 그래픽·합성 사운드만 사용
