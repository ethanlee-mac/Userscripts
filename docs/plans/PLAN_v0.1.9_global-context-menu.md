# PLAN v0.1.9 — global-context-menu

## 목표
- 진입 아이콘 글리프 확정: 번역 전용 `한` → 중립 `•••` (확장 의미).

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.8 → v0.1.9 (글리프 1줄 + 15px·자간 1px).
- 갱신: `docs/global-context-menu.md` (living doc).

## 설계
- 불릿 3개가 ellipsis보다 점이 크고 또렷. 텍스트라 CSP·폰트 안전 유지.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 우클릭 아이콘 시인성 (툴바 팝업 1회 후)
