# 폴더 구조와 역할

```
dino-hunter/
├─ docs/                 PRD.md, PROMPTS.md
├─ public/               배포 대상(GitHub Pages)
│  ├─ index.html
│  ├─ manifest.webmanifest
│  ├─ sw.js
│  ├─ icons/
│  ├─ css/style.css
│  └─ js/
│     ├─ main.js
│     ├─ config.js       밸런스·수치 상수
│     ├─ core/           loop, input, camera, audio, storage, version
│     ├─ logic/          player, enemy, boss, collision, level, game, score, item, trap, screens (DOM 무관)
│     ├─ render/         draw 함수(background, world, entities=적·파티클, draw=플레이어·HUD, sprites·sprite-data·animation=픽셀 스프라이트, boss=보스·체력바, screens=타이틀·메뉴·도움말·설정·일시정지)
│     └─ levels/         stage1~3, index(스테이지 목록과 테마)
├─ tools/                make-icons.js, bump-version.js, preview-sprites.js, png.js 등 개발용 스크립트(배포 제외, 출력은 tools/out/)
├─ tests/                Node 헤드리스 테스트
├─ .github/workflows/    ci.yml, pages.yml
├─ package.json, README.md, .gitignore, LICENSE
```

## 역할
- `core/`: 브라우저 환경과 맞닿은 기반 코드(루프, 입력, 카메라, 오디오, 저장, 버전)
- `logic/`: 게임 규칙. DOM·Canvas 금지. `game.js`는 스테이지 진행, `screens.js`는 화면 상태 전이를 다룬다.
- `render/`: Canvas에 그리는 함수. 상태를 바꾸지 않는다.
- `levels/`: 문자열 배열 타일맵 데이터. 타일 크기 16px.
- `tools/`: 배포되지 않는 스크립트.

## 타일맵 범례
| 기호 | 의미 | 기호 | 의미 |
|---|---|---|---|
| `#` | 땅 | `.` | 빈칸 |
| `P` | 플레이어 시작 | `G` | 골 |
| `C` | 체크포인트 | `T` | 보스전 시작 |
| `d` | 걷는 공룡 | `p` | 익룡 |
| `r` | 바위 발사 지점 | `^` | 가시 |
| `=` | 무너지는 바닥 | `~` | 용암 |
| `m` | 고기 | `o` | 뼈다귀 |
| `*` | 별 | `U` | 1UP |
| `W` | 돌도끼 | | |
