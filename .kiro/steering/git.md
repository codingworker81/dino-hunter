# Git 규칙

- 저장소 `dino-hunter`(public), 기본 브랜치 `main`.
- 작업은 `feature/<이름>` 브랜치에서 하고 PR로 병합한다. 예: `feature/m1-pwa`
- `main`에 직접 푸시하지 않는다. 예외는 M0의 저장소 초기 커밋뿐이다.
- 커밋 메시지는 Conventional Commits(`feat:`, `fix:`, `docs:` 등).
- 사용자가 요청할 때만 커밋·푸시·PR을 만든다. 요청이 없으면 변경만 하고 멈춘다.
- force push, `git reset --hard` 같은 파괴적 명령은 사용자가 요청할 때만 쓴다.
- CI는 PR과 `main` push마다 `npm test`를 실행하고, `main` 병합 시 `public/`을 GitHub Pages에 배포한다.
