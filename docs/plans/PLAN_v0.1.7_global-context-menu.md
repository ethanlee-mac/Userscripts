# PLAN v0.1.7 — global-context-menu

## 목표
- 전역 우클릭 커스텀 메뉴 부활. 항목 레지스트리 구조로 이후 기능 추가를 한 블록으로.

## 변경
- 신규(부활): `src/global-context-menu.user.js` v0.1.7 (`page-translator` v0.1.3 계보 흡수, `ptr-`→`gctx-`, `[PTR]`→`[GCTX]`, `__gctxLoaded` 가드).
- 신규: `docs/global-context-menu.md` (living doc). `custom-context-menu` 키는 사용 전 폐기 (파일·PLAN 삭제).
- 항목: `page-translate` (기존 로직 그대로) + `open-google` (구글 번역 새탭, CSP 차단 사이트용 1급 항목).

## 설계
- `ITEMS` 배열 순회 렌더. `label/enabled` 함수형이라 상태 토글(번역↔복원·busy 비활성) 자동 반영.
- v0.1.0~v0.1.6 PLAN(선택 칩 방향, 파일 없음)은 기록 유지. selection-popbar(선택 바)와 역할 분리.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 우클릭 2항목·번역→복원·구글 새탭·숨김 4종 (툴바 팝업 1회 후, 앱에서 구 page-translator OFF·신규 ON 확인)
