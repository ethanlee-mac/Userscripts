# PLAN v0.1.56 — global-context-menu: 하단 상태바에 번역 엔진 표시

## 변경 1줄
하단 상태바(완료 `번역됨 …)`과 진행 중 `번역 중… n/m`)에 현재 번역 엔진 이름(`· 엣지` 등)을 함께 표시한다.

## 영향 3줄
- 참조 지점: `src/global-context-menu.user.js`의 `statusProgress()`·`statusDone()`, `engineLabel()`, `_workspace/gctx-test/autosite-test.js`, `docs/global-context-menu.md`·`docs/CHANGELOG.md`.
- 정본/규칙: `docs/global-context-menu.md` 하단 상태바·버전 절, `docs/CHANGELOG.md`, `AGENTS.local.md` §8(0.1.56 ↔ PLAN v0.1.56), `@version`·`VERSION` 0.1.56.
- 예외/제약: 사이트별 엔진 override(v0.1.55)가 있으면 `engineLabel()` 이 그 엔진을 표시한다. 상태 문구의 기존 `번역됨`·`번역 중` 접두와 `원문 보기` 버튼은 유지해 테스트·자동화 호환.

## 범위
1. `statusDone()`: `번역됨` / `번역됨 (N건 원문 유지)` / `(같이 보기)` 뒤에 ` · <엔진>` 추가, 그 뒤 ` · 확인 N`.
2. `statusProgress()`: `번역 중… done/total · <엔진>`.
3. `autosite-test.js`: 완료 상태바에 전역 젠챗·사이트별 애플 라벨 표시 확인 추가.
4. 회귀 테스트 PASS 확인.

## 검증
- `node --check src/global-context-menu.user.js`
- `autosite-test.js` PASS, `speed-test.js`·`shared-engines-test.js`·`loading-test.js`·`menu-meta*` PASS.
- Safari 실기 확인은 사용자.

## 결과
- `statusDone()`: `번역됨 ... · <엔진>` + 기존 확인 문구, `statusProgress()`: `번역 중… n/m · <엔진>`.
- `node --check` PASS, `autosite-test.js` 41 PASS(전역 젠챗 상태바·사이트별 애플 상태바 라벨), 회귀 PASS.
- Safari 실기 확인은 사용자 대기.

## [NEXT]
- Safari 툴바 팝업으로 v0.1.56 반영 후 상태바에 `번역됨 · 엣지` 등 엔진 이름 확인.
