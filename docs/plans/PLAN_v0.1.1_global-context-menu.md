# PLAN v0.1.1 — global-context-menu

## 목표
- 대체식(v0.1.0, preventDefault) → 병행식 전환. 네이티브 메뉴 유지 + 커서 옆 플로팅 칩.

## 변경
- `src/global-context-menu.user.js` v0.1.0 → v0.1.1 (자잘한 변경이라 패치만 증가).
- `onContextMenu`에서 `preventDefault/stopPropagation` 삭제, Shift/Alt·입력창 분기 삭제 (전역 칩 표시).
- 신규: `gctx-chip` (`⚡ 빠른 메뉴`, 커서 +10/+12 오프셋, 5초 자동 숨김) → 클릭 시 기존 전체 메뉴(`gctx-menu`) 열기.
- 닫힘 통합: `closeAll` (메뉴 밖 클릭·ESC·스크롤·리사이즈).
- `docs/global-context-menu.md` 현행 갱신.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 우클릭 시 네이티브+칩 동시 표시 / 칩 클릭 시 전체 메뉴 / 칩 5초 후 자동 숨김 / 메뉴 밖 클릭·ESC·스크롤 닫힘
