# PLAN v0.1.35 — selection-popbar

## 목표
- v0.1.34의 페이지 번역 통합 철회 (호출 위치 부적절). 독립 우클릭 스크립트로 이관.

## 변경
- 수정: `src/selection-popbar.user.js` v0.1.34 → v0.1.35 (`ptrState`·`runPageTranslate` 일체 삭제, `dropItems` 원복).
- 갱신: `docs/selection-popbar.md` (living doc). 페이지 번역은 `page-translator` v0.1.2로 이관.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] `ptrState|runPageTranslate|페이지 번역` 잔재 0건
- [ ] 수동: 드래그 바·번역·사전 정상 (툴바 팝업 1회 후)
