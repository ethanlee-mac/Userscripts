# PLAN v0.1.23 — global-context-menu

## 목표
- `읽기 폭으로` 추가 (본문 720px + 중앙 정렬 토글, 사이트별 기억).

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.22 → v0.1.23.
- `ITEMS`: `narrow-mode` (`읽기 폭으로`/`원래 폭으로` 토글). 메뉴 5항목.
- `html.gctx-narrow body{max-width:720px;margin:auto}`. 우리 UI는 fixed라 영향 없음.
- `localStorage gctx-narrow`로 사이트별 기억, init 시 조용히 복원.
- 갱신: `docs/global-context-menu.md` (living doc).

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 와이드 사이트에서 폭 축소·중앙 정렬·재방문 자동 적용·어긋나는 사이트에서 토글 OFF (툴바 팝업 1회 후)
