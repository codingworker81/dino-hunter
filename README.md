# 석기시대 시즌1 (Stone Age Season 1)

원시인이 몽둥이로 공룡과 동물을 물리치며 스테이지를 돌파하는 횡스크롤 플랫폼 액션 게임. HTML5 Canvas와 순수 JavaScript로 만든 PWA이며, 스마트폰과 PC 브라우저에서 실행하고 설치해 오프라인으로도 즐길 수 있다. 자세한 기획은 [docs/PRD.md](docs/PRD.md), 단계별 개발 프롬프트는 [docs/PROMPTS.md](docs/PROMPTS.md)를 본다.

공개 주소: https://codingworker81.github.io/dino-hunter/

저장소 이름과 주소(`dino-hunter`)는 예전 제목에서 왔으며, 설치된 앱과 북마크가 끊기지 않도록 그대로 둔다.

## 실행 방법
요구 사항: Node.js 18 이상

```
npm test                                          # 헤드리스 테스트
npx http-server public -a 127.0.0.1 -p 8080 -c-1  # 로컬 실행 (http://127.0.0.1:8080)
```

- 특정 스테이지부터 확인하려면 주소에 `?stage=2`처럼 붙인다(1~3). 메뉴를 건너뛰고 바로 시작한다. 이때 브라우저 콘솔에서 `window.dinoGame`으로 게임 상태를 볼 수 있다.
- 화면이 이전 버전이면 Ctrl+Shift+R로 새로고침한다(서비스워커 캐시).

## 개발 도구
```
node tools/bump-version.js          # 패치 버전 올리기(VERSION, 라벨, SW 캐시명, ?v= 쿼리 일괄 갱신)
node tools/preview-sprites.js       # 스프라이트 시트 미리보기 → tools/out/sprites.png
node tools/make-icons.js            # PWA 아이콘 다시 만들기
```

## 조작법
| 동작 | PC | 모바일 |
|---|---|---|
| 이동 | ← / → | 가상 패드 좌/우 |
| 점프 | Space | 점프 버튼 |
| 공격 | Z | 공격 버튼 |
| 일시정지 | P / Esc | 우상단 버튼 |
| 메뉴 | ↑↓ 선택, Space·Enter 결정, Esc 뒤로 | 항목을 누름 |

## 진행 상황
- [x] M0 저장소, 기본 구조, README, CI, Pages 배포
- [x] M1 PWA 골격, 게임 루프, 입력, 플레이어 이동·점프
- [x] M2 타일맵, 충돌, 카메라, 스테이지 1
- [x] M3 공격, 적 2종, 체력·목숨, HUD
- [x] 캐릭터 픽셀 스프라이트
- [x] M4 아이템, 스테이지 2·3, 함정
- [x] M5-a 티라노 보스전, 엔딩 화면
- [x] 무기 업그레이드(나무 몽둥이 → 돌도끼 → 불 몽둥이)
- [x] M5-b 타이틀·메뉴·도움말·설정, 효과음, 최고 점수·설정·진행 저장, 자동 일시정지
- [x] M6 터치 패드 크기·진하기 설정, 버튼 누름 피드백, 진단 표시, 수치 config.js 정리, v1.0.0
- [ ] 실기기 확인(아래 체크리스트)

## 설정
메뉴 → 설정에서 바꾸며, 브라우저에 저장된다.
- 소리 켜기/끄기
- 터치 패드 크기(작게·보통·크게), 진하기(연하게·보통·진하게)
- 진단 표시: 화면 우상단에 버전, 창 크기(innerWidth x innerHeight), 배율, devicePixelRatio, fps. 모바일 레이아웃 문제를 볼 때 켠다.

## 설치·성능 확인 체크리스트
배포 주소(https://codingworker81.github.io/dino-hunter/)에서 확인한다. Lighthouse 12부터는 PWA 카테고리가 없으므로 DevTools와 실제 기기로 본다.

**PC (Chrome·Edge)**
- [ ] DevTools → Application → Manifest: 오류·경고 없음, 아이콘 192/512/maskable 표시
- [ ] Application → Service Workers: `sw.js` activated and running, 캐시 이름이 `dino-hunter-v버전`
- [ ] Application → Cache Storage: precache 목록의 파일이 모두 들어 있음
- [ ] 주소창 설치 아이콘(또는 "앱으로 설치" 버튼)으로 설치 → 독립 창으로 실행
- [ ] Network → Offline 체크 후 새로고침해도 실행됨
- [ ] 버전을 올려 배포한 뒤 다시 열면 자동으로 한 번 새로고침되어 새 버전이 뜸
- [ ] Lighthouse(모바일): Performance·Accessibility·Best Practices 점수 확인, 콘솔 오류 없음

**Android (Chrome)**
- [ ] 설치 버튼 또는 메뉴 → 앱 설치 → 홈 화면 아이콘으로 실행(주소창 없음)
- [ ] 가로 화면에서 게임 화면이 잘리지 않음, 세로로 돌리면 "가로로 돌려주세요"
- [ ] 터치 패드로 이동·점프·공격, 이동하면서 점프(멀티터치), 누를 때 버튼이 눌린 모양
- [ ] 비행기 모드에서 홈 화면 아이콘으로 실행됨
- [ ] 다른 앱으로 갔다가 돌아오면 일시정지 화면

**iPhone·iPad (Safari)**
- [ ] 공유 → 홈 화면에 추가 → 아이콘으로 실행
- [ ] 첫 터치 후 효과음이 나옴
- [ ] 노치·홈 인디케이터에 패드가 가리지 않음(safe-area)
- [ ] 비행기 모드에서 실행됨

문제가 있으면 설정에서 진단 표시를 켜고 표시된 값을 함께 기록한다.

## 라이선스
MIT
