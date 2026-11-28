# 석기시대 시즌1 - Kiro CLI 단계별 개발 프롬프트

## 사용 방법
1. 저장소 폴더에서 `kiro-cli chat`을 실행한다.
2. 아래 단계를 순서대로 하나씩 붙여 넣는다. 한 단계가 끝나면 테스트와 화면을 확인한 뒤 다음 단계로 간다.
3. 단계마다 `feature/m<번호>-<이름>` 브랜치에서 작업하고, 확인이 끝나면 커밋·푸시·PR을 요청한다.
4. 대화가 길어지면 `/compact`로 줄이거나 새 세션을 열고 "docs/PRD.md와 README의 진행 상황을 읽고 이어서 하자"로 시작한다.

준비물: Git, GitHub CLI(`gh auth login` 완료), Node.js 18 이상

---

## STEP 0. Steering 설정 (최초 1회)
```
docs/PRD.md를 읽고 이 프로젝트용 steering 파일을 .kiro/steering/ 아래에 만들어줘.
- product.md: 게임 목표, 핵심 규칙, 비목표 요약
- tech.md: 순수 JS(ES 모듈, 루트 package.json "type": "module") + Canvas, 외부 라이브러리 금지,
  logic/은 DOM 무관(config.js만 import 가능), 고정 타임스텝, 수치는 config.js 한 곳에서 관리(PRD 4.1),
  캔버스 크기는 window.innerWidth/innerHeight에서 상단바만 빼서 계산(터치 패드는 캔버스 위 오버레이, flex 컨테이너 clientWidth/Height 사용 금지),
  배율은 PRD 8장 규칙(2 이상이면 정수, 미만이면 소수),
  모든 경로는 상대경로(GitHub Pages 하위 경로 /dino-hunter/ 대응),
  CSS/JS ?v=버전 쿼리, 수정 시 패치 버전 올리고 VERSION 상수·index.html 라벨·SW 캐시명 함께 갱신
- structure.md: PRD 9장 폴더 구조와 각 폴더 역할, PRD 5.1 타일맵 범례
- git.md: feature 브랜치, Conventional Commits, 내가 요청할 때만 커밋·푸시, main 직접 푸시 금지(단 M0 저장소 초기 커밋만 예외)
파일만 만들고 코드는 아직 작성하지 마.
```

## STEP 1 (M0). 저장소와 CI
```
M0을 진행해줘.
1) PRD 9장 구조로 빈 폴더와 README.md(소개, 실행 방법, 조작법, 진행 상황 체크리스트), .gitignore(Node, OS 파일), MIT LICENSE를 만들어.
   tools/ 폴더와 public/js/config.js(빈 export 객체)도 만들어.
2) package.json에 "type": "module"과 "test": "node tests/run.js"를 넣고, 아무 테스트 1개가 통과하는 tests/run.js 하네스를 만들어(ES 모듈 import 사용).
3) .github/workflows/ci.yml: PR과 main push 시 npm test 실행
   .github/workflows/pages.yml: main push 시 public/ 폴더를 GitHub Pages로 배포(actions/deploy-pages)
4) public/index.html에 "Dino Hunter v0.0.1" 문구만 표시
5) git init, main 브랜치로 첫 커밋 후 `gh repo create dino-hunter --public --source=. --push` 실행(main 직접 푸시 금지 규칙의 유일한 예외인 초기 커밋)
6) gh로 Pages 소스를 GitHub Actions로 설정하고, 배포 URL을 알려줘.
```
확인: 배포 URL에서 문구가 보이는지, Actions 탭에서 CI가 초록색인지

## STEP 2 (M1-a). PWA 골격
```
feature/m1-pwa 브랜치에서 PWA 골격을 만들어줘.
- manifest.webmanifest: PRD 7장 항목 전부, start_url·scope·아이콘 경로는 ./ 기준 상대경로, 아이콘은 공룡 실루엣을 코드로 그려 192/512/maskable PNG 생성(Node 스크립트 tools/make-icons.js, 외부 라이브러리 없이 안 되면 SVG 아이콘 + PNG 생성 방법 제안)
- sw.js: install 시 전체 파일 precache, 코드 자산 network-first(실패 시 ignoreSearch로 캐시 매칭), 아이콘·manifest cache-first, 캐시명에 버전 포함
- index.html: SW 등록(상대경로), 새 SW 감지 시 SKIP_WAITING → controllerchange → 1회 리로드
- 설치 안내: Android/PC는 beforeinstallprompt로 설치 버튼, iOS는 "공유 → 홈 화면에 추가" 수동 안내 문구
- viewport-fit=cover, safe-area 여백, touch-action·overscroll-behavior로 확대·당겨서 새로고침 방지
- 세로 화면이면 "가로로 돌려주세요" 안내
- js/core/version.js에 VERSION = '0.1.0'
로컬 확인용으로 `npx http-server public -a 127.0.0.1 -p 8080` 같은 명령도 알려줘.
```
확인: PC Chrome에서 설치 아이콘이 뜨는지, 개발자도구 Application 탭에 SW와 manifest 오류가 없는지

