# PLAN — Public 전환 및 문서 보강

## 변경 1줄
저장소를 Public으로 전환하고, Userscripts 앱 설치법·스크립트별 사용법·개인정보/네트워크 안내·라이선스를 README와 문서에 보강한다.

## 영향 3줄
- 참조 지점: `README.md`·`README.ko.md`, `docs/*.md`, `src/*.user.js` 헤더 설명, `LICENSE`, `CONTRIBUTING.md`, `docs/install.md`, `.gitignore`, GitHub 저장소 description/topics/visibility.
- 규칙/정본: `AGENTS.local.md` §8(스크립트 동작 변경 없는 메타데이터·문서 수정은 `@version` 유지), MIT 라이선스 기본값, main 직접 push 금지(브랜치+PR squash merge).
- 예외: `AGENTS.local.md`는 로컬 에이전트 전용 규칙이므로 Git 추적에서 제외(로컬 파일 유지, `.gitignore` 추가). 사용자 파일 `docs/plans/PLAN_v0.1.52_quality-compare.md`는 건드리지 않는다.

## [NEXT]
- 저장소 민감정보 점검 후 문서 작업 → 브랜치·PR·squash merge → GitHub topics/description 갱신 → visibility public 전환.
