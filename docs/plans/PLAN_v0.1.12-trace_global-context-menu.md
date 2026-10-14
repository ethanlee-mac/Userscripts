# PLAN v0.1.12-trace — global-context-menu

## 목표
- 아이콘 클릭 씹힘 진단용 추적 빌드 (동작 변경 없음).

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.11 → v0.1.12-trace.
- `who()` + `trace` 로그 (ctxmenu·doc-mousedown·icon-mousedown/click·item-click·hide 사유·showIcon/showMenu).
- 사용자 콘솔 로그로 원인 확정 후 제거 예정 (→ v0.1.13에서 제거됨).

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [x] 사용자 로그로 클릭 도달 확인 (OS가 삼키지 않음)