## STEP 3 (M1-b). 게임 루프·화면·입력
```
feature/m1-core 브랜치에서 진행해줘.
- core/loop.js: requestAnimationFrame + 고정 타임스텝 1/60초, 탭 전환 후 큰 dt는 잘라냄
- 논리 해상도 480x270, window.innerWidth/innerHeight에서 상단바 높이만 빼서 배율 계산(PRD 8장: 2 이상이면 정수, 미만이면 소수), devicePixelRatio 대응, pixelated. 패드는 캔버스 위 오버레이
- core/input.js: 키보드(←/→, Space, Z, P)와 화면 하단 가상 패드(좌/우/점프/공격) 및 우상단 일시정지 버튼을 같은 액션 상태로 통합, 멀티터치 지원. 터치 기기에서만 패드 표시
- config.js에 점프, 이동 속도, 코요테·버퍼 시간 상수 정의
- logic/player.js: 이동, 가속/감속, 중력, 가변 점프, 코요테 타임 0.1초, 점프 버퍼 0.1초. 바닥은 임시로 y=고정값
- 플레이어는 사각형+눈 정도로 단순하게 그려
- tests/: player 점프 높이, 코요테 타임, 점프 버퍼 테스트
버전을 0.1.1로 올려줘.
```
확인: PC 키보드와 스마트폰 터치로 좌우 이동·점프가 되는지

## STEP 4 (M2). 타일맵·충돌·카메라·스테이지 1
```
feature/m2-level 브랜치에서 진행해줘.
- levels/stage1.js: 문자열 배열 타일맵. PRD 5.1 범례 전체(# . P G C T d p r ^ = ~ m o * U)를 파서가 인식하게 하고, stage1에는 # . P d G C만 사용
- logic/level.js: 파싱, 타일 조회, 알 수 없는 기호는 오류
- logic/collision.js: AABB, x축→y축 분리 충돌, 속도 상한으로 터널링 방지
- core/camera.js: 플레이어 추적, 데드존, 맵 경계 제한
- render/: 타일, 3단 패럴랙스 배경(하늘·먼 산·나무)을 도형으로 그림
- 구덩이 낙사 시 체크포인트에서 재시작, G 도달 시 "STAGE CLEAR"
- tests/: 레벨 파싱, 벽·바닥·천장 충돌, 낙사 판정
버전 패치 올려줘.
```

## STEP 5 (M3). 공격·적·체력·HUD
```
feature/m3-combat 브랜치에서 진행해줘.
- 몽둥이 공격: Z/공격 버튼, 앞쪽 히트박스 0.15초, 쿨다운 0.4초, 휘두르는 동작 표시
- logic/enemy.js: 걷는 공룡(절벽·벽에서 방향 전환), 익룡(사인파 비행), 처치 시 점수(공룡 +100, 익룡 +200)
- logic/score.js: 점수 집계
- 피격: 하트 1칸 감소(최대 3칸), 1.5초 무적(깜빡임), 넉백. 목숨 3개, 0이면 GAME OVER
- 스테이지 제한 시간(150초)과 시간 초과 시 목숨 감소
- 타격감: 히트스톱 3프레임, 화면 흔들림, 적 처치 시 별 파티클
- HUD: 하트, 목숨, 점수, 남은 시간
- 위 수치는 모두 config.js에서 읽는다.
- tests/: 공격 히트 판정, 무적 시간, 목숨 감소, 적 방향 전환
버전 패치 올려줘.
```

