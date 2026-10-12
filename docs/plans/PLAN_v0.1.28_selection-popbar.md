# PLAN v0.1.28 — selection-popbar

## 목표
- 합성 단축키 불가 확정 후 진단용 `테스트` 메뉴 제거.

## 변경
- `src/selection-popbar.user.js` v0.1.27 → v0.1.28 (패치만 증가).
- `dropItems()`에서 `테스트` 항목, `testShortcut()` 삭제.
- 결론: 페이지 번역 자동화 불가, Safari 단축키(Shift+Option+T) 수동 사용.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 테스트 잔재 0건
