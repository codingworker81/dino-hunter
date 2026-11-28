# 공룡 사냥꾼 (Dino Hunter)

원시인이 몽둥이로 공룡과 동물을 물리치며 스테이지를 돌파하는 횡스크롤 플랫폼 액션 게임. HTML5 Canvas와 순수 JavaScript로 만든 PWA이며, 스마트폰과 PC 브라우저에서 실행하고 설치해 오프라인으로도 즐길 수 있다. 자세한 기획은 [docs/PRD.md](docs/PRD.md), 단계별 개발 프롬프트는 [docs/PROMPTS.md](docs/PROMPTS.md)를 본다.

공개 주소: https://codingworker81.github.io/dino-hunter/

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
- [ ] M6 모바일 최적화, 설치·오프라인 검증, 최종 배포

## 라이선스
MIT