## STEP 6 (M4). 아이템·스테이지 2·3·함정
```
feature/m4-stages 브랜치에서 진행해줘.
- logic/item.js: 고기(체력+1, 최대 3), 뼈다귀(+100), 별(+500), 1UP(목숨+1)
- logic/trap.js: 가시, 무너지는 바닥(밟고 0.5초 후 낙하, 3초 후 복구), 굴러오는 바위(r 지점에서 발사), 용암
- stage2(동굴, 180초), stage3(화산, 210초) 레벨 데이터와 스테이지별 배경 색상. PRD 5.1 범례 사용(stage3에는 보스 시작 지점 T 포함)
- 스테이지 클리어 시 남은 시간 × 10점 보너스 집계 후 다음 스테이지
- tests/: 아이템 효과, 무너지는 바닥 타이머, 스테이지 전환
버전 패치 올려줘.
```

## STEP 7 (M5-a). 보스전
```
feature/m5-boss 브랜치에서 진행해줘.
- logic/boss.js: 티라노, 체력 10, 상태 머신(대기→돌진→꼬리치기→포효+낙석), 체력 50% 이하에서 속도 1.3배, 처치 시 +2000점. 수치는 config.js
- 보스 체력바, 등장 연출(카메라 고정), 처치 시 엔딩 화면
- 패턴마다 예고 동작 0.5초를 둬서 피할 수 있게 해줘
- tests/: 상태 전이, 피해 누적, 50% 페이즈 전환
버전 패치 올려줘.
```

## STEP 8 (M5-b). 메뉴·사운드·저장
```
feature/m5-ui 브랜치에서 진행해줘.
- logic/screens.js(DOM 무관 상태머신)와 render/ 메뉴 화면: 타이틀 → 메뉴(시작/도움말/설정) → 게임 → 일시정지/게임오버/클리어/엔딩. 모바일 일시정지 버튼 연결
- core/audio.js: Web Audio로 점프·공격·피격·아이템·보스 효과음 합성, 첫 터치/키 입력 시 AudioContext resume(iOS 대응)
- core/storage.js: 최고 점수, 음소거, 진행 스테이지를 localStorage에 저장(잘못된 값이면 기본값)
- 메뉴 화면에 버전 표시
- 앱이 백그라운드로 가면(visibilitychange) 자동 일시정지
- tests/: storage 기본값·복구, 화면 상태 전이
버전 패치 올려줘.
```

## STEP 9 (M6). 모바일 최적화·PWA 검증·배포
```
feature/m6-release 브랜치에서 진행해줘.
- 터치 패드 크기·투명도 조절 설정, 버튼 누름 피드백
- 화면 우상단에 진단 오버레이 토글(설정에서 켬): 버전, innerWidth x innerHeight, 배율, fps
- 서비스워커 precache 목록이 실제 파일과 일치하는지 검사하는 테스트 추가
- 설치·성능 확인 체크리스트를 README에 추가(DevTools Application의 manifest·SW 오류 없음, 설치 가능, Lighthouse Performance·Accessibility·Best Practices, 실제 기기 설치 후 비행기 모드 실행)
- 밸런스: 흩어진 수치가 있으면 config.js 한 곳으로 모으고, config.js 밖에 하드코딩된 수치가 없는지 점검해줘
- 버전을 1.0.0으로 올리고 README 진행 상황을 갱신해줘.
```
확인: 스마트폰에서 설치 → 비행기 모드 → 실행, PC Edge/Chrome에서 설치 → 실행

## 매 단계 공통 마무리 프롬프트
```
npm test를 실행해서 결과를 보여주고, 바뀐 파일 목록과 확인 방법을 정리해줘.
문제가 없으면 Conventional Commits 형식으로 커밋하고, 현재 feature 브랜치를 푸시한 뒤
gh pr create로 main 대상 PR을 만들어서 링크를 알려줘.
```

## 문제가 생겼을 때 쓰는 프롬프트
- 화면이 안 바뀔 때
```
배포 URL을 직접 받아서 VERSION 값이 최신인지 먼저 확인하고, 캐시 문제인지 코드 문제인지 구분해줘.
```
- 모바일 레이아웃이 깨질 때
```
추측으로 고치지 말고 진단 오버레이를 켜서 내가 읽어줄 값을 알려줘. 그 값으로 원인을 확정한 뒤 수정해줘.
```
- 원인만 보고 싶을 때
```
코드는 수정하지 말고 원인과 해결 방향만 보고해줘.
```
