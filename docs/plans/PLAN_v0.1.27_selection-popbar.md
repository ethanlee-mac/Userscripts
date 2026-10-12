# PLAN v0.1.27 — selection-popbar

## 목표
- 합성 단축키(Shift+Option+T) 발사 테스트 메뉴 추가. 결과로 가능 여부 판정.

## 변경
- `src/selection-popbar.user.js` v0.1.26 → v0.1.27 (패치만 증가).
- `dropItems()`에 `테스트` 항목 추가 → `testShortcut()` (합성 keydown/keyup 발사 + 로그 + 토스트).
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 테스트 클릭 → 번역 안 되면 합성키 불가 확정 (예상 결과)
